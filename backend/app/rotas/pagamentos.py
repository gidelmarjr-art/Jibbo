from typing import Annotated, Literal

from fastapi import APIRouter, BackgroundTasks, Header, Request
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, ValidationError
from sqlalchemy.orm import Session

from app.banco import Banco
from app.servicos import Recusa, meio_pagamento, pagamentos
from app.tarefas import depois_da_resposta

rotas = APIRouter(prefix="/pagamentos", tags=["pagamentos"])


class Aviso(BaseModel):
    cobranca: str
    situacao: Literal["aprovada", "recusada"]


def receber(banco: Session, corpo: bytes, assinatura: str) -> None:
    if not meio_pagamento.assinatura_vale(corpo, assinatura):
        raise Recusa(401, "Assinatura inválida.")
    try:
        aviso = Aviso.model_validate_json(corpo)
    except ValidationError:
        raise Recusa(422, "Aviso em outro formato.") from None
    # cobrança que não é nossa: responde que recebeu, senão o meio de pagamento insiste por dias
    pagamentos.resultado(banco, aviso.cobranca, aviso.situacao == "aprovada")
    banco.commit()


@rotas.post("/aviso", status_code=204)
async def aviso(http: Request, banco: Banco, depois: BackgroundTasks, x_jibbo_assinatura: Annotated[str, Header()] = "") -> None:
    """O meio de pagamento chama aqui quando o Pix cai. Pode chamar mais de uma vez: só a primeira vale."""
    await run_in_threadpool(receber, banco, await http.body(), x_jibbo_assinatura)
    await run_in_threadpool(depois_da_resposta, depois)
