from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.banco import Base


class Sabor(Base):
    """O que muda na loja: preço e estoque. Foto, texto e rótulo ficam no site, em `frontend/src/lib/sabores.json`."""

    __tablename__ = "sabores"
    # a última trava: mesmo com um erro no código, o estoque nunca fica negativo
    __table_args__ = (CheckConstraint("estoque >= 0", name="estoque"), CheckConstraint("preco_centavos > 0", name="preco"))

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    nome: Mapped[str] = mapped_column(String(60))
    preco_centavos: Mapped[int]
    estoque: Mapped[int] = mapped_column(default=0)
    ativo: Mapped[bool] = mapped_column(default=True)
    posicao: Mapped[int] = mapped_column(default=0)


class Movimento(Base):
    """Toda barra que entra ou sai da prateleira. A soma dos movimentos é o estoque."""

    __tablename__ = "movimentos"
    __table_args__ = (CheckConstraint("motivo IN ('inicial', 'entrada', 'perda', 'venda', 'volta')", name="motivo"), CheckConstraint("quantidade <> 0", name="quantidade"))

    id: Mapped[int] = mapped_column(primary_key=True)
    sabor_id: Mapped[str] = mapped_column(ForeignKey("sabores.id"), index=True)
    pedido_id: Mapped[str | None] = mapped_column(ForeignKey("pedidos.id", ondelete="CASCADE"), index=True)
    quantidade: Mapped[int]
    motivo: Mapped[str] = mapped_column(String(10))
    em: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
