import json
import time

from sqlalchemy import select

from app.banco import Sessao
from app.modelos import Cobranca, Pedido
from app.servicos import meio_pagamento
from app.tarefas import varrer

CARTAO = {"tipo": "cartao", "token": "teste_visa_4242", "parcelas": 1}


def cobranca_de(numero: str, qual: int = -1) -> Cobranca:
    with Sessao() as banco:
        return banco.scalars(select(Cobranca).where(Cobranca.pedido_id == numero).order_by(Cobranca.criada_em)).all()[qual]


def avisar(loja, id: str, situacao: str = "aprovada", assinatura: str | None = None):
    corpo = json.dumps({"cobranca": id, "situacao": situacao}).encode()
    return loja.post("/pagamentos/aviso", content=corpo, headers={"x-jibbo-assinatura": meio_pagamento.assinar(corpo) if assinatura is None else assinatura})


def ver(loja, p, dono):
    return loja.get(f"/pedidos/{p['numero']}", headers=dono(p)).json()


def test_cartao_aprovado(comprar):
    p = comprar(pagamento=CARTAO)
    assert (p["situacao"], p["pagamento"]["situacao"], p["pagamento"]["texto"]) == ("confirmado", "pago", "Visa com final 4242, à vista")
    assert [h["situacao"] for h in p["historico"]] == ["aguardando_pagamento", "confirmado"]


def test_parcelas(comprar, loja, novo):
    total = 1190 * 12 + 1690
    p = comprar(["mirtilo"] * 12, pagamento=CARTAO | {"parcelas": 3})
    assert p["pagamento"]["texto"] == "Visa com final 4242, 3 vezes de R$\u00a053,23" and p["contas"]["total_centavos"] == total
    assert loja.post("/pedidos", json=novo(pagamento=CARTAO | {"parcelas": 3})).status_code == 409


def test_cartao_recusado_devolve_tudo(loja, novo, estoque):
    corpo = novo(pagamento=CARTAO | {"token": "teste_visa_0002"}, cupom="JIBBO10", total=4760 - 476 + 1690)
    r = loja.post("/pedidos", json=corpo)
    assert (r.status_code, r.json()["motivo"]) == (402, "cartao") and estoque("mirtilo") == 200
    assert loja.post("/pedidos", json=corpo).status_code == 402
    with Sessao() as banco:
        p = banco.scalars(select(Pedido)).one()
        assert (p.situacao, p.motivo, p.emails) == ("cancelado", "cartao_recusado", [])


def test_cartao_que_nao_e_de_teste(loja, novo, estoque):
    assert loja.post("/pedidos", json=novo(pagamento=CARTAO | {"token": "tok_de_verdade"})).status_code == 400
    assert estoque("mirtilo") == 200


def test_muitos_cartoes_recusados(loja, novo):
    for _ in range(6):
        assert loja.post("/pedidos", json=novo(pagamento=CARTAO | {"token": "teste_visa_0002"})).status_code == 402
    assert loja.post("/pedidos", json=novo(pagamento=CARTAO)).status_code == 429
    assert loja.post("/pedidos", json=novo()).status_code == 201  # o Pix continua aberto


def test_pix_cai_pelo_aviso_assinado(loja, comprar, dono):
    p = comprar()
    assert avisar(loja, cobranca_de(p["numero"]).id).status_code == 204
    v = ver(loja, p, dono)
    assert (v["situacao"], v["pagamento"]["situacao"], v["pagamento"]["pix"]) == ("confirmado", "pago", None)
    # o mesmo aviso de novo não muda nada
    assert avisar(loja, cobranca_de(p["numero"]).id).status_code == 204 and ver(loja, p, dono) == v


def test_aviso_falso_nao_paga(loja, comprar, dono):
    p = comprar()
    id = cobranca_de(p["numero"]).id
    corpo = json.dumps({"cobranca": id, "situacao": "aprovada"}).encode()
    velha = meio_pagamento.assinar(corpo, int(time.time()) - 900)
    for ruim in ("", "t=1,v1=" + "0" * 64, "qualquer coisa", velha, meio_pagamento.assinar(b"outro corpo")):
        assert avisar(loja, id, assinatura=ruim).status_code == 401
    assert ver(loja, p, dono)["situacao"] == "aguardando_pagamento"


