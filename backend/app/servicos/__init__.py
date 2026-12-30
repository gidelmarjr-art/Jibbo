"""Regras da loja. Não conhecem HTTP: recebem a sessão do banco e levantam `Recusa` quando não dá."""


class Recusa(Exception):
    """Um pedido que a loja não pode atender. A mensagem vai para a tela; o motivo diz ao site o que atualizar."""

    def __init__(self, codigo: int, mensagem: str, motivo: str = ""):
        super().__init__(mensagem)
        self.codigo, self.mensagem, self.motivo = codigo, mensagem, motivo


def reais(centavos: int) -> str:
    """1234567 vira R$ 12.345,67, com espaço que não quebra a linha."""
    return "R$\u00a0" + f"{centavos / 100:,.2f}".translate(str.maketrans(",.", ".,"))
