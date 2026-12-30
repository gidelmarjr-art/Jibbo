import json
from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, Header, Request

from app.banco import Banco
from app.esquemas.pedido import Consulta, NovoPedido, PedidoSaida
from app.rotas.pagamentos import receber
from app.servicos import Recusa, acesso, meio_pagamento, pagamentos, pedidos
from app.servicos.limite import Limite
from app.tarefas import depois_da_resposta

rotas = APIRouter(prefix="/pedidos", tags=["pedidos"])
COMPRAS = Limite("compras", 20, 600, "Muitos pedidos seguidos. Espere alguns minutos e tente de novo.")
# quem testa cartão roubado tenta muitos em sequência
CARTOES = Limite("cartoes", 6, 900, "Muitos cartões recusados. Espere 15 minutos ou pague com Pix.")
CHUTES = Limite("chutes", 15, 600, "Muitas tentativas. Espere alguns minutos e tente de novo.")
NAO_ACHAMOS = "Não achamos um pedido com esse número e esse e-mail."


def _do_dono(numero: str, authorization: Annotated[str, Header()] = "") -> str:
    if not acesso.chave_vale(numero, authorization.removeprefix("Bearer ")):
        raise Recusa(401, "Abra o pedido pelo número e pelo e-mail da compra.")
    return numero


Dono = Annotated[str, Depends(_do_dono)]


@rotas.post("", response_model=PedidoSaida, status_code=201)
def criar(novo: NovoPedido, banco: Banco, depois: BackgroundTasks, http: Request):
    COMPRAS.conferir(http, banco)
    if novo.pagamento.tipo == "cartao":
        CARTOES.conferir(http, banco)
    try:
        pedido = pedidos.fechar(banco, novo)
    except Recusa as r:
        if r.codigo == 402:
            CARTOES.contar(http, banco)
        raise
    COMPRAS.contar(http, banco)
    depois_da_resposta(depois)
    return pedidos.para_o_cliente(pedido)


@rotas.post("/consulta", response_model=PedidoSaida)
def consultar(consulta: Consulta, banco: Banco, http: Request):
    """Para quem perdeu o link. A recusa é a mesma para número errado e e-mail errado, para não contar quem comprou."""
    CHUTES.conferir(http, banco)
    numero = consulta.numero.upper()
    try:
        pedido = pedidos.achar(banco, numero if numero.startswith("JB-") else f"JB-{numero}")
        if not pedido.email or pedido.email.casefold() != consulta.email.casefold():
            raise Recusa(404, NAO_ACHAMOS)
    except Recusa:
        CHUTES.contar(http, banco)
        raise Recusa(404, NAO_ACHAMOS) from None
    return pedidos.para_o_cliente(pedido)


@rotas.get("/{numero}", response_model=PedidoSaida)
def ver(numero: Dono, banco: Banco):
    return pedidos.para_o_cliente(pedidos.achar(banco, numero))


@rotas.post("/{numero}/pix", response_model=PedidoSaida)
def outro_pix(numero: Dono, banco: Banco):
    """O código venceu, mas a reserva das barras ainda vale: gera outro."""
    return pedidos.para_o_cliente(pedidos.outro_pix(banco, numero))


@rotas.post("/{numero}/cancelar", response_model=PedidoSaida)
def cancelar(numero: Dono, banco: Banco, depois: BackgroundTasks):
    pedido = pedidos.cancelar_pelo_cliente(banco, numero)
    depois_da_resposta(depois)
    return pedidos.para_o_cliente(pedido)


@rotas.post("/{numero}/pix/simular", response_model=PedidoSaida, include_in_schema=meio_pagamento.TESTE)
def simular(numero: Dono, banco: Banco, depois: BackgroundTasks):
    """Faz o papel do banco: monta o aviso assinado e entrega na mesma porta em que o de verdade chegaria."""
    pix = pagamentos.pix_atual(pedidos.achar(banco, numero))
    if not meio_pagamento.TESTE or not pix:
        raise Recusa(409, "Este pedido não espera mais um Pix.")
    corpo = json.dumps({"cobranca": pix.id, "situacao": "aprovada"}).encode()
    receber(banco, corpo, meio_pagamento.assinar(corpo))
    depois_da_resposta(depois)
    return pedidos.para_o_cliente(pedidos.achar(banco, numero))
