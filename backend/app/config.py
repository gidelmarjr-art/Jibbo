"""Configurações lidas do ambiente ou do arquivo `backend/.env`."""
import os
from pathlib import Path
from typing import Literal, Self

from pydantic import AliasChoices, Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy import URL, make_url

# valores de exemplo: servem só na máquina de quem desenvolve
DE_TESTE = {"trocar-em-producao", "jibbo-painel-local"}
NA_VERCEL = bool(os.getenv("VERCEL"))


class Config(BaseSettings):
    # hide_input_in_errors: um erro de configuração não pode levar senha para o registro
    # str_strip_whitespace: colar um valor no painel da hospedagem costuma trazer uma quebra de linha no fim
    model_config = SettingsConfigDict(env_file=Path(__file__).parents[1] / ".env", extra="ignore", populate_by_name=True, hide_input_in_errors=True, str_strip_whitespace=True)

    # na Vercel é sempre produção: esquecer a variável não abre o painel com a senha de teste
    ambiente: Literal["local", "producao"] = "producao" if NA_VERCEL else "local"
    # POSTGRES_URL é o nome que o Supabase cria na Vercel
    database_url: str = Field("postgresql://jibbo:jibbo@127.0.0.1:5450/jibbo", validation_alias=AliasChoices("DATABASE_URL", "POSTGRES_URL"))
    # quem pode chamar a API direto do navegador. O site não precisa: ele passa por /api
    origens: str = "" if NA_VERCEL else "http://localhost:5190,http://localhost:5191"
    # endereço do site, para os links dos e-mails
    site_url: str = "http://localhost:5190"

    painel_senha: str = "jibbo-painel-local"
    # assina o crachá do painel, o link do pedido e os avisos do meio de pagamento
    segredo: str = "trocar-em-producao"
    painel_horas: int = 12
    # senha da varredura agendada (rotas/tarefas.py)
    cron_secret: str = ""

    # smtp://usuario:senha@servidor:587 ou smtps://…:465. Em branco, o e-mail é montado e guardado, mas não sai
    smtp_url: str = ""
    email_de: str = "Jibbo <pedidos@jibbo.example>"

    # de quanto em quanto tempo a API confere Pix vencido e e-mail parado. 0 desliga (na Vercel quem chama é o agendador)
    varredura_segundos: int = 0 if NA_VERCEL else 20
    pix_minutos: int = 30
    # por quanto tempo as barras ficam separadas esperando o pagamento
    reserva_minutos: int = 120

    # quantos servidores nossos ficam na frente da API (0 = o cliente fala direto com ela)
    proxies: int = 1 if NA_VERCEL else 0

    @model_validator(mode="after")
    def _producao_sem_valor_de_teste(self) -> Self:
        if self.ambiente == "producao":
            if {self.painel_senha, self.segredo} & DE_TESTE or len(self.painel_senha) < 12 or len(self.segredo) < 32:
                raise ValueError("Em produção, defina PAINEL_SENHA (12 caracteres ou mais) e SEGREDO (32 ou mais).")
            if not self.site_url.startswith("https://"):
                raise ValueError("Em produção, defina SITE_URL com o endereço https do site.")
            if NA_VERCEL and len(self.cron_secret) < 16:
                raise ValueError("Na Vercel, defina CRON_SECRET (16 caracteres ou mais): é a senha do agendador, que vence Pix e manda e-mail.")
            if "@" in (self.banco.host or ""):  # o fim da senha viraria nome de servidor e apareceria no registro
                raise ValueError("A senha do banco, em DATABASE_URL, tem um @. Use uma só com letras e números, ou escreva %40 no lugar dele.")
            if self.banco.host in ("localhost", "127.0.0.1"):
                raise ValueError("Em produção, ligue um banco: DATABASE_URL ou POSTGRES_URL.")
        return self

    @property
    def lista_origens(self) -> list[str]:
        return [o.strip().rstrip("/") for o in self.origens.split(",") if o.strip()]

    @property
    def banco(self) -> URL:
        """As hospedagens entregam `postgres://` e às vezes parâmetros próprios, que o driver recusa."""
        url = make_url(self.database_url)
        return url.set(drivername="postgresql+psycopg", query={k: v for k, v in url.query.items() if k == "sslmode"})


config = Config()
