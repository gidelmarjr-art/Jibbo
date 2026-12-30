from collections import Counter
from collections.abc import Iterable

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.modelos import Movimento, Pedido, Sabor
from app.servicos import Recusa


def travar(banco: Session, ids: Iterable[str]) -> dict[str, Sabor]:
    # sempre na mesma ordem, para dois pedidos com os mesmos sabores não travarem um ao outro
    linhas = banco.scalars(select(Sabor).where(Sabor.id.in_(list(ids))).order_by(Sabor.id).with_for_update().execution_options(populate_existing=True))
    return {s.id: s for s in linhas}


def separar(banco: Session, querem: Counter[str]) -> dict[str, Sabor]:
    """Tira as barras da prateleira, ou recusa dizendo o que falta."""
    sabores = travar(banco, querem)
    for id, n in querem.items():
        s = sabores.get(id)
        if not s or not s.ativo or not s.estoque:
            raise Recusa(409, f"{s.nome} acabou. Troque por outro sabor." if s else "Um dos sabores saiu da loja. Refaça a caixa.", "estoque")
        if s.estoque < n:
            raise Recusa(409, f"Só temos {s.estoque} {'barra' if s.estoque == 1 else 'barras'} de {s.nome}, e o carrinho pede {n}.", "estoque")
        s.estoque -= n
    return sabores


def barras_de(pedido: Pedido) -> Counter[str]:
    querem: Counter[str] = Counter()
    for caixa in pedido.caixas:
        for barra in caixa.barras:
            querem[barra.sabor_id] += barra.quantidade * caixa.quantidade
    return querem


def anotar(banco: Session, querem: Counter[str], motivo: str, sinal: int, pedido_id: str | None = None) -> None:
    banco.add_all(Movimento(sabor_id=id, quantidade=sinal * n, motivo=motivo, pedido_id=pedido_id) for id, n in querem.items())


def devolver(banco: Session, pedido: Pedido) -> None:
    voltam = barras_de(pedido)
    for id, sabor in travar(banco, voltam).items():
        sabor.estoque += voltam[id]
    anotar(banco, voltam, "volta", 1, pedido.id)
