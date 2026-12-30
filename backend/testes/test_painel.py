import pytest

from app.main import app
from app.servicos import acesso


def ir(painel, p, para, **mais):
    return painel.post(f"/painel/pedidos/{p['numero']}/situacao", json={"para": para} | mais)


def test_tudo_do_painel_pede_senha(loja):
    portas = {(m.upper(), r) for r, ms in app.openapi()["paths"].items() if r.startswith("/painel/") for m in ms} - {("POST", "/painel/entrar"), ("POST", "/painel/sair")}
    assert len(portas) == 11
    for metodo, rota in portas:
        assert loja.request(metodo, rota.replace("{id}", "1").replace("{numero}", "JB-AAAAAA").replace("{codigo}", "X"), json={}).status_code == 401, rota


def test_cracha_inventado_ou_vencido(loja, monkeypatch):
    assert loja.post("/painel/entrar", json={"senha": "errada"}).status_code == 401
    for ruim in ("", "abc", "9999999999.abc", "9999999999."):
        assert not acesso.cracha_vale(ruim)
    bom = acesso.novo_cracha()
    assert acesso.cracha_vale(bom)
    monkeypatch.setattr(acesso.time, "time", lambda: 9_999_999_999)
    assert not acesso.cracha_vale(bom)


def test_ninguem_adivinha_a_senha(loja):
    for _ in range(8):
        loja.post("/painel/entrar", json={"senha": "errada"})
    assert loja.post("/painel/entrar", json={"senha": "senha-do-teste"}).status_code == 429


def test_sair(painel):
    assert painel.get("/painel/resumo").status_code == 200
    painel.post("/painel/sair")
    assert painel.get("/painel/resumo").status_code == 401


def test_o_caminho_do_pedido(painel, comprar, loja, dono):
    p = comprar(pagamento={"tipo": "entrega", "modo": "maquininha"})
    aberto = painel.get(f"/painel/pedidos/{p['numero']}").json()
    assert (aberto["cpf"], aberto["telefone"], aberto["proximas"]) == ("11144477735", "11900000000", ["em_separacao", "cancelado"])
    assert ir(painel, p, "a_caminho").status_code == 409  # um passo por vez
    assert ir(painel, p, "em_separacao").json()["proximas"] == ["a_caminho", "cancelado"]
    assert ir(painel, p, "a_caminho", rastreio="BR123456789").json()["proximas"] == ["entregue"]
    assert ir(painel, p, "cancelado").status_code == 409  # já saiu da loja
    fim = ir(painel, p, "entregue").json()
    assert fim["proximas"] == [] and fim["pagamento"]["situacao"] == "pago"
    visto = loja.get(f"/pedidos/{p['numero']}", headers=dono(p)).json()
    assert visto["entrega"]["rastreio"] == "BR123456789" and [h["situacao"] for h in visto["historico"]] == ["confirmado", "em_separacao", "a_caminho", "entregue"]


def test_a_loja_cancela_e_devolve(painel, comprar, estoque):
    p = comprar(pagamento={"tipo": "cartao", "token": "teste_visa_4242"})
    ir(painel, p, "em_separacao")
    c = ir(painel, p, "cancelado").json()
    assert (c["motivo"], c["pagamento"]["situacao"]) == ("loja", "devolvido") and estoque("mirtilo") == 200


def test_lista_busca_e_filtro(painel, comprar, loja, novo):
    a, b = comprar(), comprar(pagamento={"tipo": "entrega", "modo": "maquininha"})
    loja.post("/pedidos", json=novo(pagamento={"tipo": "cartao", "token": "teste_visa_0002"}))

    def lista(**f):
        r = painel.post("/painel/pedidos", json=f).json()
        assert r["quantos"] == len(r["pedidos"])
        return [x["id"] for x in r["pedidos"]]

    assert set(lista()) == set(lista(filtro="todos")) == {a["numero"], b["numero"]}
    assert lista(filtro="confirmado") == [b["numero"]]
    assert len(lista(filtro="cancelado")) == 1  # o cartão recusado só aparece aqui
    assert lista(busca=a["numero"][3:].lower()) == [a["numero"]]
    assert len(lista(busca="iara")) == 2 and lista(busca="%") == [] and lista(busca="ninguém") == []
    assert painel.post("/painel/pedidos", json={}).json()["pedidos"][0]["barras"] == 4


