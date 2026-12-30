# Jibbo: backend

API em FastAPI, com PostgreSQL. Guarda sabores, estoque, cupons e pedidos, faz as contas, cobra, manda os e-mails e serve o painel. Por enquanto o pagamento é **simulado**: um banco de mentira, dentro da própria API, aprova ou recusa.

O contrato com o site está em [docs/api.md](../docs/api.md).

## Mexer no código

Com Python 3.13 e o Docker aberto, de dentro de `backend/`:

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

A API abre em http://localhost:8010/saude, e a lista de rotas em http://localhost:8010/docs. O PostgreSQL fica na porta 5450. Tudo tem valor padrão, inclusive a senha do painel, que está em [.env.example](.env.example). Para mudar algum, copie esse arquivo para `.env`. O site roda em outro terminal, como mostra o [README do frontend](../frontend/README.md#mexer-no-código).

Para rodar os testes:

```powershell
.venv\Scripts\python -m pytest
```

Eles usam o PostgreSQL do Docker, em um banco separado (`jibbo_teste`), que é criado e limpo por eles. As dependências ficam em `pyproject.toml`; depois de mudar uma, rode `.venv\Scripts\python -m uv sync`.

Mudou uma tabela em `app/modelos`? Gere a migração, leia o arquivo criado e aplique:

```powershell
.venv\Scripts\python -m alembic revision --autogenerate -m "o que mudou"
.venv\Scripts\python -m alembic upgrade head
```

## Onde fica cada coisa

```
app/main.py       cria a API e liga as rotas
app/publicar.py   aplica as migrações e põe os sabores iniciais
app/semear.py     só os sabores e os cupons iniciais
app/config.py     configurações do ambiente
app/banco.py      conexão com o PostgreSQL
app/tarefas.py    a varredura: Pix vencido, e-mails e limpeza
app/rotas/        endereços HTTP
app/servicos/     regras da loja, uma por arquivo: pedidos, estoque, entrega, cupons, pagamentos, e-mails
app/modelos/      tabelas do banco
app/esquemas/     formatos de entrada e saída
app/dados/        sabores, preços e estoque iniciais
migracoes/        histórico das tabelas (Alembic)
testes/           testes automáticos
```

## Regras da loja

- **Van:** leva os pedidos feitos até as 14h da véspera, no horário de São Paulo. Não sai aos domingos, no Natal nem no Ano-Novo.
- **Na entrega:** só dá para pagar na porta onde a van chega.
- **Pix:** o código vale 30 minutos e pode ser gerado de novo enquanto as barras estão separadas, por 2 horas. Dinheiro que cai depois disso volta para o cliente.
- **Cancelar:** o cliente cancela até a separação começar. A loja, até a caixa sair.
- **Pagamento:** o aviso do banco só vale com assinatura, conferida antes de confirmar qualquer coisa.
- **Acesso:** um pedido abre com a chave dele ou com o número mais o e-mail. Há limite de tentativas na senha do painel, na busca de pedido e nos cupons.

## Como um e-mail sai

1. O pedido muda de situação. Na mesma transação entram a linha no histórico e o e-mail, `na_fila`.
2. A resposta volta para a tela, e o envio começa logo depois. Na Vercel, que para tudo ao responder, ele sai antes.
3. Se o envio der certo, o e-mail fica `enviado`. Se falhar, tenta mais 4 vezes, depois de 1, 5 e 30 minutos e de 3 horas; depois marca `falhou`.
4. Se a API cair no meio, nada se perde: ele continua `na_fila`, e a varredura pega de novo.

Sem `SMTP_URL`, nada é enviado: o e-mail fica `simulado` e dá para ler no pedido, dentro do painel.

## Publicar

O site e a API vão para a Vercel, em dois projetos ligados a este mesmo repositório, e o banco para o Supabase. Os planos grátis bastam para o portfólio; a Vercel pede um plano pago para loja que vende de verdade.

