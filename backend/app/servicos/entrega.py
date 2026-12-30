"""Quando chega e quanto custa, sempre no horário de São Paulo.

A van sai de manhã com o que foi pedido até as 14h da véspera. O entregador da noite aceita pedido até o fim da véspera.
Não há entrega aos domingos, no Natal e no Ano-Novo. Fora da Grande São Paulo vai a transportadora, em dias úteis.
"""
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

from app.servicos import Recusa

SP = ZoneInfo("America/Sao_Paulo")
CORTE = 14
SEMANA = ["segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo"]
MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"]
SEM_ENTREGA = {(1, 1), (12, 25)}
NACIONAIS = SEM_ENTREGA | {(4, 21), (5, 1), (9, 7), (10, 12), (11, 2), (11, 15), (11, 20)}


@dataclass(frozen=True)
class Metodo:
    id: str
    nome: str
    quando: str
    preco_centavos: int


@dataclass(frozen=True)
class Dia:
    iso: str
    titulo: str
    data: str
    van_aberta: bool


@dataclass(frozen=True)
class Opcao(Metodo):
    prazo: date | None = None


@dataclass(frozen=True)
class Cotacao:
    local: bool
    regiao: str
    dias: list[Dia]
    opcoes: list[Opcao]


@dataclass(frozen=True)
class Escolhida:
    local: bool
    metodo: str
    nome: str
    chega: str
    dia: date
    preco_centavos: int


METODOS = [Metodo("van", "Van da manhã", "das 9h às 13h", 990), Metodo("noite", "Entregador da noite", "das 18h às 21h", 1690)]
# o primeiro número do CEP diz a região; o 0 é a Grande São Paulo, onde a nossa van chega
REGIOES = {
    "1": ("interior e litoral de São Paulo", 1890, 3),
    "2": ("Rio de Janeiro e Espírito Santo", 2490, 4),
    "3": ("Minas Gerais", 2490, 4),
    "4": ("Bahia e Sergipe", 3490, 7),
    "5": ("Pernambuco, Alagoas, Paraíba e Rio Grande do Norte", 3490, 7),
    "6": ("Ceará, Piauí, Maranhão e Norte", 3990, 9),
    "7": ("Centro-Oeste, Tocantins e Rondônia", 2990, 6),
    "8": ("Paraná e Santa Catarina", 2790, 5),
    "9": ("Rio Grande do Sul", 2790, 5),
}


def _escrever(d: date) -> str:
    return f"{d.day} de {MESES[d.month - 1]}"


def _sexta_santa(ano: int) -> date:
    """Dois dias antes da Páscoa, pela conta de Gauss."""
    a, b, c = ano % 19, ano // 100, ano % 100
    h = (19 * a + b - b // 4 - (b - (b + 8) // 25 + 1) // 3 + 15) % 30
    n = (32 + 2 * (b % 4) + 2 * (c // 4) - h - c % 4) % 7
    m = h + n - 7 * ((a + 11 * h + 22 * n) // 451) + 114
    return date(ano, m // 31, m % 31 + 1) - timedelta(days=2)


def _util(d: date) -> bool:
    return d.weekday() < 5 and (d.month, d.day) not in NACIONAIS and d != _sexta_santa(d.year)


def dias_de_entrega(agora: datetime, quantos: int = 3) -> list[Dia]:
    local, dias, i = agora.astimezone(SP), [], 0
    while len(dias) < quantos:
        i += 1
        d = local.date() + timedelta(days=i)
        if d.weekday() != 6 and (d.month, d.day) not in SEM_ENTREGA:
            dias.append(Dia(d.isoformat(), "Amanhã" if i == 1 else SEMANA[d.weekday()].capitalize(), _escrever(d), i > 1 or local.hour < CORTE))
    return dias


def dia_util_depois(agora: datetime, quantos: int) -> date:
    """Passou das 14h, o despacho fica para o dia seguinte."""
    local = agora.astimezone(SP)
    d = local.date() + timedelta(days=local.hour >= CORTE)
    while not _util(d):
        d += timedelta(days=1)
    while quantos:
        d += timedelta(days=1)
        quantos -= _util(d)
    return d


def cotar(cep: str, agora: datetime) -> Cotacao:
    if cep[0] == "0":
        return Cotacao(True, "São Paulo e Grande São Paulo", dias_de_entrega(agora), [Opcao(m.id, m.nome, m.quando, m.preco_centavos) for m in METODOS])
    regiao, preco, prazo = REGIOES[cep[0]]

    def ate(dias: int) -> tuple[str, date]:
        d = dia_util_depois(agora, dias)
        return f"até {SEMANA[d.weekday()]}, {_escrever(d)}", d

    (comum, dia_comum), (rapida, dia_rapida) = ate(prazo), ate(-(-prazo // 2))
    return Cotacao(False, regiao, [], [Opcao("economica", "Transportadora", comum, preco, dia_comum), Opcao("expressa", "Transportadora expressa", rapida, preco * 16 // 10, dia_rapida)])


def escolher(cep: str, metodo: str, dia: str | None, agora: datetime) -> Escolhida:
    """Confere se a entrega que a pessoa marcou ainda existe. Às 14h a van de amanhã fecha."""
    c = cotar(cep, agora)
    opcao = next((o for o in c.opcoes if o.id == metodo), None)
    if not opcao:
        raise Recusa(409, "Essa entrega não existe para o seu CEP. Escolha outra.", "entrega")
    if not c.local:
        return Escolhida(False, opcao.id, opcao.nome, opcao.quando.capitalize(), opcao.prazo, opcao.preco_centavos)
    d = next((x for x in c.dias if x.iso == dia), None)
    if not d or (metodo == "van" and not d.van_aberta):
        raise Recusa(409, f"A entrega que você marcou fechou às {CORTE}h. Escolha outro dia ou horário." if d else "Esse dia de entrega já passou. Escolha outro.", "entrega")
    return Escolhida(True, opcao.id, opcao.nome, f"{d.data}, {opcao.quando}", date.fromisoformat(d.iso), opcao.preco_centavos)