def test_resumo_do_dia(painel, comprar):
    comprar()  # esperando o Pix: ainda não é venda
    comprar(["mirtilo", "mirtilo", "cacau", "cacau"], pagamento={"tipo": "entrega", "modo": "maquininha"})
    r = painel.get("/painel/resumo").json()
    assert r["hoje"] == {"pedidos": 1, "total_centavos": 4960 + 1690}
    assert r["situacoes"] == {"aguardando_pagamento": 1, "confirmado": 1, "em_separacao": 0, "a_caminho": 0}
    assert r["separar"] == [{"sabor_id": "cacau", "barras": 2}, {"sabor_id": "mirtilo", "barras": 2}]
    assert [x["sabor_id"] for x in r["acabando"]] == ["cookie", "cacau"]


def test_preco_novo_vale_na_hora_e_nao_mexe_no_pedido_velho(painel, comprar, loja, novo, dono):
    p = comprar()
    s = painel.patch("/painel/sabores/mirtilo", json={"preco_centavos": 1390}).json()[0]
    assert (s["preco_centavos"], s["vendidas"], s["estoque"]) == (1390, 4, 196)
    assert loja.get("/sabores").json()[0]["preco_centavos"] == 1390
    assert loja.post("/pedidos", json=novo()).json()["motivo"] == "preco"
    assert loja.get(f"/pedidos/{p['numero']}", headers=dono(p)).json()["contas"]["sub_centavos"] == 4760


def test_estoque_entra_e_sai(painel, estoque, loja):
    painel.post("/painel/sabores/cookie/estoque", json={"quantidade": 100})
    assert estoque("cookie") == 100 and loja.get("/sabores").json()[2]["disponivel"]
    assert painel.post("/painel/sabores/cookie/estoque", json={"quantidade": -101}).status_code == 409
    painel.post("/painel/sabores/cookie/estoque", json={"quantidade": -100})
    assert estoque("cookie") == 0
    assert painel.post("/painel/sabores/cookie/estoque", json={"quantidade": 0}).status_code == 422
    assert painel.post("/painel/sabores/nada/estoque", json={"quantidade": 1}).status_code == 404


def test_tirar_um_sabor_da_loja(painel, loja, novo):
    painel.patch("/painel/sabores/mirtilo", json={"ativo": False})
    assert loja.post("/pedidos", json=novo()).json()["motivo"] == "estoque"


@pytest.mark.parametrize("ruim", [{"codigo": "a b"}, {"codigo": "NOVO", "texto": "Nada"}, {"codigo": "NOVO", "texto": "Tudo", "porcento": 100}])
def test_cupom_mal_feito(painel, ruim):
    assert painel.post("/painel/cupons", json=ruim).status_code == 422


def test_cupom_pelo_painel(painel, loja):
    c = painel.post("/painel/cupons", json={"codigo": "VERAO", "texto": "15% no verão", "porcento": 15, "limite": 100}).json()
    assert (c["usos"], c["ativo"]) == (0, True) and loja.post("/cupons", json={"codigo": "verao"}).json()["porcento"] == 15
    assert painel.post("/painel/cupons", json={"codigo": "VERAO", "texto": "Outro", "porcento": 5}).status_code == 409
    painel.patch("/painel/cupons/VERAO", json={"ativo": False})
    assert loja.post("/cupons", json={"codigo": "VERAO"}).status_code == 404
    painel.post("/painel/cupons", json={"codigo": "VELHO", "texto": "Já foi", "porcento": 5, "vale_ate": "2020-01-01T00:00:00Z"})
    assert loja.post("/cupons", json={"codigo": "VELHO"}).status_code == 404
