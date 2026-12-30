# Jibbo: backend

API em FastAPI, com PostgreSQL. Guarda sabores, estoque, cupons e pedidos, faz as contas, cobra, manda os e-mails e serve o painel. Por enquanto o pagamento é **simulado**: um banco de mentira, dentro da própria API, aprova ou recusa.

O contrato com o site está em [docs/api.md](../docs/api.md).

O código é só para consulta. Veja [Uso do código](../README.md#uso-do-código).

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

Sem um servidor de e-mail, nada é enviado: o e-mail fica `simulado` e dá para ler no pedido, dentro do painel.

## Testes

São 101, das regras e das rotas. Eles usam um PostgreSQL de verdade, em um banco separado, que é criado e limpo por eles.
