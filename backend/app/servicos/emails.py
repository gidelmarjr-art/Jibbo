"""Os e-mails do pedido. `anotar` monta e põe na caixa de saída; `enviar_pendentes` entrega pelo SMTP."""
import logging
import smtplib
import ssl
from contextlib import suppress
from datetime import UTC, datetime, timedelta
from email.message import EmailMessage
from functools import partial
from html import escape
from urllib.parse import unquote, urlsplit

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import config
from app.modelos import Email, Pedido
from app.servicos import acesso, reais

log = logging.getLogger("jibbo.emails")
# espera antes de cada nova tentativa, em minutos. Depois da última, o e-mail fica como `falhou`
ESPERAS = [1, 5, 30, 180]


def link_do_pedido(pedido: Pedido) -> str:
    # a chave vai depois do #: o navegador não manda essa parte para servidor nenhum
    return f"{config.site_url.rstrip('/')}/pedido/{pedido.id}#chave={acesso.chave_do_pedido(pedido.id)}"


def _partes(pedido: Pedido, tipo: str) -> tuple[str, list[str], str]:
    """Assunto, parágrafos e o texto do botão."""
    n, total, chega = pedido.id, reais(pedido.total_centavos), pedido.entrega_chega[0].lower() + pedido.entrega_chega[1:]
    if tipo == "aguardando_pagamento":
        return f"Falta só o Pix do pedido {n}", [f"Guardamos as suas barras. Assim que o Pix de {total} cair, a caixa vai para a bancada.", "O código está na página do pedido. Se ele vencer, dá para gerar outro lá mesmo."], "Pagar com Pix"
    if tipo == "confirmado":
        pagamento = "Você paga quando a caixa chegar." if pedido.pagamento_tipo == "entrega" else "O pagamento foi aprovado."
        return f"Pedido {n} confirmado", [f"{pagamento} Agora a gente separa as barras e fecha a caixa.", f"{pedido.entrega_nome}: {chega}."], "Acompanhar o pedido"
    if tipo == "a_caminho":
        rastreio = [f"Código de rastreio: {pedido.rastreio}."] if pedido.rastreio else []
        return f"A sua caixa saiu, pedido {n}", [f"{pedido.entrega_nome}: {chega}.", *rastreio], "Ver onde está"
    if tipo == "entregue":
        return f"A caixa chegou, pedido {n}", ["Esperamos que você goste. Guarde as barras em lugar fresco e seco.", "Se algo veio errado, responda este e-mail. Você tem 7 dias para desistir da compra."], "Ver o pedido"
    motivo = {"pix_vencido": "O Pix não caiu a tempo, e as barras voltaram para a prateleira.", "cliente": "Cancelamos, como você pediu.", "loja": "Não conseguimos atender este pedido, e pedimos desculpas."}.get(pedido.motivo or "", "O pedido foi cancelado.")
    volta = f"Os {total} voltam para você pela mesma forma de pagamento." if pedido.pagamento_situacao == "devolvido" else "Nada foi cobrado."
    return f"Pedido {n} cancelado", [motivo, volta], "Ver o pedido"


def _linhas(pedido: Pedido) -> list[tuple[str, str]]:
    caixas = [(f"{c.quantidade} × caixa de {len(c.espacos)}: " + ", ".join(f"{b.quantidade} {b.nome}" for b in c.barras), reais(c.preco_centavos * c.quantidade)) for c in pedido.caixas]
    desconto = [(f"Cupom {pedido.cupom}", "− " + reais(pedido.desconto_centavos))] if pedido.desconto_centavos else []
    return [*caixas, *desconto, (pedido.entrega_nome, reais(pedido.frete_centavos) if pedido.frete_centavos else "Grátis"), ("Total", reais(pedido.total_centavos))]


