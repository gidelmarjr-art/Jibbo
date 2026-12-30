"""O que a política de privacidade promete: dado pessoal não fica aqui para sempre."""
from datetime import UTC, datetime, timedelta

from sqlalchemy import delete, or_, update
from sqlalchemy.orm import Session

from app.modelos import Email, Pedido, Tentativa

DIAS_CANCELADO = 90
# prazo da nota fiscal
DIAS_VENDA = 5 * 365 + 1
APAGADO = "Cliente removido"


def limpar(banco: Session) -> int:
    """Apaga quem comprou dos pedidos antigos. O que foi vendido, quanto e quando continua, para as contas da loja."""
    agora = datetime.now(UTC)
    velho = or_(
        (Pedido.situacao == "cancelado") & (Pedido.atualizado_em < agora - timedelta(days=DIAS_CANCELADO)),
        (Pedido.situacao == "entregue") & (Pedido.atualizado_em < agora - timedelta(days=DIAS_VENDA)),
    )
    vazios = dict.fromkeys(("email", "telefone", "cpf", "rua", "numero", "complemento", "bairro", "referencia", "recado"), "")
    # `returning` conta as linhas sem depender do driver
    foram = len(banco.scalars(update(Pedido).where(velho, Pedido.nome != APAGADO).values(nome=APAGADO, **vazios).returning(Pedido.id)).all())
    banco.execute(delete(Email).where(Email.criado_em < agora - timedelta(days=DIAS_CANCELADO), Email.situacao != "na_fila"))
    banco.execute(delete(Tentativa).where(Tentativa.ate < agora))
    banco.commit()
    return foram