def test_aviso_de_cobranca_que_nao_e_nossa(loja):
    assert avisar(loja, "nao-existe").status_code == 204


def test_simular_usa_a_mesma_porta(loja, comprar, dono):
    p = comprar()
    r = loja.post(f"/pedidos/{p['numero']}/pix/simular", headers=dono(p))
    assert r.json()["situacao"] == "confirmado"
    assert loja.post(f"/pedidos/{p['numero']}/pix/simular", headers=dono(p)).status_code == 409


def test_codigo_vencido_gera_outro(loja, comprar, dono, passar_o_tempo):
    p = comprar()
    passar_o_tempo(p["numero"], 40)
    novo = loja.post(f"/pedidos/{p['numero']}/pix", headers=dono(p)).json()
    assert novo["pagamento"]["pix"]["vence_em"] > ver(loja, p, dono)["criado_em"] and novo["pagamento"]["pix"]["vence_em"] <= novo["reserva_ate"]
    # quem pagou o código velho também é atendido, e pagar os dois devolve um
    avisar(loja, cobranca_de(p["numero"], 0).id)
    assert ver(loja, p, dono)["situacao"] == "confirmado"
    avisar(loja, cobranca_de(p["numero"], 1).id)
    assert [cobranca_de(p["numero"], i).situacao for i in (0, 1)] == ["aprovada", "devolvida"]


def test_reserva_vence_e_as_barras_voltam(loja, comprar, dono, estoque, passar_o_tempo):
    p = comprar()
    assert estoque("mirtilo") == 196 and varrer()["vencidos"] == 0
    passar_o_tempo(p["numero"], 121)
    assert varrer()["vencidos"] == 1 and estoque("mirtilo") == 200
    v = ver(loja, p, dono)
    assert (v["situacao"], v["motivo"], v["pagamento"]["situacao"]) == ("cancelado", "pix_vencido", "cancelado")
    # o Pix que cai depois disso volta para quem pagou
    avisar(loja, cobranca_de(p["numero"]).id)
    assert cobranca_de(p["numero"]).situacao == "devolvida" and ver(loja, p, dono)["situacao"] == "cancelado" and estoque("mirtilo") == 200


def test_abrir_o_pedido_ja_vence_a_reserva(loja, comprar, dono, estoque, passar_o_tempo):
    p = comprar()
    passar_o_tempo(p["numero"], 121)
    visto = ver(loja, p, dono)
    assert (visto["situacao"], visto["motivo"], visto["pagamento"]["pix"]) == ("cancelado", "pix_vencido", None)
    assert estoque("mirtilo") == 200


def test_pedir_outro_codigo_depois_da_reserva(loja, comprar, dono, estoque, passar_o_tempo):
    p = comprar()
    passar_o_tempo(p["numero"], 121)
    assert loja.post(f"/pedidos/{p['numero']}/pix", headers=dono(p)).status_code == 409
    assert ver(loja, p, dono)["situacao"] == "cancelado" and estoque("mirtilo") == 200


def test_compra_nova_libera_reserva_vencida(comprar, passar_o_tempo, estoque):
    p = comprar(["cacau"] * 16)
    passar_o_tempo(p["numero"], 121)
    comprar(["cacau"] * 16)  # sem esperar a varredura
    assert estoque("cacau") == 4


def test_cancelar_pago_devolve_o_dinheiro(loja, comprar, dono, estoque):
    p = comprar(pagamento=CARTAO)
    c = loja.post(f"/pedidos/{p['numero']}/cancelar", headers=dono(p)).json()
    assert c["pagamento"]["situacao"] == "devolvido" and cobranca_de(p["numero"]).situacao == "devolvida" and estoque("mirtilo") == 200
