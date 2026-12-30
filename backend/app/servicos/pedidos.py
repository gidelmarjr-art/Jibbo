import secrets
from collections import Counter
from datetime import UTC, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.config import config
from app.esquemas.pedido import NovoPedido
from app.modelos import Barra, Caixa, Cupom, Historico, Pedido, Sabor
from app.servicos import Recusa, acesso, cupons, emails, entrega, estoque, meio_pagamento, pagamentos, reais

CAMINHO = ["confirmado", "em_separacao", "a_caminho", "entregue"]
LETRAS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"  # sem 0, O, 1, I e L, que se confundem ao ditar
# situações que o cliente recebe por e-mail; "em separação" ele vê na página
COM_EMAIL = {"aguardando_pagamento", "confirmado", "a_caminho", "entregue", "cancelado"}
RECUSADO = "O banco não aprovou este cartão."


def anotar(pedido: Pedido, situacao: str) -> None:
    """Muda a situação, escreve no histórico e deixa o e-mail pronto para sair."""
    agora = datetime.now(UTC)
    pedido.situacao, pedido.atualizado_em = situacao, agora
    if situacao != "aguardando_pagamento":
        pedido.reserva_ate = None
    pedido.historico.append(Historico(situacao=situacao, em=agora))
    if situacao in COM_EMAIL and pedido.motivo != "cartao_recusado" and not (situacao == "aguardando_pagamento" and pedido.pagamento_tipo == "cartao"):
        emails.anotar(pedido, situacao)


def _numero_livre(banco: Session) -> str:
    while banco.get(Pedido, n := "JB-" + "".join(secrets.choice(LETRAS) for _ in range(6))):
        pass
    return n


def _caixas(novo: NovoPedido, sabores: dict[str, Sabor]) -> list[Caixa]:
    prontas = []
    for c in novo.caixas:
        barras = [Barra(sabor_id=id, nome=sabores[id].nome, preco_centavos=sabores[id].preco_centavos, quantidade=n) for id, n in Counter(c.espacos).most_common()]
        prontas.append(Caixa(espacos=c.espacos, quantidade=c.quantidade, preco_centavos=sum(b.preco_centavos * b.quantidade for b in barras), barras=barras))
    return prontas


def _texto_do_pagamento(novo: NovoPedido, total: int) -> str:
    p = novo.pagamento
    if p.tipo == "pix":
        return "Pix"
    if p.tipo == "cartao":
        cartao = meio_pagamento.ler_token(p.token)
        return f"{cartao.bandeira} com final {cartao.final}, " + (f"{p.parcelas} vezes de {reais((total + p.parcelas // 2) // p.parcelas)}" if p.parcelas > 1 else "à vista")
    if p.modo == "maquininha":
        return "Cartão na maquininha, na entrega"
    if 0 < p.troco_centavos < total:
        raise Recusa(409, f"O pedido é de {reais(total)}. O troco precisa ser para um valor maior.", "preco")
    return f"Dinheiro na entrega, {f'troco para {reais(p.troco_centavos)}' if p.troco_centavos > total else 'sem troco'}"


