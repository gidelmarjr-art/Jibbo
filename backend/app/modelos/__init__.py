"""Tabelas do banco. Mudou alguma coisa aqui? Gere a migração (backend/README.md)."""
from app.modelos.cupom import Cupom
from app.modelos.pedido import Barra, Caixa, Cobranca, Email, Historico, Pedido
from app.modelos.sabor import Movimento, Sabor
from app.modelos.tentativa import Tentativa

__all__ = ["Barra", "Caixa", "Cobranca", "Cupom", "Email", "Historico", "Movimento", "Pedido", "Sabor", "Tentativa"]
