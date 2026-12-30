"""Conexão com o PostgreSQL."""
from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends
from sqlalchemy import MetaData, create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker
from sqlalchemy.pool import NullPool

from app.config import config

# 6543 é o pooler do Supabase por transação: ele já guarda as conexões e não aceita comando preparado
if config.banco.port == 6543:
    motor = create_engine(config.banco, poolclass=NullPool, connect_args={"connect_timeout": 5, "prepare_threshold": None})
else:
    motor = create_engine(config.banco, pool_pre_ping=True, connect_args={"connect_timeout": 5})
Sessao = sessionmaker(motor, expire_on_commit=False)


class Base(DeclarativeBase):
    # nomes previsíveis, para as migrações conseguirem alterar as restrições depois
    metadata = MetaData(naming_convention={"ix": "ix_%(table_name)s_%(column_0_name)s", "uq": "uq_%(table_name)s_%(column_0_name)s", "ck": "ck_%(table_name)s_%(constraint_name)s", "fk": "fk_%(table_name)s_%(column_0_name)s", "pk": "pk_%(table_name)s"})


def abrir() -> Iterator[Session]:
    with Sessao() as banco:
        yield banco


Banco = Annotated[Session, Depends(abrir)]
