# Jibbo: backend

A API da loja, em FastAPI, com PostgreSQL. Guarda sabores, estoque, cupons e pedidos, faz as contas, cobra, manda os e-mails e serve o painel. O contrato está em [docs/api.md](../docs/api.md).

## Como rodar

Com Python 3.13 e o Docker aberto, de dentro de `backend/`. Na primeira vez:

```powershell
py -m venv .venv
.venv\Scripts\python -m pip install uv
.venv\Scripts\python -m uv sync
docker compose up -d --wait
.venv\Scripts\python -m app.publicar
```

O `app.publicar` cria as tabelas e põe os sabores e os cupons iniciais. Rodar de novo não apaga nada. Depois, sempre que for usar:

```powershell
docker compose up -d --wait
.venv\Scripts\python -m uvicorn app.main:app --reload --port 8010
```

A API abre em http://localhost:8010/saude, e a lista de rotas em http://localhost:8010/docs.

| O quê | Porta |
| --- | --- |
| API | 8010 |
| PostgreSQL | 5450 (usuário, senha e banco: `jibbo`) |

São portas diferentes das do CozyPet, para os dois rodarem juntos. Tudo tem valor padrão. Para mudar algum, copie `.env.example` para `.env`.

## Testes

```powershell
.venv\Scripts\python -m pytest
```

Eles usam o PostgreSQL do Docker, em um banco separado (`jibbo_teste`), que é criado e limpo por eles.

## O que o servidor garante

- **O preço é o do banco.** O pedido traz o total que a pessoa viu. Se não bate com a conta refeita aqui, ele não entra.
- **Não vende o que não tem.** As barras saem do estoque junto com o pedido. Se dois clientes querem a última, um leva e o outro é avisado.
- **Um clique, um pedido.** Cada tentativa leva uma chave. Repetir a mesma chave devolve o mesmo pedido.
- **O pagamento só vale com assinatura.** O aviso do banco é conferido antes de confirmar qualquer coisa.
- **Pix que vence devolve as barras.** O código vale 30 minutos e a reserva, 2 horas. Dinheiro que cai depois disso volta para o cliente.
- **E-mail não some.** Ele é gravado junto com a mudança do pedido e tentado de novo se o servidor falhar.
- **Cada um vê só o seu.** Um pedido abre com a chave dele ou com o número mais o e-mail. Há limite de tentativas na senha do painel, na busca de pedido e nos cupons.
- **Dado pessoal tem prazo.** Nome, contato, CPF e endereço são apagados 90 dias depois de um cancelamento e 5 anos depois de uma entrega.

Quem cuida dos vencimentos, dos e-mails e da limpeza é uma varredura a cada 20 segundos, dentro da própria API. Em hospedagem que dorme, como a Vercel, um agendador chama `/tarefas/varrer`. No plano grátis da Vercel ele só roda uma vez por dia: um Pix vencido ainda é tratado quando alguém abre o pedido, mas o ideal é chamar a cada minuto.

## Mudar uma tabela

Mexeu em `app/modelos`? Gere a migração, leia o arquivo criado e aplique:

```powershell
.venv\Scripts\python -m alembic revision --autogenerate -m "o que mudou"
.venv\Scripts\python -m alembic upgrade head
```

## Trocar o banco de teste por um de verdade

O arquivo é `app/servicos/meio_pagamento.py`. Ele imita um meio de pagamento com as mesmas quatro funções que um de verdade precisa: criar o Pix, cobrar o cartão, devolver e conferir a assinatura do aviso. O resto da loja não muda. Enquanto `TESTE` for verdadeiro, o site mostra que é demonstração e deixa simular o Pix.

## Onde fica cada coisa

```
app/main.py         cria a API e liga as rotas
app/config.py       configurações do ambiente
app/banco.py        conexão com o PostgreSQL
app/tarefas.py      a varredura: Pix vencido, e-mails e limpeza
app/publicar.py     prepara o banco para a versão que vai ao ar
app/semear.py       põe os sabores e os cupons iniciais
app/dados/          sabores, preços e estoque iniciais
app/rotas/          endereços HTTP
app/servicos/       regras da loja, uma por arquivo
app/modelos/        tabelas do banco
app/esquemas/       formatos de entrada e saída
migracoes/          histórico das tabelas (Alembic)
testes/             testes automáticos
```
