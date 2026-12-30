from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Cookie, Depends, Request, Response
from sqlalchemy import select

from app.banco import Banco
from app.config import config
from app.esquemas.painel import Busca, CupomPainel, EmailInteiro, LigarCupom, ListaSaida, Mudanca, MudancaEstoque, MudancaSabor, NovoCupom, PedidoPainel, ResumoSaida, SaborPainel, Senha
from app.modelos import Cupom, Email, Pedido
from app.servicos import Recusa, acesso, painel, pedidos
from app.servicos.limite import Limite
from app.tarefas import depois_da_resposta

SENHAS = Limite("senhas", 8, 900, "Muitas tentativas. Espere 15 minutos e tente de novo.")
COOKIE = {"key": "jibbo_painel", "httponly": True, "samesite": "strict", "secure": config.ambiente == "producao", "path": "/"}


def _da_loja(jibbo_painel: Annotated[str | None, Cookie()] = None) -> None:
    if not acesso.cracha_vale(jibbo_painel):
        raise Recusa(401, "Entre no painel para continuar.")


porta = APIRouter(prefix="/painel", tags=["painel"])
rotas = APIRouter(prefix="/painel", tags=["painel"], dependencies=[Depends(_da_loja)])


@porta.post("/entrar", status_code=204)
def entrar(corpo: Senha, banco: Banco, http: Request, resposta: Response) -> None:
    SENHAS.conferir(http, banco)
    if not acesso.senha_certa(corpo.senha):
        SENHAS.contar(http, banco)
        raise Recusa(401, "Senha errada.")
    resposta.set_cookie(value=acesso.novo_cracha(), max_age=config.painel_horas * 3600, **COOKIE)


@porta.post("/sair", status_code=204)
def sair(resposta: Response) -> None:
    resposta.delete_cookie(**COOKIE)


@rotas.get("/resumo", response_model=ResumoSaida)
def resumo(banco: Banco):
    return painel.resumo(banco)


def _linha(p: Pedido) -> dict:
    campos = ("id", "nome", "situacao", "criado_em", "entrega_nome", "entrega_chega", "entrega_dia", "cidade", "uf", "total_centavos", "pagamento_tipo", "pagamento_situacao")
    return {c: getattr(p, c) for c in campos} | {"barras": sum(len(c.espacos) * c.quantidade for c in p.caixas)}


@rotas.post("/pedidos", response_model=ListaSaida)
def listar(b: Busca, banco: Banco):
    lista, quantos = painel.listar(banco, b.filtro, b.busca, b.pagina)
    return {"pedidos": [_linha(p) for p in lista], "quantos": quantos, "por_pagina": painel.POR_PAGINA}


def _inteiro(p: Pedido) -> dict:
    return pedidos.para_o_cliente(p) | {"telefone": p.telefone, "cpf": p.cpf, "proximas": pedidos.proximas(p), "emails": p.emails}


@rotas.get("/pedidos/{numero}", response_model=PedidoPainel)
def ver(numero: str, banco: Banco):
    return _inteiro(pedidos.achar(banco, numero))


@rotas.post("/pedidos/{numero}/situacao", response_model=PedidoPainel)
def mudar(numero: str, mudanca: Mudanca, banco: Banco, depois: BackgroundTasks):
    pedido = pedidos.mudar(banco, numero, mudanca.para, mudanca.rastreio)
    depois_da_resposta(depois)
    return _inteiro(pedido)


@rotas.get("/emails/{id}", response_model=EmailInteiro)
def email(id: int, banco: Banco):
    if not (e := banco.get(Email, id)):
        raise Recusa(404, "Esse e-mail não existe.")
    return e


@rotas.get("/sabores", response_model=list[SaborPainel])
def sabores(banco: Banco):
    return painel.sabores(banco)


@rotas.patch("/sabores/{id}", response_model=list[SaborPainel])
def mudar_sabor(id: str, m: MudancaSabor, banco: Banco):
    painel.mudar_sabor(banco, id, m.preco_centavos, m.ativo)
    return painel.sabores(banco)


@rotas.post("/sabores/{id}/estoque", response_model=list[SaborPainel])
def mexer_no_estoque(id: str, m: MudancaEstoque, banco: Banco):
    painel.mexer_no_estoque(banco, id, m.quantidade)
    return painel.sabores(banco)


@rotas.get("/cupons", response_model=list[CupomPainel])
def cupons(banco: Banco):
    return banco.scalars(select(Cupom).order_by(Cupom.ativo.desc(), Cupom.codigo)).all()


@rotas.post("/cupons", response_model=CupomPainel, status_code=201)
def criar_cupom(novo: NovoCupom, banco: Banco):
    return painel.criar_cupom(banco, novo.model_dump())


@rotas.patch("/cupons/{codigo}", response_model=CupomPainel)
def ligar_cupom(codigo: str, m: LigarCupom, banco: Banco):
    return painel.ligar_cupom(banco, codigo, m.ativo)
