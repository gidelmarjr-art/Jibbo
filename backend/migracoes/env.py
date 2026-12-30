"""Usado pelo Alembic para criar e aplicar as migrações."""
from alembic import context

import app.modelos  # noqa: F401  registra as tabelas
from app.banco import Base, motor

with motor.connect() as conexao:
    context.configure(connection=conexao, target_metadata=Base.metadata)
    with context.begin_transaction():
        context.run_migrations()
