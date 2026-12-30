from datetime import datetime

from sqlalchemy import DateTime, String
from sqlalchemy.orm import Mapped, mapped_column

from app.banco import Base


class Tentativa(Base):
    """Contador do limite de tentativas. A chave leva um resumo do IP, nunca o IP."""

    __tablename__ = "tentativas"

    chave: Mapped[str] = mapped_column(String(60), primary_key=True)
    quantas: Mapped[int]
    ate: Mapped[datetime] = mapped_column(DateTime(timezone=True))
