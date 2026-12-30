from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, String
from sqlalchemy.orm import Mapped, mapped_column

from app.banco import Base


class Cupom(Base):
    __tablename__ = "cupons"
    __table_args__ = (
        CheckConstraint("porcento BETWEEN 0 AND 90", name="porcento"),
        CheckConstraint("porcento > 0 OR frete_gratis", name="vantagem"),
        CheckConstraint("usos >= 0 AND (limite IS NULL OR usos <= limite)", name="usos"),
    )

    codigo: Mapped[str] = mapped_column(String(20), primary_key=True)
    texto: Mapped[str] = mapped_column(String(60))
    porcento: Mapped[int] = mapped_column(default=0)
    frete_gratis: Mapped[bool] = mapped_column(default=False)
    minimo_centavos: Mapped[int] = mapped_column(default=0)
    vale_ate: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # nulo: sem limite de usos
    limite: Mapped[int | None]
    usos: Mapped[int] = mapped_column(default=0)
    ativo: Mapped[bool] = mapped_column(default=True)
