"""O que a loja vê e muda no painel."""
from collections.abc import Sequence
from datetime import UTC, datetime, timedelta

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.modelos import Barra, Caixa, Cupom, Movimento, Pedido, Sabor
from app.servicos import Recusa, entrega, estoque

ABERTAS = ("aguardando_pagamento", "confirmado", "em_separacao", "a_caminho")
POR_PAGINA = 30
# abaixo disto o painel avisa e o site mostra quantas restam
ACABANDO = 48
de_verdade = or_(Pedido.motivo.is_(None), Pedido.motivo != "cartao_recusado")


def resumo(banco: Session) -> dict:
    hoje = datetime.now(entrega.SP).replace(hour=0, minute=0, second=0, microsecond=0)
    vendidos = (Pedido.criado_em >= hoje, Pedido.situacao.not_in(("cancelado", "aguardando_pagamento")))
    pedidos, total = banco.execute(select(func.count(), func.coalesce(func.sum(Pedido.total_centavos), 0)).where(*vendidos)).one()
    situacoes = dict(banco.execute(select(Pedido.situacao, func.count()).where(Pedido.situacao.in_(ABERTAS)).group_by(Pedido.situacao)).all())
    separar = banco.execute(
        select(Barra.sabor_id, func.sum(Barra.quantidade * Caixa.quantidade).label("barras"))
        .join(Caixa, Caixa.id == Barra.caixa_id).join(Pedido, Pedido.id == Caixa.pedido_id)
        .where(Pedido.situacao.in_(("confirmado", "em_separacao"))).group_by(Barra.sabor_id).order_by(func.sum(Barra.quantidade * Caixa.quantidade).desc(), Barra.sabor_id)
    ).all()
    acabando = banco.scalars(select(Sabor).where(Sabor.ativo, Sabor.estoque <= ACABANDO).order_by(Sabor.estoque, Sabor.posicao)).all()
    return {
        "hoje": {"pedidos": pedidos, "total_centavos": total}, "situacoes": {s: situacoes.get(s, 0) for s in ABERTAS},
        "separar": [{"sabor_id": i, "barras": n} for i, n in separar], "acabando": [{"sabor_id": s.id, "estoque": s.estoque} for s in acabando],
    }


def listar(banco: Session, filtro: str, busca: str, pagina: int) -> tuple[Sequence[Pedido], int]:
    onde = []
    if busca:
        # a busca olha a loja inteira, em qualquer situação
        limpa = busca.replace("\\", "\\\\").replace("%", r"\%").replace("_", r"\_")
        onde.append(or_(Pedido.id.ilike(f"%{limpa}%"), Pedido.nome.ilike(f"%{limpa}%"), Pedido.email.ilike(f"%{limpa}%")))
    elif filtro == "abertos":
        onde.append(Pedido.situacao.in_(ABERTAS))
    elif filtro != "todos":
        onde.append(Pedido.situacao == filtro)
    if filtro != "cancelado":
        onde.append(de_verdade)
    # em aberto, o que precisa sair primeiro vem na frente
    ordem = (Pedido.entrega_dia, Pedido.criado_em) if filtro in ABERTAS + ("abertos",) and not busca else (Pedido.criado_em.desc(), Pedido.id)
    quantos = banco.scalar(select(func.count()).select_from(Pedido).where(*onde))
    return banco.scalars(select(Pedido).where(*onde).order_by(*ordem).limit(POR_PAGINA).offset((pagina - 1) * POR_PAGINA)).all(), quantos


def sabores(banco: Session) -> list[dict]:
    desde = datetime.now(UTC) - timedelta(days=30)
    # venda é negativa e volta é positiva: a soma é o que saiu mesmo
    saiu = dict(banco.execute(select(Movimento.sabor_id, -func.sum(Movimento.quantidade)).where(Movimento.motivo.in_(("venda", "volta")), Movimento.em >= desde).group_by(Movimento.sabor_id)).all())
    return [{"id": s.id, "nome": s.nome, "preco_centavos": s.preco_centavos, "estoque": s.estoque, "ativo": s.ativo, "vendidas": saiu.get(s.id, 0)} for s in banco.scalars(select(Sabor).order_by(Sabor.posicao, Sabor.id))]


def _sabor(banco: Session, id: str) -> Sabor:
    if not (s := estoque.travar(banco, [id]).get(id)):
        raise Recusa(404, "Esse sabor não existe.")
    return s


def mudar_sabor(banco: Session, id: str, preco_centavos: int | None, ativo: bool | None) -> None:
    s = _sabor(banco, id)
    if preco_centavos is not None:
        s.preco_centavos = preco_centavos
    if ativo is not None:
        s.ativo = ativo
    banco.commit()


def mexer_no_estoque(banco: Session, id: str, quantidade: int) -> None:
    """Soma ou tira, nunca troca o número: uma venda no meio do caminho não se perde."""
    s = _sabor(banco, id)
    if s.estoque + quantidade < 0:
        raise Recusa(409, f"Só há {s.estoque} de {s.nome} na prateleira.")
    s.estoque += quantidade
    banco.add(Movimento(sabor_id=id, quantidade=quantidade, motivo="entrada" if quantidade > 0 else "perda"))
    banco.commit()


def criar_cupom(banco: Session, dados: dict) -> Cupom:
    if banco.get(Cupom, dados["codigo"]):
        raise Recusa(409, f"Já existe um cupom {dados['codigo']}.")
    banco.add(c := Cupom(**dados))
    banco.commit()
    return c


def ligar_cupom(banco: Session, codigo: str, ativo: bool) -> Cupom:
    if not (c := banco.get(Cupom, codigo)):
        raise Recusa(404, "Esse cupom não existe.")
    c.ativo = ativo
    banco.commit()
    return c
