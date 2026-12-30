from datetime import date, datetime

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, String, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.banco import Base


class Pedido(Base):
    __tablename__ = "pedidos"
    __table_args__ = (
        CheckConstraint("situacao IN ('aguardando_pagamento', 'confirmado', 'em_separacao', 'a_caminho', 'entregue', 'cancelado')", name="situacao"),
        CheckConstraint("pagamento_tipo IN ('pix', 'cartao', 'entrega')", name="pagamento_tipo"),
        CheckConstraint("pagamento_situacao IN ('pendente', 'pago', 'na_entrega', 'devolvido', 'cancelado')", name="pagamento_situacao"),
        # a conta fecha sempre, mesmo com um erro no código
        CheckConstraint("total_centavos = sub_centavos - desconto_centavos + frete_centavos AND desconto_centavos <= sub_centavos", name="total"),
    )

    # JB- e seis caracteres sorteados
    id: Mapped[str] = mapped_column(String(9), primary_key=True)
    # sorteada no navegador a cada tentativa de compra: o mesmo clique duas vezes não vira dois pedidos
    chave: Mapped[str] = mapped_column(String(36), unique=True)
    situacao: Mapped[str] = mapped_column(String(22), index=True)
    motivo: Mapped[str | None] = mapped_column(String(20))
    criado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    atualizado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    # até quando as barras esperam o pagamento
    reserva_ate: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), index=True)

    nome: Mapped[str] = mapped_column(String(80))
    email: Mapped[str] = mapped_column(String(90))
    telefone: Mapped[str] = mapped_column(String(11))
    cpf: Mapped[str] = mapped_column(String(11))

    cep: Mapped[str] = mapped_column(String(8))
    rua: Mapped[str] = mapped_column(String(90))
    numero: Mapped[str] = mapped_column(String(8))
    complemento: Mapped[str] = mapped_column(String(40))
    bairro: Mapped[str] = mapped_column(String(60))
    cidade: Mapped[str] = mapped_column(String(60))
    uf: Mapped[str] = mapped_column(String(2))
    referencia: Mapped[str] = mapped_column(String(60))
    recado: Mapped[str] = mapped_column(String(120))

    entrega_local: Mapped[bool]
    entrega_metodo: Mapped[str] = mapped_column(String(12))
    entrega_nome: Mapped[str] = mapped_column(String(40))
    entrega_chega: Mapped[str] = mapped_column(String(60))
    # o dia combinado, ou o último dia do prazo da transportadora
    entrega_dia: Mapped[date] = mapped_column(index=True)
    rastreio: Mapped[str | None] = mapped_column(String(40))

    sub_centavos: Mapped[int]
    desconto_centavos: Mapped[int]
    frete_centavos: Mapped[int]
    total_centavos: Mapped[int]
    cupom: Mapped[str | None] = mapped_column(ForeignKey("cupons.codigo"))

    pagamento_tipo: Mapped[str] = mapped_column(String(8))
    pagamento_texto: Mapped[str] = mapped_column(String(80))
    pagamento_situacao: Mapped[str] = mapped_column(String(10))
    pago_em: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    caixas: Mapped[list["Caixa"]] = relationship(order_by="Caixa.id", cascade="all, delete-orphan", lazy="selectin")
    historico: Mapped[list["Historico"]] = relationship(order_by="Historico.id", cascade="all, delete-orphan", lazy="selectin")
    cobrancas: Mapped[list["Cobranca"]] = relationship(order_by="Cobranca.criada_em", back_populates="pedido", cascade="all, delete-orphan", lazy="selectin")
    emails: Mapped[list["Email"]] = relationship(order_by="Email.id", cascade="all, delete-orphan")

    @property
    def primeiro_nome(self) -> str:
        return self.nome.split()[0]


class Caixa(Base):
    """Uma caixa montada, com o lugar de cada barra. `quantidade` são caixas iguais."""

    __tablename__ = "caixas"
    __table_args__ = (CheckConstraint("quantidade > 0", name="quantidade"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    pedido_id: Mapped[str] = mapped_column(ForeignKey("pedidos.id", ondelete="CASCADE"), index=True)
    espacos: Mapped[list[str]] = mapped_column(JSONB)
    quantidade: Mapped[int]
    preco_centavos: Mapped[int]

    barras: Mapped[list["Barra"]] = relationship(order_by="Barra.id", cascade="all, delete-orphan", lazy="selectin")


class Barra(Base):
    """O nome e o preço de cada sabor na hora da compra: mudar a loja depois não mexe no pedido."""

    __tablename__ = "barras"

    id: Mapped[int] = mapped_column(primary_key=True)
    caixa_id: Mapped[int] = mapped_column(ForeignKey("caixas.id", ondelete="CASCADE"), index=True)
    sabor_id: Mapped[str] = mapped_column(ForeignKey("sabores.id"))
    nome: Mapped[str] = mapped_column(String(60))
    preco_centavos: Mapped[int]
    # por caixa
    quantidade: Mapped[int]


class Historico(Base):
    __tablename__ = "historico"
    # um pedido passa uma única vez por cada situação
    __table_args__ = (UniqueConstraint("pedido_id", "situacao"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    pedido_id: Mapped[str] = mapped_column(ForeignKey("pedidos.id", ondelete="CASCADE"))
    situacao: Mapped[str] = mapped_column(String(22))
    em: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class Cobranca(Base):
    """Uma tentativa de cobrar no meio de pagamento. Do cartão guardamos só a bandeira e o final."""

    __tablename__ = "cobrancas"
    __table_args__ = (CheckConstraint("situacao IN ('pendente', 'aprovada', 'recusada', 'vencida', 'devolvida')", name="situacao"), CheckConstraint("valor_centavos > 0", name="valor"))

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    pedido_id: Mapped[str] = mapped_column(ForeignKey("pedidos.id", ondelete="CASCADE"), index=True)
    tipo: Mapped[str] = mapped_column(String(8))
    valor_centavos: Mapped[int]
    situacao: Mapped[str] = mapped_column(String(10))
    # o "copia e cola" do Pix
    codigo: Mapped[str | None] = mapped_column(Text)
    vence_em: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    criada_em: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    atualizada_em: Mapped[datetime] = mapped_column(DateTime(timezone=True))

    pedido: Mapped[Pedido] = relationship(back_populates="cobrancas")


class Email(Base):
    """A caixa de saída. O e-mail entra aqui junto com a mudança do pedido e sai depois, sem segurar a resposta."""

    __tablename__ = "emails"
    __table_args__ = (UniqueConstraint("pedido_id", "tipo"), CheckConstraint("situacao IN ('na_fila', 'enviado', 'simulado', 'falhou')", name="situacao"))

    id: Mapped[int] = mapped_column(primary_key=True)
    pedido_id: Mapped[str] = mapped_column(ForeignKey("pedidos.id", ondelete="CASCADE"))
    tipo: Mapped[str] = mapped_column(String(22))
    para: Mapped[str] = mapped_column(String(90))
    assunto: Mapped[str] = mapped_column(String(120))
    texto: Mapped[str] = mapped_column(Text)
    html: Mapped[str] = mapped_column(Text)
    situacao: Mapped[str] = mapped_column(String(10), default="na_fila", index=True)
    tentativas: Mapped[int] = mapped_column(default=0)
    # quando pode tentar (de novo)
    sai_em: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    criado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    enviado_em: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
