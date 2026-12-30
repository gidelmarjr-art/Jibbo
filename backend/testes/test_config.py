import pytest
from pydantic import ValidationError
from sqlalchemy import text

from app.banco import Sessao
from app.config import Config

CERTO = {"ambiente": "producao", "painel_senha": "uma-senha-comprida", "segredo": "x" * 40, "site_url": "https://jibbo.example", "database_url": "postgres://a:b@banco.example:6543/x?sslmode=require&pgbouncer=true"}


def test_producao_completa():
    c = Config(**CERTO)
    assert c.banco.drivername == "postgresql+psycopg" and dict(c.banco.query) == {"sslmode": "require"}


@pytest.mark.parametrize("troca", [{"painel_senha": "curta"}, {"segredo": "trocar-em-producao"}, {"site_url": "http://jibbo.example"}, {"database_url": "postgresql://a:b@localhost/x"}])
def test_producao_nao_sobe_com_valor_de_teste(troca):
    with pytest.raises(ValidationError) as erro:
        Config(**CERTO | troca)
    assert "uma-senha-comprida" not in str(erro.value)


def test_quebra_de_linha_colada_no_fim_nao_atrapalha():
    c = Config(**CERTO | {"database_url": "postgresql://a:b@banco.example:6543/postgres\n", "site_url": " https://jibbo.example\n"})
    assert (c.banco.database, c.site_url) == ("postgres", "https://jibbo.example")


def test_senha_do_banco_com_arroba_e_avisada_sem_aparecer():
    with pytest.raises(ValidationError, match="%40") as erro:
        Config(**CERTO | {"database_url": "postgresql://a:metade@outra9876@banco.example:6543/postgres"})
    assert "outra9876" not in str(erro.value)
    assert Config(**CERTO | {"database_url": "postgresql://a:metade%40outra@banco.example:6543/postgres"}).banco.password == "metade@outra"


def test_nenhuma_tabela_fica_aberta_na_api_publica_do_supabase():
    with Sessao() as banco:
        assert banco.scalars(text("SELECT relname FROM pg_class WHERE relnamespace = 'public'::regnamespace AND relkind = 'r' AND NOT relrowsecurity")).all() == []


def test_na_vercel_o_agendador_precisa_de_senha(monkeypatch):
    monkeypatch.setattr("app.config.NA_VERCEL", True)
    with pytest.raises(ValidationError, match="CRON_SECRET"):
        Config(**CERTO, cron_secret="")
    assert Config(**CERTO, cron_secret="y" * 20).cron_secret