1. **O site.** Na Vercel, importe o repositório com **Root Directory** `frontend` e publique. Guarde o endereço que ele ganhar. Por enquanto a loja abre, mas não vende.
2. **O banco.** No Supabase, crie um projeto na região São Paulo. Em **Connect → Transaction pooler**, copie o endereço da porta 6543, ponha a senha do banco no lugar de `[YOUR-PASSWORD]` (sem os colchetes, só letras e números) e `?sslmode=require` no fim.
3. **As variáveis.** Em `backend/.env.producao`, que fica só na sua máquina, fora do Git, preencha `SITE_URL` com o endereço do passo 1 e `DATABASE_URL` com o do passo 2.
4. **A API.** Na Vercel, importe o repositório de novo, com **Root Directory** `backend`. Cole o conteúdo do `.env.producao` em **Environment Variables** e publique. A publicação cria as tabelas e põe os sabores.
5. **A ligação.** No projeto do site, crie a variável `API_URL` com o endereço principal da API, o que aparece em **Domains**, e publique de novo. Os endereços compridos, de cada publicação, pedem login.
6. **A conferência.** Olha as páginas, a API, o banco, a entrega e o painel, sem comprar nada, e diz o que arrumar. Rode na raiz do repositório:

```powershell
npm --prefix frontend run no-ar -- https://ENDERECO-DO-SITE
```

Depois disso, cada `git push` na `main` publica o site e a API sozinho.

| Variável                | Para quê                                                                                                               |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `SITE_URL`              | Endereço do site, com https, para os links dos e-mails                                                                 |
| `DATABASE_URL`          | Endereço do banco no Supabase, pela Transaction pooler. Também serve a `POSTGRES_URL` que o Marketplace da Vercel cria |
| `PAINEL_SENHA`          | Senha de `/painel`, com 12 caracteres ou mais                                                                          |
| `SEGREDO`               | Assina o painel, os links de pedido e os avisos de pagamento, com 32 caracteres ou mais                                |
| `CRON_SECRET`           | Senha que o agendador usa para chamar a varredura, com 16 caracteres ou mais                                           |
| `SMTP_URL` e `EMAIL_DE` | Opcionais: sem elas, os e-mails só aparecem no painel                                                                  |

Sem alguma das cinco primeiras, a publicação falha e o registro diz qual. Para criar uma senha nova, rode `.venv\Scripts\python -c "import secrets; print(secrets.token_urlsafe(48))"`. Trocar o `SEGREDO` derruba o acesso ao painel e os links de pedido já enviados.

O que muda em relação à sua máquina:

- **Varredura:** a cada 20 segundos dentro da própria API; a cada 15 minutos na Vercel, por um agendador que fica em `vercel.json`, na chave `schedules`, que a Vercel ainda chama de beta. Um Pix vencido também é tratado quando alguém abre o pedido ou faz outra compra.
- **Banco grátis:** o do Supabase pausa após uma semana parado. O agendador também serve para manter ele acordado.
- **Versão de teste:** o endereço que a Vercel cria para cada branch usa o mesmo banco, então ele não mexe nas tabelas.
- **Tabela nova:** ligue o RLS dela na migração (`ALTER TABLE nome ENABLE ROW LEVEL SECURITY`). O Supabase publica as tabelas em uma API própria, e é isso que a mantém fechada. Um teste avisa se faltar.

Para outra hospedagem, use o `Dockerfile` com um PostgreSQL, `AMBIENTE=producao` e `PROXIES` com o número de servidores na frente da API.

## Para vender de verdade

O sistema está pronto. O que falta depende de contas e decisões da loja:

1. **Um meio de pagamento**, como Mercado Pago, Pagar.me ou Stripe. Troque o miolo de `app/servicos/meio_pagamento.py`: criar o Pix, cobrar o cartão, devolver e conferir a assinatura do aviso. O campo do cartão, no `EtapaPagamento.tsx` do site, passa a ser o deles. Enquanto `TESTE` for verdadeiro, o site mostra que é demonstração.
2. **Um servidor de e-mail**, em `SMTP_URL`, e o endereço de quem envia, em `EMAIL_DE`.
3. **O frete da transportadora**, por contrato ou pela API dela. Hoje é uma tabela por região, em `app/servicos/entrega.py`.
4. **A nota fiscal**, que o sistema não emite.
5. **A revisão dos textos** de `/trocas` e `/privacidade` por quem entende de lei, com o CNPJ, o endereço e o e-mail de verdade.
