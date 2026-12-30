from datetime import date, datetime
from typing import Annotated, Literal, Self

from pydantic import AwareDatetime, Field, model_validator

from app.esquemas import Entrada, Saida, texto
from app.esquemas.loja import CupomSaida
from app.esquemas.pedido import PedidoSaida, Situacao


class Senha(Entrada):
    senha: Annotated[str, Field(min_length=1, max_length=200)]


class HojeSaida(Saida):
    pedidos: int
    total_centavos: int


class SepararSaida(Saida):
    sabor_id: str
    barras: int


class AcabandoSaida(Saida):
    sabor_id: str
    estoque: int


class ResumoSaida(Saida):
    hoje: HojeSaida
    situacoes: dict[str, int]
    separar: list[SepararSaida]
    acabando: list[AcabandoSaida]


class Busca(Entrada):
    """Vai no corpo, e não no endereço: nome e e-mail de cliente não podem parar no registro de um servidor."""

    filtro: Literal["abertos", "todos"] | Situacao = "abertos"
    busca: texto(0, 90) = ""
    pagina: Annotated[int, Field(ge=1, le=10_000)] = 1


class LinhaSaida(Saida):
    id: str
    nome: str
    situacao: Situacao
    criado_em: datetime
    entrega_nome: str
    entrega_chega: str
    entrega_dia: date
    cidade: str
    uf: str
    total_centavos: int
    pagamento_tipo: str
    pagamento_situacao: str
    barras: int


class ListaSaida(Saida):
    pedidos: list[LinhaSaida]
    quantos: int
    por_pagina: int


class EmailSaida(Saida):
    id: int
    tipo: str
    assunto: str
    situacao: Literal["na_fila", "enviado", "simulado", "falhou"]
    criado_em: datetime


class EmailInteiro(EmailSaida):
    para: str
    html: str


class PedidoPainel(PedidoSaida):
    telefone: str
    cpf: str
    proximas: list[Situacao]
    emails: list[EmailSaida]


class Mudanca(Entrada):
    para: Literal["em_separacao", "a_caminho", "entregue", "cancelado"]
    rastreio: Annotated[str, Field(pattern=r"^[A-Za-z0-9-]{4,40}$")] | None = None


class SaborPainel(Saida):
    id: str
    nome: str
    preco_centavos: int
    estoque: int
    ativo: bool
    vendidas: int


class MudancaSabor(Entrada):
    preco_centavos: Annotated[int, Field(ge=100, le=99_900)] | None = None
    ativo: bool | None = None


class MudancaEstoque(Entrada):
    quantidade: Annotated[int, Field(ge=-9_999, le=9_999)]

    @model_validator(mode="after")
    def _nao_e_zero(self) -> Self:
        if not self.quantidade:
            raise ValueError("escreva quantas barras")
        return self


class NovoCupom(Entrada):
    codigo: Annotated[str, Field(pattern=r"^[A-Z0-9]{3,20}$")]
    texto: texto(3, 60)
    porcento: Annotated[int, Field(ge=0, le=90)] = 0
    frete_gratis: bool = False
    minimo_centavos: Annotated[int, Field(ge=0, le=999_900)] = 0
    limite: Annotated[int, Field(ge=1, le=1_000_000)] | None = None
    vale_ate: AwareDatetime | None = None

    @model_validator(mode="after")
    def _da_alguma_coisa(self) -> Self:
        if not self.porcento and not self.frete_gratis:
            raise ValueError("escolha o desconto ou a entrega grátis")
        return self


class LigarCupom(Entrada):
    ativo: bool


class CupomPainel(CupomSaida):
    ativo: bool
    usos: int
    limite: int | None
    vale_ate: datetime | None
