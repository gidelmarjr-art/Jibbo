from datetime import date

import pytest
from conftest import em_sp

from app.servicos import Recusa, entrega


def test_a_van_de_amanha_fecha_as_14h():
    # quarta, 30 de dezembro de 2026
    antes, depois = entrega.dias_de_entrega(em_sp(2026, 12, 29, 13, 59)), entrega.dias_de_entrega(em_sp(2026, 12, 29, 14))
    assert [(d.titulo, d.data, d.van_aberta) for d in antes] == [("Amanhã", "30 de dez", True), ("Quinta", "31 de dez", True), ("Sábado", "2 de jan", True)]
    assert [d.van_aberta for d in depois] == [False, True, True]


def test_nao_entrega_no_domingo():
    assert [d.iso for d in entrega.dias_de_entrega(em_sp(2026, 6, 6, 10))] == ["2026-06-08", "2026-06-09", "2026-06-10"]


def test_o_dia_e_o_de_sao_paulo():
    # 23h em São Paulo já é o dia seguinte em Londres
    assert entrega.dias_de_entrega(em_sp(2026, 6, 9, 23))[0].iso == "2026-06-10"


@pytest.mark.parametrize(("quando", "dias", "chega"), [
    (em_sp(2026, 6, 8, 10), 3, date(2026, 6, 11)),
    (em_sp(2026, 6, 8, 15), 3, date(2026, 6, 12)),
    (em_sp(2026, 6, 13, 10), 1, date(2026, 6, 16)),  # sábado: despacha na segunda
    (em_sp(2026, 4, 2, 10), 1, date(2026, 4, 6)),  # sexta-feira santa e fim de semana
    (em_sp(2026, 12, 24, 15), 2, date(2026, 12, 30)),
])
def test_prazo_em_dias_uteis(quando, dias, chega):
    assert entrega.dia_util_depois(quando, dias) == chega


def test_todo_cep_tem_entrega():
    for n in range(10):
        c = entrega.cotar(f"{n}1001000", em_sp(2026, 6, 8, 10))
        assert c.local == (n == 0) and len(c.opcoes) == 2 and c.opcoes[0].preco_centavos < c.opcoes[1].preco_centavos


def test_precos_da_transportadora():
    c = entrega.cotar("20040002", em_sp(2026, 6, 8, 10))
    assert [(o.id, o.preco_centavos, o.quando) for o in c.opcoes] == [("economica", 2490, "até sexta, 12 de jun"), ("expressa", 3984, "até quarta, 10 de jun")]


def test_marcar_uma_entrega_que_fechou():
    agora = em_sp(2026, 6, 8, 15)
    with pytest.raises(Recusa, match="fechou às 14h"):
        entrega.escolher("01001000", "van", "2026-06-09", agora)
    with pytest.raises(Recusa, match="já passou"):
        entrega.escolher("01001000", "noite", "2026-06-08", agora)
    with pytest.raises(Recusa, match="não existe para o seu CEP"):
        entrega.escolher("20040002", "van", "2026-06-10", agora)
    assert entrega.escolher("01001000", "noite", "2026-06-09", agora).chega == "9 de jun, das 18h às 21h"
    assert entrega.escolher("20040002", "economica", None, agora).chega == "Até segunda, 15 de jun"


def test_cotar_pela_api(loja):
    r = loja.post("/entrega", json={"cep": "01001-000"}).json()
    assert r["local"] and len(r["dias"]) == 3 and [o["preco_centavos"] for o in r["opcoes"]] == [990, 1690]
    assert loja.post("/entrega", json={"cep": "0100"}).status_code == 422
    assert loja.post("/entrega", json={"cep": "٠١٠٠١٠٠٠"}).status_code == 422
