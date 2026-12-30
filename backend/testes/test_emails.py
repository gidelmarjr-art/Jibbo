import smtplib
import socket
import threading
from datetime import UTC, datetime, timedelta
from email import message_from_bytes, policy

import pytest
from sqlalchemy import select, update

from app.banco import Sessao
from app.config import config
from app.modelos import Email, Pedido
from app.servicos import emails
from app.tarefas import varrer

NA_ENTREGA = {"tipo": "entrega", "modo": "maquininha"}


def todos(**onde) -> list[Email]:
    with Sessao() as banco:
        return list(banco.scalars(select(Email).filter_by(**onde).order_by(Email.id)))


def test_um_email_para_cada_passo(comprar, painel, loja, dono):
    p = comprar()
    loja.post(f"/pedidos/{p['numero']}/pix/simular", headers=dono(p))
    for para in ("em_separacao", "a_caminho", "entregue"):
        painel.post(f"/painel/pedidos/{p['numero']}/situacao", json={"para": para})
    assert [(e.tipo, e.situacao) for e in todos()] == [(t, "simulado") for t in ("aguardando_pagamento", "confirmado", "a_caminho", "entregue")]
    lista = painel.get(f"/painel/pedidos/{p['numero']}").json()["emails"]
    inteiro = painel.get(f"/painel/emails/{lista[0]['id']}").json()
    assert inteiro["para"] == "iara@exemplo.com" and "Pagar com Pix" in inteiro["html"]


def test_o_link_abre_o_pedido(comprar, loja, dono):
    p = comprar(pagamento=NA_ENTREGA)
    assert f"http://localhost:5190/pedido/{p['numero']}#chave={p['chave']}" in todos()[0].texto


def test_o_que_o_cliente_escreve_nao_vira_html(comprar, novo):
    comprar(cliente=novo()["cliente"] | {"nome": "<img/src=x> Lima"}, pagamento=NA_ENTREGA)
    e = todos()[0]
    assert "<img" not in e.html and "&lt;img/src=x&gt;" in e.html


def test_cancelado_diz_se_o_dinheiro_volta(comprar, loja, dono):
    pago, aberto = comprar(pagamento={"tipo": "cartao", "token": "teste_visa_4242"}), comprar()
    for p in (pago, aberto):
        loja.post(f"/pedidos/{p['numero']}/cancelar", headers=dono(p))
    a, b = todos(tipo="cancelado")
    assert "voltam para você" in a.texto and "Nada foi cobrado" in b.texto


class Correio(threading.Thread):
    """Um servidor SMTP de brinquedo, para o e-mail sair de verdade pela rede."""

    def __init__(self):
        super().__init__(daemon=True)
        self.porta = socket.create_server(("127.0.0.1", 0))
        self.cartas: list[bytes] = []
        self.start()

    def run(self):
        c, _ = self.porta.accept()
        with c, c.makefile("rwb") as f:
            def dizer(t):
                f.write(t.encode() + b"\r\n")
                f.flush()
            dizer("220 oi")
            while linha := f.readline():
                if linha.upper().startswith(b"DATA"):
                    dizer("354 manda")
                    carta = b""
                    while (x := f.readline()) != b".\r\n":
                        carta += x
                    self.cartas.append(carta)
                dizer("250 ok")


def test_sai_pelo_smtp(comprar, monkeypatch):
    correio = Correio()
    monkeypatch.setattr(config, "smtp_url", f"smtp://127.0.0.1:{correio.porta.getsockname()[1]}")
    p = comprar(pagamento=NA_ENTREGA)
    m = message_from_bytes(correio.cartas[0], policy=policy.default)
    assert (m["to"], m["subject"]) == ("iara@exemplo.com", f"Pedido {p['numero']} confirmado")
    assert "Oi, Iara!" in m.get_body(["plain"]).get_content() and "JIBBO" in m.get_body(["html"]).get_content()
    assert todos()[0].situacao == "enviado"


def test_servidor_fora_tenta_de_novo_e_uma_hora_desiste(comprar, monkeypatch):
    def cair(_):
        raise smtplib.SMTPServerDisconnected("fora")

    monkeypatch.setattr(config, "smtp_url", "smtp://127.0.0.1:1")
    monkeypatch.setattr(emails, "_entregar", cair)
    comprar(pagamento=NA_ENTREGA)  # o pedido sai mesmo com o correio fora
    assert (todos()[0].situacao, todos()[0].tentativas) == ("na_fila", 1)
    varrer()
    assert todos()[0].tentativas == 1  # ainda não é hora
    for _ in emails.ESPERAS:
        with Sessao() as banco:
            banco.execute(update(Email).values(sai_em=datetime.now(UTC)))
            banco.commit()
        varrer()
    assert (todos()[0].situacao, todos()[0].tentativas) == ("falhou", 5)


@pytest.mark.parametrize(("dias", "fica"), [(89, True), (91, False)])
def test_dado_de_pedido_cancelado_some(comprar, loja, dono, dias, fica):
    p = comprar()
    loja.post(f"/pedidos/{p['numero']}/cancelar", headers=dono(p))
    velho = datetime.now(UTC) - timedelta(days=dias)
    with Sessao() as banco:
        banco.execute(update(Pedido).values(atualizado_em=velho))
        banco.execute(update(Email).values(criado_em=velho))
        banco.commit()
    varrer()
    with Sessao() as banco:
        q = banco.get(Pedido, p["numero"])
        assert (q.cpf, q.email, q.rua, q.nome) == (("11144477735", "iara@exemplo.com", "Praça da Sé", "Iara Lima") if fica else ("", "", "", "Cliente removido"))
        assert q.total_centavos == 6450 and q.cidade == "São Paulo"
    assert bool(todos()) == fica


def test_a_varredura_pede_a_senha_do_agendador(loja):
    assert loja.get("/tarefas/varrer").status_code == 401
    assert loja.get("/tarefas/varrer", headers={"authorization": "Bearer varredura-do-teste"}).json() == {"vencidos": 0, "emails": 0, "apagados": 0}
