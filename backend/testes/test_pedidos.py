import re
from concurrent.futures import ThreadPoolExecutor

import pytest
from fastapi.testclient import TestClient

from app.banco import Sessao
from app.main import app
from app.modelos import Cupom, Pedido


def test_pedido_com_pix(comprar, estoque):
    p = comprar(["mirtilo", "mirtilo", "cacau", "mirtilo"])
    assert re.fullmatch(r"JB-[2-9A-HJKMNP-Z]{6}", p["numero"])
    assert (p["situacao"], p["pagamento"]["situacao"]) == ("aguardando_pagamento", "pendente")
    assert "nao cobra nada" in p["pagamento"]["pix"]["codigo"]
    assert p["contas"] == {"sub_centavos": 4860, "desconto_centavos": 0, "frete_centavos": 1690, "total_centavos": 6550}
    assert p["caixas"] == [{"espacos": ["mirtilo", "mirtilo", "cacau", "mirtilo"], "quantidade": 1, "preco_centavos": 4860}]
    assert (estoque("mirtilo"), estoque("cacau")) == (197, 19)


def test_a_resposta_nao_leva_cpf_nem_telefone(comprar):
    p = str(comprar())
    assert "11144477735" not in p and "11900000000" not in p


def test_quantidade_vale_para_a_caixa_toda(comprar, estoque):
    p = comprar(caixas=[{"espacos": ["mirtilo"] * 6, "quantidade": 3}], total=1190 * 18 + 1690)
    assert p["contas"]["sub_centavos"] == 1190 * 18 and estoque("mirtilo") == 182


def test_o_mesmo_clique_duas_vezes_e_um_pedido_so(loja, novo, estoque):
    corpo = novo()
    a, b = loja.post("/pedidos", json=corpo), loja.post("/pedidos", json=corpo)
    assert a.json()["numero"] == b.json()["numero"] and estoque("mirtilo") == 196


def test_o_mesmo_clique_ao_mesmo_tempo(novo, estoque):
    corpo = novo(["cacau"] * 16)  # só há 20: a segunda não teria barra
    with ThreadPoolExecutor(6) as juntos:
        r = list(juntos.map(lambda _: TestClient(app).post("/pedidos", json=corpo), range(6)))
    assert {x.status_code for x in r} == {201} and len({x.json()["numero"] for x in r}) == 1 and estoque("cacau") == 4


def test_as_ultimas_barras_sao_de_uma_pessoa_so(novo, estoque):
    corpos = [novo(["cacau"] * 8) for _ in range(6)]  # 48 barras para 20 na prateleira
    with ThreadPoolExecutor(6) as juntos:
        r = [x.status_code for x in juntos.map(lambda c: TestClient(app).post("/pedidos", json=c), corpos)]
    assert sorted(r) == [201, 201, 409, 409, 409, 409] and estoque("cacau") == 4


@pytest.mark.parametrize(("sabor", "recado"), [("cookie", "Massa de Cookie acabou"), ("fora", "Fora de Linha acabou"), ("inventado", "saiu da loja")])
def test_sabor_que_nao_da_para_vender(loja, novo, sabor, recado, estoque):
    r = loja.post("/pedidos", json=novo(["mirtilo", "mirtilo", "mirtilo", sabor]))
    assert (r.status_code, r.json()["motivo"]) == (409, "estoque") and recado in r.json()["detail"]
    assert estoque("mirtilo") == 200


def test_falta_de_estoque_diz_quanto_tem(loja, novo):
    r = loja.post("/pedidos", json=novo(["cacau"] * 16, ["cacau"] * 8))
    assert r.json()["detail"] == "Só temos 20 barras de Morango Cacau, e o carrinho pede 24."


def test_o_navegador_nao_manda_no_preco(loja, novo, estoque):
    r = loja.post("/pedidos", json=novo(total=100))
    assert (r.status_code, r.json()["motivo"]) == (409, "preco") and "64,50" in r.json()["detail"]
    assert estoque("mirtilo") == 200


def test_cupom_de_desconto_e_de_entrega(comprar):
    # 10% de R$ 48,60 e a entrega cheia
    p = comprar(["mirtilo", "mirtilo", "mirtilo", "cacau"], cupom="jibbo10", total=4860 - 486 + 1690)
    assert p["contas"]["desconto_centavos"] == 486 and p["cupom"] == "JIBBO10"
    assert comprar(cupom="ENTREGA0", total=4760)["contas"]["frete_centavos"] == 0


def test_meio_centavo_sobe():
    from app.servicos.cupons import descontar
    assert descontar(Cupom(codigo="X", porcento=10, minimo_centavos=0, frete_gratis=False), 4765, 0) == (477, 0)


def test_cupom_com_limite_e_com_minimo(loja, novo, comprar, dono):
    with Sessao() as banco:
        banco.add_all([Cupom(codigo="UMSO", texto="Um uso", porcento=50, limite=1), Cupom(codigo="MINIMO", texto="Acima de R$ 100", porcento=5, minimo_centavos=10_000)])
        banco.commit()
    p = comprar(cupom="UMSO", total=2380 + 1690)
    assert loja.post("/pedidos", json=novo(cupom="UMSO", total=2380 + 1690)).json()["motivo"] == "cupom"
    # quem desiste devolve o uso
    loja.post(f"/pedidos/{p['numero']}/cancelar", headers=dono(p))
    comprar(cupom="UMSO", total=2380 + 1690)
    assert "a partir de R$\u00a0100,00" in loja.post("/pedidos", json=novo(cupom="MINIMO")).json()["detail"]


