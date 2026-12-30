"""Quem pode ver o quê: o crachá do painel e a chave de cada pedido. Nada disso fica gravado, tudo se confere pela assinatura."""
import hashlib
import hmac
import time

from app.config import config


def _assinar(uso: str, texto: str, extra: str = "") -> str:
    return hmac.new(f"{uso}\n{config.segredo}\n{extra}".encode(), texto.encode(), hashlib.sha256).hexdigest()


def senha_certa(senha: str) -> bool:
    return hmac.compare_digest(senha.encode(), config.painel_senha.encode())


def novo_cracha() -> str:
    vence = str(int(time.time()) + config.painel_horas * 3600)
    # a senha entra na conta: trocar a senha derruba quem já estava dentro
    return f"{vence}.{_assinar('painel', vence, config.painel_senha)}"


def cracha_vale(cracha: str | None) -> bool:
    vence, _, assinatura = (cracha or "").partition(".")
    return hmac.compare_digest(assinatura.encode(), _assinar("painel", vence, config.painel_senha).encode()) and int(vence) > time.time()


def chave_do_pedido(id: str) -> str:
    """Abre um pedido só. Vai no link do e-mail e fica no navegador de quem comprou."""
    return _assinar("pedido", id)[:32]


def chave_vale(id: str, chave: str) -> bool:
    return hmac.compare_digest(chave_do_pedido(id).encode(), chave.encode())
