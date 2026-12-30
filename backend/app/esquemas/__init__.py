"""Formatos de entrada e saída da API."""
from typing import Annotated

from pydantic import BaseModel, ConfigDict, StringConstraints


class Entrada(BaseModel):
    # campo a mais é erro de quem chamou: melhor avisar do que ignorar
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class Saida(BaseModel):
    model_config = ConfigDict(from_attributes=True)


def texto(minimo: int, maximo: int):
    """Uma linha só: quebra de linha e outros sinais invisíveis não entram em etiqueta nem em e-mail."""
    return Annotated[str, StringConstraints(strip_whitespace=True, min_length=minimo, max_length=maximo, pattern=r"^[^\x00-\x1f\x7f\u2028\u2029]*$")]
