"""O banco de mentira. É o único pedaço da loja que não é de verdade.

Ele tem o formato de um meio de pagamento real: o cartão chega como um token criado no navegador (o número nunca passa por aqui),
o Pix devolve um código, e a confirmação vem depois, em um aviso assinado. Para cobrar de verdade, troque o miolo destas funções
pelas chamadas do Mercado Pago, Pagar.me ou Stripe, e o site passa a criar o token com o script deles.
"""
import hashlib
import hmac
import re
import time
from dataclasses import dataclass

from app.config import config
from app.servicos import Recusa

TESTE = True
BANDEIRAS = {"visa": "Visa", "mastercard": "Mastercard", "amex": "American Express", "elo": "Elo", "hipercard": "Hipercard"}
RECUSA = "0002"
TOLERANCIA = 300


@dataclass(frozen=True)
class Cartao:
    bandeira: str
    final: str


def ler_token(token: str) -> Cartao:
    """`teste_visa_4242`. No meio de pagamento real, bandeira e final vêm da resposta dele."""
    achado = re.fullmatch(r"teste_([a-z]+)_(\d{4})", token)
    if not achado or achado[1] not in BANDEIRAS:
        raise Recusa(400, "Aqui só entram cartões de teste.", "cartao")
    return Cartao(BANDEIRAS[achado[1]], achado[2])


def cobrar_cartao(cobranca_id: str, valor_centavos: int, cartao: Cartao, parcelas: int) -> bool:
    """Verdadeiro se o banco aprovou. `cobranca_id` é a chave que impede cobrar duas vezes."""
    return cartao.final != RECUSA


def criar_pix(cobranca_id: str, valor_centavos: int, pedido_id: str) -> str:
    """O texto do copia e cola. Este não é um Pix válido, de propósito: nenhum app de banco paga."""
    return f"Jibbo, pedido {pedido_id}. Loja de demonstracao: este codigo nao cobra nada."


def devolver(cobranca_id: str, valor_centavos: int) -> None:
    """Estorna. Pedir duas vezes a devolução da mesma cobrança não pode devolver em dobro."""


def assinar(corpo: bytes, quando: int | None = None) -> str:
    t = str(quando or int(time.time()))
    return f"t={t},v1={hmac.new(f'aviso\n{config.segredo}'.encode(), t.encode() + b'.' + corpo, hashlib.sha256).hexdigest()}"


def assinatura_vale(corpo: bytes, assinatura: str) -> bool:
    """O endereço do aviso é público: sem a assinatura certa, qualquer um marcaria um pedido como pago."""
    achado = re.fullmatch(r"t=(\d{1,12}),v1=[0-9a-f]{64}", assinatura)
    return bool(achado) and abs(time.time() - int(achado[1])) <= TOLERANCIA and hmac.compare_digest(assinar(corpo, int(achado[1])), assinatura)
