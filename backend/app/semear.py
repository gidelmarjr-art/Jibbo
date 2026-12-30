"""Põe os sabores e os cupons iniciais em um banco vazio: python -m app.semear"""
import json
from pathlib import Path

from sqlalchemy import select

from app.banco import Sessao
from app.modelos import Cupom, Movimento, Sabor

ARQUIVO = Path(__file__).parent / "dados" / "loja.json"


def semear() -> int:
    """Sabor novo no arquivo entra; o que a loja já mudou no painel fica como está."""
    dados = json.loads(ARQUIVO.read_text(encoding="utf-8"))
    with Sessao() as banco:
        tem, primeira = set(banco.scalars(select(Sabor.id))), not banco.scalar(select(Cupom.codigo).limit(1))
        novos = [(i, s) for i, s in enumerate(dados["sabores"], start=1) if s["id"] not in tem]
        banco.add_all(Sabor(**s, posicao=i) for i, s in novos)
        banco.flush()
        banco.add_all(Movimento(sabor_id=s["id"], quantidade=s["estoque"], motivo="inicial") for _, s in novos if s["estoque"])
        if primeira:
            banco.add_all(Cupom(**c) for c in dados["cupons"])
        banco.commit()
        return len(novos)


if __name__ == "__main__":
    print(f"{semear()} sabores novos")