def montar(pedido: Pedido, tipo: str) -> tuple[str, str, str]:
    """Assunto, texto puro e HTML. Tudo que o cliente escreveu passa por `escape`."""
    assunto, paragrafos, botao = _partes(pedido, tipo)
    ola, link, linhas = f"Oi, {pedido.primeiro_nome}!", link_do_pedido(pedido), _linhas(pedido)
    demo = "Loja de demonstração: nada foi cobrado e nenhuma caixa será enviada."
    texto = "\n\n".join([ola, *paragrafos, "\n".join(f"{a}: {b}" for a, b in linhas), f"{botao}: {link}", demo])
    p = "".join(f'<p style="margin:0 0 14px">{escape(x)}</p>' for x in paragrafos)
    tabela = "".join(f'<tr><td style="padding:8px 12px 8px 0;vertical-align:top{";font-weight:700" if a == "Total" else ""}">{escape(a)}</td><td style="padding:8px 0;text-align:right;white-space:nowrap;vertical-align:top;font-weight:700">{escape(b)}</td></tr>' for a, b in linhas)
    html = (
        '<!doctype html><html lang="pt-BR"><body style="margin:0;background:#eef1fa;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#1c2546">'
        f'<div style="display:none">{escape(paragrafos[0])}</div>'
        '<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:28px 14px">'
        '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border-radius:24px">'
        '<tr><td style="background:#4d64ab;border-radius:24px 24px 0 0;padding:22px 28px;color:#ffffff;font-size:30px;font-weight:900;letter-spacing:-1px">JIBBO</td></tr>'
        f'<tr><td style="padding:28px"><h1 style="margin:0 0 14px;font-size:24px;line-height:1.2">{escape(ola)}</h1>{p}'
        f'<p style="margin:22px 0"><a href="{escape(link)}" style="display:inline-block;background:#4d64ab;color:#ffffff;text-decoration:none;font-weight:700;padding:14px 26px;border-radius:999px">{escape(botao)}</a></p>'
        f'<table role="presentation" width="100%" cellspacing="0" cellpadding="0">{tabela}</table>'
        f'<p style="margin:22px 0 0;font-size:14px;color:#4b5575">{escape(demo)}</p></td></tr></table></td></tr></table></body></html>'
    )
    return assunto, texto, html


def anotar(pedido: Pedido, tipo: str) -> None:
    """Entra na mesma transação da mudança: ou os dois ficam, ou nenhum."""
    if any(e.tipo == tipo for e in pedido.emails):
        return
    agora = datetime.now(UTC)
    assunto, texto, html = montar(pedido, tipo)
    pedido.emails.append(Email(tipo=tipo, para=pedido.email, assunto=assunto, texto=texto, html=html, situacao="na_fila", tentativas=0, sai_em=agora, criado_em=agora))


def _entregar(e: Email) -> None:
    servidor = urlsplit(config.smtp_url)
    m = EmailMessage()
    m["Subject"], m["From"], m["To"] = e.assunto, config.email_de, e.para
    # o mesmo e-mail enviado duas vezes leva o mesmo número: o servidor de quem recebe junta os dois
    m["Message-ID"] = f"<{e.pedido_id}.{e.tipo}@jibbo>"
    m.set_content(e.texto)
    m.add_alternative(e.html, subtype="html")
    classe = partial(smtplib.SMTP_SSL, context=ssl.create_default_context()) if servidor.scheme == "smtps" else smtplib.SMTP
    s = classe(servidor.hostname, servidor.port or (465 if servidor.scheme == "smtps" else 587), timeout=10)
    try:
        if servidor.username:
            if servidor.scheme != "smtps":
                s.starttls(context=ssl.create_default_context())  # senha nunca vai aberta, nem para um servidor sem certificado
            s.login(unquote(servidor.username), unquote(servidor.password or ""))
        s.send_message(m)
    finally:
        # a carta já foi aceita: um tropeço na despedida não pode fazer ela sair outra vez
        with suppress(OSError, smtplib.SMTPException):
            s.quit()
        s.close()


def enviar_pendentes(banco: Session, no_maximo: int = 20) -> int:
    """Um por vez e cada um com a sua transação: um endereço ruim não segura os outros."""
    foram = 0
    for _ in range(no_maximo):
        # skip_locked: dois processos nunca pegam o mesmo e-mail
        e = banco.scalar(select(Email).where(Email.situacao == "na_fila", Email.sai_em <= datetime.now(UTC)).order_by(Email.id).limit(1).with_for_update(skip_locked=True))
        if not e:
            break
        try:
            if config.smtp_url:
                _entregar(e)
            e.situacao, e.enviado_em = "enviado" if config.smtp_url else "simulado", datetime.now(UTC)
            foram += 1
        except (OSError, smtplib.SMTPException) as erro:
            # nem o endereço nem o texto do servidor vão para o registro: os dois podem trazer dados do cliente
            log.warning("e-mail %s do pedido %s não saiu: %s", e.tipo, e.pedido_id, type(erro).__name__)
            if e.tentativas < len(ESPERAS):
                e.sai_em = datetime.now(UTC) + timedelta(minutes=ESPERAS[e.tentativas])
            else:
                e.situacao = "falhou"
            e.tentativas += 1
        banco.commit()
    banco.rollback()
    return foram
