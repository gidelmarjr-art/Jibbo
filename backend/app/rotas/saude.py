from fastapi import APIRouter
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.banco import Banco
from app.servicos import Recusa

rotas = APIRouter(tags=["saúde"])


@rotas.get("/saude")
def saude(banco: Banco) -> dict[str, str]:
    """Diz que a API está no ar e fala com o banco."""
    try:
        banco.execute(text("SELECT 1"))
    except SQLAlchemyError:
        raise Recusa(503, "Sem conexão com o banco.") from None
    return {"situacao": "ok"}
