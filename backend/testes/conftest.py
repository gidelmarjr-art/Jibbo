"""Os testes usam um PostgreSQL de verdade, o do docker-compose.yml, em um banco separado: `jibbo_teste`."""
import os

BANCO = os.environ.get("TESTE_DATABASE_URL", "postgresql://jibbo:jibbo@127.0.0.1:5450/jibbo_teste")
# antes de importar a aplicação, que lê a configuração uma vez só; o que estiver no `.env` não vale aqui
os.environ.pop("VERCEL", None)
os.environ.update(DATABASE_URL=BANCO, AMBIENTE="local", ORIGENS="http://localhost:5190", SITE_URL="http://localhost:5190", PAINEL_SENHA="senha-do-teste", SEGREDO="segredo-do-teste", CRON_SECRET="varredura-do-teste", SMTP_URL="", VARREDURA_SEGUNDOS="0", PROXIES="0")

import uuid  # noqa: E402
from datetime import UTC, datetime, timedelta  # noqa: E402

import psycopg  # noqa: E402
import pytest  # noqa: E402
from alembic import command  # noqa: E402
from alembic.config import Config as Alembic  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import text, update  # noqa: E402

from app.banco import Base, Sessao, motor  # noqa: E402
from app.main import app  # noqa: E402
from app.modelos import Cobranca, Cupom, Movimento, Pedido, Sabor  # noqa: E402


@pytest.fixture(scope="session", autouse=True)
def _tabelas():
    base, nome = BANCO.rsplit("/", 1)
    assert nome.endswith("_teste"), "os testes apagam tudo: use um banco com nome terminado em _teste"
    try:
        with psycopg.connect(f"{base}/postgres", autocommit=True, connect_timeout=5) as c:
            if not c.execute("SELECT 1 FROM pg_database WHERE datname = %s", [nome]).fetchone():
                c.execute(psycopg.sql.SQL("CREATE DATABASE {}").format(psycopg.sql.Identifier(nome)))
    except psycopg.OperationalError:
        pytest.exit("Sem banco para testar. Suba com: docker compose up -d --wait", 1)
    # pelas migrações, e não por create_all: assim elas também são testadas
    command.upgrade(Alembic("alembic.ini"), "head")
    yield
    motor.dispose()


@pytest.fixture(autouse=True)
def _limpo(_tabelas):
    with motor.begin() as c:
        c.execute(text(f"TRUNCATE {', '.join(Base.metadata.tables)} RESTART IDENTITY CASCADE"))
    with Sessao() as banco:
        banco.add_all([
            Sabor(id="mirtilo", nome="Mirtilo Aveia", preco_centavos=1190, estoque=200, posicao=1),
            Sabor(id="cacau", nome="Morango Cacau", preco_centavos=1290, estoque=20, posicao=2),
            Sabor(id="cookie", nome="Massa de Cookie", preco_centavos=1290, estoque=0, posicao=3),
            Sabor(id="fora", nome="Fora de Linha", preco_centavos=1290, estoque=50, ativo=False, posicao=4),
            Cupom(codigo="JIBBO10", texto="10% nas barras", porcento=10),
            Cupom(codigo="ENTREGA0", texto="Entrega grátis", frete_gratis=True),
        ])
        banco.flush()
        banco.add_all(Movimento(sabor_id=i, quantidade=n, motivo="inicial") for i, n in (("mirtilo", 200), ("cacau", 20), ("fora", 50)))
        banco.commit()


@pytest.fixture
def loja() -> TestClient:
    """Um cliente qualquer."""
    return TestClient(app)


@pytest.fixture
def painel() -> TestClient:
    """Quem entrou com a senha da loja."""
    c = TestClient(app)
    assert c.post("/painel/entrar", json={"senha": "senha-do-teste"}).status_code == 204
    return c


@pytest.fixture
def novo(loja):
    """Um pedido pronto para enviar: uma caixa de 4 de mirtilo (R$ 47,60), à noite, na capital (R$ 16,90)."""
    dia = loja.post("/entrega", json={"cep": "01001000"}).json()["dias"][-1]["iso"]

    def montar(*caixas, total=None, **trocas):
        caixas = caixas or (["mirtilo"] * 4,)
        preco = {"mirtilo": 1190}
        base = {
            "chave": str(uuid.uuid4()),
            "cliente": {"nome": "Iara Lima", "email": "iara@exemplo.com", "telefone": "(11) 90000-0000", "cpf": "111.444.777-35"},
            "endereco": {"cep": "01001-000", "rua": "Praça da Sé", "numero": "100", "complemento": "Apto 52", "bairro": "Sé", "cidade": "São Paulo", "uf": "SP", "referencia": "Portão azul"},
            "recado": "", "caixas": [{"espacos": c, "quantidade": 1} for c in caixas], "cupom": None,
            "entrega": {"metodo": "noite", "dia": dia}, "pagamento": {"tipo": "pix"},
            "total_visto_centavos": sum(preco.get(b, 1290) for c in caixas for b in c) + 1690 if total is None else total,
        }
        return base | trocas
    return montar


@pytest.fixture
def comprar(loja, novo):
    def fazer(*caixas, **trocas) -> dict:
        r = loja.post("/pedidos", json=novo(*caixas, **trocas))
        assert r.status_code == 201, r.text
        return r.json()
    return fazer


@pytest.fixture
def dono():
    return lambda p: {"authorization": f"Bearer {p['chave']}"}


@pytest.fixture
def estoque():
    def ler(id: str) -> int:
        with Sessao() as banco:
            certo = banco.scalar(text("SELECT coalesce(sum(quantidade), 0) FROM movimentos WHERE sabor_id = :i"), {"i": id})
            agora = banco.get(Sabor, id).estoque
            assert agora == certo, "a soma dos movimentos tem de dar o estoque"
            return agora
    return ler


@pytest.fixture
def passar_o_tempo():
    """Faz de conta que o pedido foi feito há `minutos`."""
    def andar(numero: str, minutos: int) -> None:
        d = timedelta(minutes=minutos)
        with Sessao() as banco:
            banco.execute(update(Pedido).where(Pedido.id == numero).values(criado_em=Pedido.criado_em - d, atualizado_em=Pedido.atualizado_em - d, reserva_ate=Pedido.reserva_ate - d))
            banco.execute(update(Cobranca).where(Cobranca.pedido_id == numero).values(vence_em=Cobranca.vence_em - d))
            banco.commit()
    return andar


def em_sp(ano, mes, dia, hora, minuto=0) -> datetime:
    return datetime(ano, mes, dia, hora + 3, minuto, tzinfo=UTC) if hora < 21 else datetime(ano, mes, dia, hora, minuto, tzinfo=UTC) + timedelta(hours=3)
