from typing import Annotated

from pydantic import AfterValidator

from app.esquemas import Entrada, Saida, texto
from app.esquemas.campos import so_numeros

Cep = Annotated[str, AfterValidator(so_numeros("cep", 8, 8))]


class SaborSaida(Saida):
    id: str
    preco_centavos: int
    disponivel: bool
    # só aparece quando está acabando
    restam: int | None


class ConsultaEntrega(Entrada):
    cep: Cep


class DiaSaida(Saida):
    iso: str
    titulo: str
    data: str
    van_aberta: bool


class OpcaoSaida(Saida):
    id: str
    nome: str
    quando: str
    preco_centavos: int


class CotacaoSaida(Saida):
    local: bool
    regiao: str
    dias: list[DiaSaida]
    opcoes: list[OpcaoSaida]


class ConsultaCupom(Entrada):
    codigo: texto(1, 20)


class CupomSaida(Saida):
    codigo: str
    texto: str
    porcento: int
    frete_gratis: bool
    minimo_centavos: int