def test_transportadora_para_fora_da_capital(comprar, loja, novo):
    rio = {"cep": "20040002", "rua": "Rua da Quitanda", "numero": "", "bairro": "Centro", "cidade": "Rio de Janeiro", "uf": "RJ"}
    p = comprar(endereco=rio, entrega={"metodo": "economica", "dia": None}, total=4760 + 2490)
    assert not p["entrega"]["local"] and p["entrega"]["chega"].startswith("Até ")
    r = loja.post("/pedidos", json=novo(endereco=rio, entrega={"metodo": "economica"}, total=4760 + 2490, pagamento={"tipo": "entrega", "modo": "maquininha"}))
    assert (r.status_code, r.json()["motivo"]) == (409, "entrega")


@pytest.mark.parametrize(("parte", "campo", "valor"), [
    ("cliente", "nome", "Iara"), ("cliente", "nome", "Iara\r\nBcc: x@y.com"), ("cliente", "email", "iara@"), ("cliente", "email", "a@b.com>, <c@d.com"),
    ("cliente", "telefone", "(20) 90000-0000"), ("cliente", "telefone", "11 80000-0000"), ("cliente", "cpf", "111.111.111-11"), ("cliente", "cpf", "111.444.777-36"),
    ("endereco", "uf", "RJ"), ("endereco", "cep", "123"), ("endereco", "rua", ""),
])
def test_dado_errado_nao_passa(loja, novo, parte, campo, valor):
    corpo = novo()
    corpo[parte][campo] = valor
    r = loja.post("/pedidos", json=corpo)
    assert r.status_code == 422 and any(c.startswith(parte) for c in r.json()["campos"])
    # a recusa não repete o que a pessoa escreveu
    assert "111" not in r.text


def test_caixa_pela_metade_nao_passa(loja, novo):
    assert loja.post("/pedidos", json=novo(["mirtilo"] * 5)).status_code == 422
    assert loja.post("/pedidos", json=novo() | {"caixas": []}).status_code == 422


def test_numero_de_cartao_nao_tem_por_onde_entrar(loja, novo):
    r = loja.post("/pedidos", json=novo(pagamento={"tipo": "cartao", "token": "teste_visa_4242", "numero": "4242424242424242"}))
    assert r.status_code == 422 and "4242424242424242" not in r.text


def test_so_o_dono_abre_o_pedido(loja, comprar, dono):
    a, b = comprar(), comprar()
    assert loja.get(f"/pedidos/{a['numero']}", headers=dono(a)).json()["numero"] == a["numero"]
    assert loja.get(f"/pedidos/{a['numero']}").status_code == 401
    assert loja.get(f"/pedidos/{a['numero']}", headers=dono(b)).status_code == 401
    for rota in ("pix", "cancelar", "pix/simular"):
        assert loja.post(f"/pedidos/{a['numero']}/{rota}", headers=dono(b)).status_code == 401


def test_achar_pelo_numero_e_pelo_email(loja, comprar):
    p = comprar()
    certo = loja.post("/pedidos/consulta", json={"numero": p["numero"][3:].lower(), "email": "IARA@exemplo.com"})
    assert certo.json()["chave"] == p["chave"]
    errados = [loja.post("/pedidos/consulta", json=c) for c in ({"numero": p["numero"], "email": "outro@exemplo.com"}, {"numero": "JB-ZZZZZZ", "email": "iara@exemplo.com"})]
    assert [e.status_code for e in errados] == [404, 404] and errados[0].json() == errados[1].json()


def test_ninguem_adivinha_pedido(loja, comprar):
    p = comprar()
    for _ in range(15):
        loja.post("/pedidos/consulta", json={"numero": "JB-ZZZZZZ", "email": "a@b.com"})
    assert loja.post("/pedidos/consulta", json={"numero": p["numero"], "email": "iara@exemplo.com"}).status_code == 429


def test_cliente_cancela_antes_da_separacao(loja, comprar, dono, estoque, painel):
    p = comprar(pagamento={"tipo": "entrega", "modo": "dinheiro", "troco_centavos": 10_000})
    assert p["situacao"] == "confirmado" and p["pagamento"]["texto"] == "Dinheiro na entrega, troco para R$\u00a0100,00" and p["pode_cancelar"]
    c = loja.post(f"/pedidos/{p['numero']}/cancelar", headers=dono(p)).json()
    assert (c["situacao"], c["motivo"], c["pagamento"]["situacao"], c["pode_cancelar"]) == ("cancelado", "cliente", "cancelado", False)
    assert estoque("mirtilo") == 200
    assert loja.post(f"/pedidos/{p['numero']}/cancelar", headers=dono(p)).status_code == 409 and estoque("mirtilo") == 200
    q = comprar(pagamento={"tipo": "entrega", "modo": "maquininha"})
    painel.post(f"/painel/pedidos/{q['numero']}/situacao", json={"para": "em_separacao"})
    assert loja.post(f"/pedidos/{q['numero']}/cancelar", headers=dono(q)).status_code == 409


def test_troco_menor_que_o_pedido(loja, novo):
    assert loja.post("/pedidos", json=novo(pagamento={"tipo": "entrega", "modo": "dinheiro", "troco_centavos": 1000})).status_code == 409


def test_a_conta_do_banco_sempre_fecha(comprar):
    p = comprar()
    with Sessao() as banco:
        banco.get(Pedido, p["numero"]).total_centavos = 1
        with pytest.raises(Exception, match="ck_pedidos_total"):
            banco.commit()
