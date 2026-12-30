from sqlalchemy.exc import OperationalError

from app.banco import abrir
from app.main import app


def test_api_no_ar(loja):
    r = loja.get("/saude")
    assert (r.status_code, r.json()) == (200, {"situacao": "ok"})
    assert r.headers["cache-control"] == "private, no-store"


def test_banco_fora(loja):
    class Quebrado:
        def execute(self, _):
            raise OperationalError("SELECT 1", {}, Exception("fora"))

    app.dependency_overrides[abrir] = Quebrado
    try:
        assert loja.get("/saude").status_code == 503
    finally:
        app.dependency_overrides.clear()


def test_so_o_site_pode_chamar(loja):
    r = loja.get("/saude", headers={"origin": "http://localhost:5190"})
    assert (r.headers["access-control-allow-origin"], r.headers["access-control-allow-credentials"]) == ("http://localhost:5190", "true")
    assert "access-control-allow-origin" not in loja.get("/saude", headers={"origin": "http://outro.site"}).headers


def test_sabores_dizem_preco_e_se_tem(loja):
    s = {x["id"]: x for x in loja.get("/sabores").json()}
    assert s["mirtilo"] == {"id": "mirtilo", "preco_centavos": 1190, "disponivel": True, "restam": None}
    assert s["cacau"]["restam"] == 20  # está acabando
    assert not s["cookie"]["disponivel"] and not s["fora"]["disponivel"] and s["fora"]["restam"] is None


def test_cupom(loja):
    assert loja.post("/cupons", json={"codigo": " jibbo10 "}).json() == {"codigo": "JIBBO10", "texto": "10% nas barras", "porcento": 10, "frete_gratis": False, "minimo_centavos": 0}
    r = loja.post("/cupons", json={"codigo": "NADA"})
    assert (r.status_code, r.json()["motivo"]) == (404, "cupom")


def test_ninguem_adivinha_cupom(loja):
    for _ in range(20):
        assert loja.post("/cupons", json={"codigo": "NADA"}).status_code == 404
    assert loja.post("/cupons", json={"codigo": "JIBBO10"}).status_code == 429


def test_corpo_gigante_nem_entra(loja):
    assert loja.post("/cupons", content=b"x" * 70_000).status_code == 413
