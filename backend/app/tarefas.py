"""O que a loja faz sozinha: vencer Pix, mandar e-mail e apagar dado antigo.

Com a API sempre ligada, uma linha à parte cuida disso de tempos em tempos. Em hospedagem que dorme (Vercel),
quem chama é o agendador, por `/tarefas/varrer`. Rodar duas ao mesmo tempo não faz mal: cada linha do banco é de quem travar primeiro.
"""
import logging
import threading
from collections.abc import Iterator
from contextlib import contextmanager

from sqlalchemy.exc import SQLAlchemyError

from app.banco import Sessao
from app.config import NA_VERCEL, config
from app.servicos import emails, limpeza, pedidos

log = logging.getLogger("jibbo.tarefas")


def enviar_emails() -> None:
    try:
        with Sessao() as banco:
            emails.enviar_pendentes(banco)
    except SQLAlchemyError as erro:
        # o e-mail continua na fila, e a próxima volta tenta de novo
        log.warning("fila de e-mails parada: %s", type(erro).__name__)


def varrer(com_limpeza: bool = True) -> dict[str, int]:
    with Sessao() as banco:
        return {"vencidos": pedidos.vencer_reservas(banco), "emails": emails.enviar_pendentes(banco), "apagados": limpeza.limpar(banco) if com_limpeza else 0}


def _rodar(parar: threading.Event) -> None:
    volta, por_dia = 0, max(1, 86_400 // config.varredura_segundos)
    while not parar.wait(config.varredura_segundos):
        try:
            varrer(com_limpeza=volta % por_dia == 0)
            volta += 1
        except SQLAlchemyError as erro:
            log.warning("varredura parada: %s", type(erro).__name__)


@contextmanager
def em_segundo_plano() -> Iterator[None]:
    if not config.varredura_segundos:
        yield
        return
    parar = threading.Event()
    linha = threading.Thread(target=_rodar, args=[parar], name="varredura", daemon=True)
    linha.start()
    yield
    parar.set()
    linha.join(timeout=5)


def depois_da_resposta(depois) -> None:
    """Na Vercel a função congela assim que responde: lá o e-mail sai antes."""
    if NA_VERCEL:
        enviar_emails()
    else:
        depois.add_task(enviar_emails)
