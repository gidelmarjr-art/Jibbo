"""Ponto de entrada da API."""
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import config
from app.rotas import loja, pagamentos, painel, pedidos, saude, tarefas
from app.servicos import Recusa
from app.tarefas import em_segundo_plano

local = config.ambiente == "local"
MAIOR_CORPO = 64 * 1024


@asynccontextmanager
async def vida(_: FastAPI):
    with em_segundo_plano():
        yield


app = FastAPI(title="Jibbo", lifespan=vida, docs_url="/docs" if local else None, redoc_url=None, openapi_url="/openapi.json" if local else None)


@app.middleware("http")
async def cuidar(pedido: Request, seguir) -> Response:
    tamanho = pedido.headers.get("content-length", "0")
    # sem o tamanho declarado não dá para barrar antes de ler, então nem começa
    if "chunked" in pedido.headers.get("transfer-encoding", "") or not tamanho.isdecimal() or int(tamanho) > MAIOR_CORPO:
        return JSONResponse({"detail": "Pedido grande demais.", "motivo": "dados"}, status_code=413)
    resposta = await seguir(pedido)
    # nenhum servidor no caminho pode guardar o pedido de alguém
    resposta.headers["cache-control"] = "private, no-store"
    resposta.headers["x-content-type-options"] = "nosniff"
    return resposta


# o painel usa cookie, então a origem precisa ser exata: `*` não funciona. Fica por fora de tudo, para a recusa também sair com CORS
app.add_middleware(CORSMiddleware, allow_origins=config.lista_origens, allow_credentials=True, allow_methods=["GET", "POST", "PATCH"], allow_headers=["content-type", "authorization"])


@app.exception_handler(Recusa)
def recusar(_: Request, r: Recusa) -> JSONResponse:
    return JSONResponse({"detail": r.mensagem, "motivo": r.motivo}, status_code=r.codigo)


@app.exception_handler(RequestValidationError)
def conferir(_: Request, e: RequestValidationError) -> JSONResponse:
    """Só o nome dos campos: a resposta padrão devolve também o que foi escrito, e aí iria o CPF."""
    campos = sorted({".".join(str(p) for p in erro["loc"][1:]) for erro in e.errors()})
    return JSONResponse({"detail": "Algum dado não passou na conferência. Volte e confira.", "motivo": "dados", "campos": campos}, status_code=422)


for parte in (saude.rotas, loja.rotas, pedidos.rotas, pagamentos.rotas, painel.porta, painel.rotas, tarefas.rotas):
    app.include_router(parte)
