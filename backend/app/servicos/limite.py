"""Limite de tentativas por IP, contado no banco."""
import hashlib
import hmac
from datetime import UTC, datetime, timedelta

from fastapi import Request
from sqlalchemy import case, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.config import config
from app.modelos import Tentativa
from app.servicos import Recusa


def ip(pedido: Request) -> str:
    """Atrás de `proxies` servidores nossos, o IP de verdade é o n-ésimo de trás para a frente. O resto da lista o cliente pode inventar."""
    lista = [p.strip() for p in pedido.headers.get("x-forwarded-for", "").split(",") if p.strip()]
    if config.proxies and len(lista) >= config.proxies:
        return lista[-config.proxies]
    return pedido.client.host if pedido.client else "?"


class Limite:
    """`conferir` barra quem passou do máximo; `contar` soma uma tentativa."""

    def __init__(self, nome: str, maximo: int, segundos: int, recado: str):
        self.nome, self.maximo, self.segundos, self.recado = nome, maximo, segundos, recado

    def _chave(self, pedido: Request) -> str:
        return f"{self.nome}:{hmac.new(config.segredo.encode(), ip(pedido).encode(), hashlib.sha256).hexdigest()[:32]}"

    def conferir(self, pedido: Request, banco: Session) -> None:
        usado = banco.scalar(select(Tentativa.quantas).where(Tentativa.chave == self._chave(pedido), Tentativa.ate > datetime.now(UTC)))
        if usado and usado >= self.maximo:
            raise Recusa(429, self.recado)

    def contar(self, pedido: Request, banco: Session) -> None:
        agora = datetime.now(UTC)
        nova = insert(Tentativa).values(chave=self._chave(pedido), quantas=1, ate=agora + timedelta(seconds=self.segundos))
        venceu = Tentativa.ate <= agora
        banco.execute(nova.on_conflict_do_update(index_elements=["chave"], set_={"quantas": case((venceu, 1), else_=Tentativa.quantas + 1), "ate": case((venceu, nova.excluded.ate), else_=Tentativa.ate)}))
        banco.commit()