def _registrar(banco: Session, novo: NovoPedido, agora: datetime) -> Pedido:
    # as reservas que venceram voltam para a prateleira antes de a gente olhar quanto tem
    vencer_reservas(banco)
    marcada = entrega.escolher(novo.endereco.cep, novo.entrega.metodo, novo.entrega.dia, agora)
    tipo = novo.pagamento.tipo
    if tipo == "entrega" and not marcada.local:
        raise Recusa(409, "Pagar na entrega só vale onde a nossa van chega.", "entrega")

    querem: Counter[str] = Counter()
    for c in novo.caixas:
        for id in c.espacos:
            querem[id] += c.quantidade
    sabores = estoque.separar(banco, querem)
    caixas = _caixas(novo, sabores)
    sub = sum(c.preco_centavos * c.quantidade for c in caixas)
    cupom = cupons.achar(banco, novo.cupom, travar=True) if novo.cupom else None
    desconto, frete = cupons.descontar(cupom, sub, marcada.preco_centavos)
    total = sub - desconto + frete
    if total != novo.total_visto_centavos:
        raise Recusa(409, f"O preço mudou enquanto você comprava. O total agora é {reais(total)}. Confira antes de pagar.", "preco")
    if tipo == "cartao":
        pagamentos.conferir_parcelas(total, novo.pagamento.parcelas)
    if cupom:
        cupom.usos += 1

    c, e = novo.cliente, novo.endereco
    pedido = Pedido(
        id=_numero_livre(banco), chave=str(novo.chave), criado_em=agora, caixas=caixas, historico=[], cobrancas=[], emails=[],
        **c.model_dump(), **e.model_dump(), recado=novo.recado,
        entrega_local=marcada.local, entrega_metodo=marcada.metodo, entrega_nome=marcada.nome, entrega_chega=marcada.chega, entrega_dia=marcada.dia,
        sub_centavos=sub, desconto_centavos=desconto, frete_centavos=frete, total_centavos=total, cupom=cupom.codigo if cupom else None,
        pagamento_tipo=tipo, pagamento_texto=_texto_do_pagamento(novo, total), pagamento_situacao="na_entrega" if tipo == "entrega" else "pendente",
        reserva_ate=None if tipo == "entrega" else agora + timedelta(minutes=config.reserva_minutos),
    )
    anotar(pedido, "confirmado" if tipo == "entrega" else "aguardando_pagamento")
    if tipo == "pix":
        pagamentos.gerar_pix(pedido)
    elif tipo == "cartao":
        pagamentos.nova_de_cartao(pedido)
    banco.add(pedido)
    banco.flush()
    estoque.anotar(banco, querem, "venda", -1, pedido.id)
    banco.commit()
    return pedido


def _da_chave(banco: Session, chave: str) -> Pedido | None:
    pedido = banco.scalar(select(Pedido).where(Pedido.chave == chave))
    if pedido and pedido.motivo == "cartao_recusado":
        raise Recusa(402, RECUSADO, "cartao")
    return pedido


def fechar(banco: Session, novo: NovoPedido, agora: datetime | None = None) -> Pedido:
    """Grava o pedido, separa as barras e só então cobra: o banco nunca recebe por uma caixa que não existe."""
    chave = str(novo.chave)
    if repetido := _da_chave(banco, chave):
        return repetido
    try:
        pedido = _registrar(banco, novo, agora or datetime.now(UTC))
    except (IntegrityError, Recusa):
        # o mesmo clique pode ter chegado duas vezes ao mesmo tempo, e o outro levado as últimas barras
        banco.rollback()
        if repetido := _da_chave(banco, chave):
            return repetido
        raise
    if novo.pagamento.tipo == "cartao":
        c = pedido.cobrancas[-1]
        aprovada = meio_pagamento.cobrar_cartao(c.id, c.valor_centavos, meio_pagamento.ler_token(novo.pagamento.token), novo.pagamento.parcelas)
        pedido = pagamentos.resultado(banco, c.id, aprovada)
        banco.commit()
        if not aprovada:
            raise Recusa(402, RECUSADO, "cartao")
    return pedido


def achar(banco: Session, id: str, travar: bool = False) -> Pedido:
    pedido = banco.get(Pedido, id, with_for_update=travar or None, populate_existing=travar)
    if not pedido:
        raise Recusa(404, "Não achamos esse pedido. Confira o número.")
    return pedido


def ver(banco: Session, id: str) -> Pedido:
    """O pedido de agora. Reserva que já venceu vence aqui mesmo: em hospedagem que dorme, a varredura pode demorar."""
    pedido = achar(banco, id)
    if pedido.situacao == "aguardando_pagamento" and pedido.reserva_ate <= datetime.now(UTC):
        vencer_reservas(banco)
        banco.refresh(pedido)
    return pedido


def cancelar(banco: Session, pedido: Pedido, motivo: str) -> None:
    """Quem chama já travou o pedido. As barras, o cupom e o dinheiro voltam na mesma transação."""
    pago = pagamentos.devolver_tudo(pedido)
    estoque.devolver(banco, pedido)
    if pedido.cupom:
        cupom = banco.get(Cupom, pedido.cupom, with_for_update=True, populate_existing=True)
        cupom.usos = max(0, cupom.usos - 1)
    pedido.motivo, pedido.pagamento_situacao = motivo, "devolvido" if pago else "cancelado"
    anotar(pedido, "cancelado")


