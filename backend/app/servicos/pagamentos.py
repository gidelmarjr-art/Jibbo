"""O dinheiro de cada pedido: cobrar, confirmar e devolver. Quem fala com o banco é `meio_pagamento`."""
import uuid
from datetime import UTC, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import config
from app.modelos import Cobranca, Pedido
from app.servicos import Recusa, meio_pagamento

PARCELA_MINIMA = 4000


def conferir_parcelas(total: int, parcelas: int) -> None:
    if parcelas > 1 and total / parcelas < PARCELA_MINIMA:
        raise Recusa(409, "Esse número de parcelas não vale para este total.", "preco")


def _nova(pedido: Pedido, tipo: str) -> Cobranca:
    agora = datetime.now(UTC)
    c = Cobranca(id=str(uuid.uuid4()), tipo=tipo, valor_centavos=pedido.total_centavos, situacao="pendente", criada_em=agora, atualizada_em=agora)
    pedido.cobrancas.append(c)
    return c


def _virar(c: Cobranca, situacao: str) -> None:
    c.situacao, c.atualizada_em = situacao, datetime.now(UTC)


def gerar_pix(pedido: Pedido) -> None:
    """Um código novo. Ele nunca vale mais do que a reserva das barras."""
    for velha in pedido.cobrancas:
        if velha.situacao == "pendente":
            _virar(velha, "vencida")
    c = _nova(pedido, "pix")
    c.codigo = meio_pagamento.criar_pix(c.id, c.valor_centavos, pedido.id)
    c.vence_em = min(c.criada_em + timedelta(minutes=config.pix_minutos), pedido.reserva_ate)


def pix_atual(pedido: Pedido) -> Cobranca | None:
    return next((c for c in reversed(pedido.cobrancas) if c.tipo == "pix"), None) if pedido.situacao == "aguardando_pagamento" else None


def nova_de_cartao(pedido: Pedido) -> Cobranca:
    return _nova(pedido, "cartao")


def devolver_tudo(pedido: Pedido) -> bool:
    """Estorna o que foi pago e encerra o que estava aberto. Verdadeiro se havia dinheiro para voltar."""
    voltou = False
    for c in pedido.cobrancas:
        if c.situacao == "aprovada":
            meio_pagamento.devolver(c.id, c.valor_centavos)
            _virar(c, "devolvida")
            voltou = True
        elif c.situacao == "pendente":
            _virar(c, "vencida")
    return voltou


def resultado(banco: Session, cobranca_id: str, aprovada: bool) -> Pedido | None:
    """O que o banco respondeu, na hora (cartão) ou depois, por aviso (Pix). Chegar duas vezes não muda nada."""
    from app.servicos import pedidos  # os dois se chamam: aqui dentro para não dar volta na importação

    id = banco.scalar(select(Cobranca.pedido_id).where(Cobranca.id == cobranca_id))
    if not id:
        return None
    pedido = pedidos.achar(banco, id, travar=True)
    c = next(x for x in pedido.cobrancas if x.id == cobranca_id)
    if c.situacao not in ("pendente", "vencida"):
        return pedido
    if not aprovada:
        _virar(c, "recusada")
        if c.tipo == "cartao" and pedido.situacao == "aguardando_pagamento":
            pedidos.cancelar(banco, pedido, "cartao_recusado")
        return pedido
    _virar(c, "aprovada")
    if pedido.situacao == "aguardando_pagamento":
        pedido.pagamento_situacao, pedido.pago_em = "pago", c.atualizada_em
        pedidos.anotar(pedido, "confirmado")
    else:
        # caiu tarde demais (as barras já voltaram para a prateleira) ou foi pago duas vezes: o dinheiro volta
        meio_pagamento.devolver(c.id, c.valor_centavos)
        _virar(c, "devolvida")
    return pedido
