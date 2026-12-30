"""Prepara o banco para a versão que vai ao ar: python -m app.publicar"""
import os
from pathlib import Path

from alembic import command
from alembic.config import Config as Alembic

from app.semear import semear

if __name__ == "__main__":
    # as prévias da Vercel usam o mesmo banco: só a versão de produção mexe nas tabelas
    if os.getenv("VERCEL_ENV", "production") == "production":
        command.upgrade(Alembic(Path(__file__).parents[1] / "alembic.ini"), "head")
        print(f"banco pronto, {semear()} sabores novos")