def cancelar_pelo_cliente(banco: Session, id: str) -> Pedido:
    pedido = achar(banco, id, travar=True)
    if not pode_cancelar(pedido):
        raise Recusa(409, "A caixa já está sendo separada. Fale com a gente para desistir da compra.")
    cancelar(banco, pedido, "cliente")
    banco.commit()
    return pedido


def pode_cancelar(pedido: Pedido) -> bool:
    return pedido.situacao in ("aguardando_pagamento", "confirmado")


def outro_pix(banco: Session, id: str) -> Pedido:
    pedido = achar(banco, id, travar=True)
    if pedido.situacao != "aguardando_pagamento" or pedido.pagamento_tipo != "pix":
        raise Recusa(409, "Este pedido não espera mais um Pix.")
    if pedido.reserva_ate <= datetime.now(UTC):
        cancelar(banco, pedido, "pix_vencido")
        banco.commit()
        raise Recusa(409, "O tempo da reserva acabou, e as barras voltaram para a prateleira. Nada foi cobrado.")
    pagamentos.gerar_pix(pedido)
    banco.commit()
    return pedido


def vencer_reservas(banco: Session) -> int:
    """Pix que não caiu a tempo: o pedido é cancelado e as barras voltam. Um por vez, cada um com a sua transação."""
    quantos = 0
    while pedido := banco.scalar(select(Pedido).where(Pedido.situacao == "aguardando_pagamento", Pedido.reserva_ate <= datetime.now(UTC)).order_by(Pedido.id).limit(1).with_for_update(skip_locked=True).execution_options(populate_existing=True)):
        cancelar(banco, pedido, "pix_vencido" if pedido.pagamento_tipo == "pix" else "cartao_recusado")
        banco.commit()
        quantos += 1
    return quantos


def proximas(pedido: Pedido) -> list[str]:
    """Para onde o painel pode levar o pedido: um passo por vez, e só cancela antes de sair da loja."""
    s = pedido.situacao
    if s not in CAMINHO or s == "entregue":
        return ["cancelado"] if s == "aguardando_pagamento" else []
    return [CAMINHO[CAMINHO.index(s) + 1], *(["cancelado"] if s != "a_caminho" else [])]


def mudar(banco: Session, id: str, para: str, rastreio: str | None = None) -> Pedido:
    pedido = achar(banco, id, travar=True)
    if para not in proximas(pedido):
        raise Recusa(409, "Esse pedido já mudou de situação. Atualize a lista.")
    if para == "cancelado":
        cancelar(banco, pedido, "loja")
    else:
        if para == "a_caminho" and rastreio:
            pedido.rastreio = rastreio
        if para == "entregue" and pedido.pagamento_situacao == "na_entrega":
            pedido.pagamento_situacao, pedido.pago_em = "pago", datetime.now(UTC)
        anotar(pedido, para)
    banco.commit()
    return pedido


def para_o_cliente(pedido: Pedido) -> dict:
    pix = pagamentos.pix_atual(pedido)
    return {
        "numero": pedido.id, "chave": acesso.chave_do_pedido(pedido.id), "situacao": pedido.situacao, "motivo": pedido.motivo, "criado_em": pedido.criado_em, "reserva_ate": pedido.reserva_ate,
        "nome": pedido.nome, "email": pedido.email, "endereco": pedido, "recado": pedido.recado, "cupom": pedido.cupom, "contas": pedido, "caixas": pedido.caixas, "historico": pedido.historico,
        "entrega": {"local": pedido.entrega_local, "metodo": pedido.entrega_metodo, "nome": pedido.entrega_nome, "chega": pedido.entrega_chega, "dia": pedido.entrega_dia.isoformat(), "rastreio": pedido.rastreio},
        "pagamento": {"tipo": pedido.pagamento_tipo, "texto": pedido.pagamento_texto, "situacao": pedido.pagamento_situacao, "pix": pix},
        "pode_cancelar": pode_cancelar(pedido), "teste": meio_pagamento.TESTE,
    }
