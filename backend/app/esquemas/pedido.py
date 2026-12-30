from datetime import datetime
from typing import Annotated, Literal, Self
from uuid import UUID

from pydantic import AfterValidator, Field, model_validator

from app.esquemas import Entrada, Saida, campos, texto
from app.esquemas.loja import Cep

TAMANHOS = (4, 6, 8, 12, 16)
MAX_CAIXAS = 10

Situacao = Literal["aguardando_pagamento", "confirmado", "em_separacao", "a_caminho", "entregue", "cancelado"]
Email = Annotated[texto(6, 90), AfterValidator(campos.email)]


class Cliente(Entrada):
    nome: Annotated[texto(4, 80), AfterValidator(campos.nome_completo)]
    email: Email
    telefone: Annotated[str, AfterValidator(campos.telefone)]
    cpf: Annotated[str, AfterValidator(campos.cpf)]


class Endereco(Entrada):
    cep: Cep
    rua: texto(3, 90)
    # em branco: o endereço não tem número
    numero: texto(0, 8)
    complemento: texto(0, 40) = ""
    bairro: texto(2, 60)
    cidade: texto(2, 60)
    uf: Annotated[str, Field(pattern="^[A-Z]{2}$")]
    referencia: texto(0, 60) = ""

    @model_validator(mode="after")
    def _cep_do_estado(self) -> Self:
        if self.uf not in campos.UFS_DO_CEP[int(self.cep[0])].split():
            raise ValueError("cep de outro estado")
        return self


class NovaCaixa(Entrada):
    espacos: list[texto(1, 40)]
    quantidade: Annotated[int, Field(ge=1, le=MAX_CAIXAS)]

    @model_validator(mode="after")
    def _tamanho_que_existe(self) -> Self:
        if len(self.espacos) not in TAMANHOS:
            raise ValueError("caixa incompleta")
        return self


class Marcada(Entrada):
    metodo: Literal["van", "noite", "economica", "expressa"]
    dia: Annotated[str, Field(pattern=r"^\d{4}-\d{2}-\d{2}$")] | None = None


class PagarPix(Entrada):
    tipo: Literal["pix"]


class PagarCartao(Entrada):
    """O token vem do meio de pagamento, criado no navegador. O número do cartão não tem campo aqui, de propósito."""

    tipo: Literal["cartao"]
    token: texto(1, 80)
    parcelas: Annotated[int, Field(ge=1, le=3)] = 1


class PagarNaEntrega(Entrada):
    tipo: Literal["entrega"]
    modo: Literal["maquininha", "dinheiro"]
    troco_centavos: Annotated[int, Field(ge=0, le=9_999_999)] = 0


class NovoPedido(Entrada):
    """Não tem preço por item: quem diz quanto custa é o banco. `total_visto_centavos` só serve para avisar se mudou."""

    chave: UUID
    cliente: Cliente
    endereco: Endereco
    recado: texto(0, 120) = ""
    caixas: Annotated[list[NovaCaixa], Field(min_length=1, max_length=40)]
    cupom: texto(1, 20) | None = None
    entrega: Marcada
    pagamento: Annotated[PagarPix | PagarCartao | PagarNaEntrega, Field(discriminator="tipo")]
    total_visto_centavos: Annotated[int, Field(ge=0)]


class Consulta(Entrada):
    numero: texto(6, 12)
    email: texto(3, 90)


class EnderecoSaida(Saida):
    cep: str
    rua: str
    numero: str
    complemento: str
    bairro: str
    cidade: str
    uf: str
    referencia: str


class EntregaSaida(Saida):
    local: bool
    metodo: str
    nome: str
    chega: str
    dia: str
    rastreio: str | None


class PixSaida(Saida):
    codigo: str
    vence_em: datetime


class PagamentoSaida(Saida):
    tipo: Literal["pix", "cartao", "entrega"]
    texto: str
    situacao: Literal["pendente", "pago", "na_entrega", "devolvido", "cancelado"]
    pix: PixSaida | None


class ContasSaida(Saida):
    sub_centavos: int
    desconto_centavos: int
    frete_centavos: int
    total_centavos: int


class CaixaSaida(Saida):
    espacos: list[str]
    quantidade: int
    preco_centavos: int


class PassoSaida(Saida):
    situacao: Situacao
    em: datetime


class PedidoSaida(Saida):
    """Para quem comprou. O CPF e o telefone ficam de fora: a página não precisa deles."""

    numero: str
    # abre este pedido de novo; o site guarda e manda em `Authorization`
    chave: str
    situacao: Situacao
    motivo: str | None
    criado_em: datetime
    reserva_ate: datetime | None
    nome: str
    email: str
    endereco: EnderecoSaida
    recado: str
    entrega: EntregaSaida
    pagamento: PagamentoSaida
    contas: ContasSaida
    cupom: str | None
    caixas: list[CaixaSaida]
    historico: list[PassoSaida]
    pode_cancelar: bool
    # verdadeiro enquanto o meio de pagamento é o de teste
    teste: bool
