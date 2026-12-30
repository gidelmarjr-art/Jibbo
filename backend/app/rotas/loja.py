from datetime import UTC, datetime

from fastapi import APIRouter, Request
from sqlalchemy import select

from app.banco import Banco
from app.esquemas.loja import ConsultaCupom, ConsultaEntrega, CotacaoSaida, CupomSaida, SaborSaida
from app.modelos import Sabor
from app.servicos import Recusa, cupons, entrega
from app.servicos.limite import Limite
from app.servicos.painel import ACABANDO

rotas = APIRouter(tags=["loja"])
# só o código errado conta: é para ninguém ficar adivinhando cupom
CHUTES = Limite("cupons", 20, 600, "Muitos códigos errados. Espere alguns minutos.")


@rotas.get("/sabores", response_model=list[SaborSaida])
def sabores(banco: Banco):
    """Preço e o que tem na prateleira agora. Texto, foto e rótulo já estão no site."""
    return [
        {"id": s.id, "preco_centavos": s.preco_centavos, "disponivel": s.ativo and s.estoque > 0, "restam": s.estoque if s.ativo and 0 < s.estoque <= ACABANDO else None}
        for s in banco.scalars(select(Sabor).order_by(Sabor.posicao, Sabor.id))
    ]


@rotas.post("/entrega", response_model=CotacaoSaida)
def cotar(consulta: ConsultaEntrega):
    """Os dias, os horários e o preço para um CEP, agora."""
    return entrega.cotar(consulta.cep, datetime.now(UTC))


@rotas.post("/cupons", response_model=CupomSaida)
def cupom(consulta: ConsultaCupom, banco: Banco, http: Request):
    CHUTES.conferir(http, banco)
    try:
        return cupons.achar(banco, consulta.codigo)
    except Recusa:
        CHUTES.contar(http, banco)
        raise
