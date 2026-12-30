from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.modelos import Cupom
from app.servicos import Recusa, reais


def achar(banco: Session, codigo: str, travar: bool = False) -> Cupom:
    busca = select(Cupom).where(Cupom.codigo == codigo.strip().upper())
    cupom = banco.scalar(busca.with_for_update().execution_options(populate_existing=True) if travar else busca)
    vencido = cupom and cupom.vale_ate and cupom.vale_ate <= datetime.now(UTC)
    if not cupom or not cupom.ativo or vencido or (cupom.limite is not None and cupom.usos >= cupom.limite):
        raise Recusa(404, "Este cupom não existe ou já acabou.", "cupom")
    return cupom


def descontar(cupom: Cupom | None, sub: int, frete: int) -> tuple[int, int]:
    """Devolve o desconto nas barras e o frete que sobra. O meio centavo arredonda para cima, como no site."""
    if not cupom:
        return 0, frete
    if sub < cupom.minimo_centavos:
        raise Recusa(409, f"O cupom {cupom.codigo} vale a partir de {reais(cupom.minimo_centavos)} em barras.", "cupom")
    return (sub * cupom.porcento + 50) // 100, 0 if cupom.frete_gratis else frete
