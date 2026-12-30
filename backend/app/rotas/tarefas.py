import hmac
from typing import Annotated

from fastapi import APIRouter, Header

from app.config import config
from app.servicos import Recusa
from app.tarefas import varrer

rotas = APIRouter(prefix="/tarefas", tags=["tarefas"])


@rotas.get("/varrer")
def chamar(authorization: Annotated[str, Header()] = "") -> dict[str, int]:
    """Para o agendador da hospedagem. Também mantém acordado o banco grátis do Supabase, que pausa após uma semana parado."""
    if not config.cron_secret or not hmac.compare_digest(authorization.encode(), f"Bearer {config.cron_secret}".encode()):
        raise Recusa(401, "Só a varredura agendada entra aqui.")
    return varrer()
