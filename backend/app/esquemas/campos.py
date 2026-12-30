"""O que cada campo precisa ter. São as mesmas regras de `frontend/src/lib/formulario.ts`: lá elas ajudam, aqui elas valem."""
import re
from collections.abc import Callable

DDDS = set("11 12 13 14 15 16 17 18 19 21 22 24 27 28 31 32 33 34 35 37 38 41 42 43 44 45 46 47 48 49 51 53 54 55 61 62 63 64 65 66 67 68 69 71 73 74 75 77 79 81 82 83 84 85 86 87 88 89 91 92 93 94 95 96 97 98 99".split())
# o primeiro número do CEP diz de que estados ele pode ser
UFS_DO_CEP = ["SP", "SP", "RJ ES", "MG", "BA SE", "PE AL PB RN", "CE PI MA PA AP AM RR AC", "DF GO TO MT MS RO", "PR SC", "RS"]


def so_numeros(nome: str, minimo: int, maximo: int) -> Callable[[str], str]:
    def conferir(v: str) -> str:
        d = re.sub(r"\D", "", v, flags=re.ASCII)
        if not d.isascii() or not minimo <= len(d) <= maximo:
            raise ValueError(f"{nome} incompleto")
        return d
    return conferir


def telefone(v: str) -> str:
    d = so_numeros("telefone", 10, 11)(v)
    if d[:2] not in DDDS or (len(d) == 11 and d[2] != "9"):
        raise ValueError("telefone não existe")
    return d


def cpf(v: str) -> str:
    d = so_numeros("cpf", 11, 11)(v)
    certo = len(set(d)) > 1 and all(int(d[n]) == sum(int(d[i]) * (n + 1 - i) for i in range(n)) * 10 % 11 % 10 for n in (9, 10))
    if not certo:
        raise ValueError("cpf não existe")
    return d


def email(v: str) -> str:
    if not re.fullmatch(r"[^\s@<>,;:\"()\[\]\\]+@[^\s@<>,;:\"()\[\]\\]+\.[^\s@<>,;:\"()\[\]\\.]{2,}", v):
        raise ValueError("e-mail incompleto")
    return v


def nome_completo(v: str) -> str:
    if not re.search(r"\S{2,}\s+\S+", v):
        raise ValueError("falta o sobrenome")
    return v
