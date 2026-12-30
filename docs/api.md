# A API da loja

O contrato entre o site e o servidor. No site, as chamadas ficam em [`frontend/src/lib/servidor.ts`](../frontend/src/lib/servidor.ts) e [`frontend/src/painel/dados.ts`](../frontend/src/painel/dados.ts). Com a API ligada, a lista completa de campos está em http://localhost:8010/docs.

O navegador nunca chama a API direto: ele fala com `/api/...` no próprio site, e quem repassa é o Vite na sua máquina ([`vite.config.ts`](../frontend/vite.config.ts)) ou a regra de [`vercel.ts`](../frontend/vercel.ts), quando publicado. Assim o cookie do painel é do site.

## Rotas da loja

| Rota | O que faz |
| --- | --- |
| `GET /sabores` | Preço e disponibilidade de cada sabor. `restam` só aparece com 48 barras ou menos |
| `POST /entrega` | Recebe o CEP e devolve os dias, os horários e os preços de agora |
| `POST /cupons` | Confere um código |
| `POST /pedidos` | Fecha a compra: `201` com o pedido |
| `POST /pedidos/consulta` | Acha um pedido pelo número e pelo e-mail |
| `GET /pedidos/{numero}` | O pedido agora |
| `POST /pedidos/{numero}/pix` | Gera outro código, enquanto a reserva das barras vale |
| `POST /pedidos/{numero}/cancelar` | Cancela, até a separação começar |
| `POST /pedidos/{numero}/pix/simular` | Faz o papel do banco. Só existe com o meio de pagamento de teste |

As quatro últimas pedem a chave do pedido: `Authorization: Bearer <chave>`. Ela vem na resposta da compra e no link do e-mail, depois do `#`, que o navegador não manda para servidor nenhum.

## Rotas do painel

| Rota | O que faz |
| --- | --- |
| `POST /painel/entrar` e `/sair` | A senha vira um cookie que o JavaScript não lê |
| `GET /painel/resumo` | Vendas do dia, quantos pedidos em cada situação, barras a separar e o que está acabando |
| `POST /painel/pedidos` | A lista, com filtro, busca e página. É `POST` para nome e e-mail de cliente não ficarem no registro do servidor |
| `GET /painel/pedidos/{numero}` | O pedido com telefone, CPF, próximos passos e e-mails |
| `POST /painel/pedidos/{numero}/situacao` | Leva ao próximo passo ou cancela. Aceita o código de rastreio |
| `GET /painel/emails/{id}` | O e-mail como o cliente recebe |
| `GET /painel/sabores` | Preço, estoque e o que vendeu em 30 dias |
| `PATCH /painel/sabores/{id}` | Muda o preço ou tira da loja |
| `POST /painel/sabores/{id}/estoque` | Soma ou tira barras |
| `GET` e `POST /painel/cupons` | Lista e cria |
| `PATCH /painel/cupons/{codigo}` | Liga e desliga |

## Outras

| Rota | Quem chama |
| --- | --- |
| `POST /pagamentos/aviso` | O meio de pagamento, quando o Pix cai. Só vale com a assinatura em `X-Jibbo-Assinatura` |
| `GET /tarefas/varrer` | O agendador da hospedagem. Pede o `CRON_SECRET` |
| `GET /saude` | A hospedagem |

## Formatos

Dinheiro é sempre inteiro, em centavos. Datas em ISO 8601 com fuso.

### Fechar a compra

```json
{
  "chave": "0b7f3c1e-6a55-4c7e-9d53-2f3f3f1f9a10",
  "cliente": { "nome": "Iara Lima", "email": "iara@exemplo.com", "telefone": "(11) 90000-0000", "cpf": "111.444.777-35" },
  "endereco": { "cep": "01001-000", "rua": "Praça da Sé", "numero": "100", "complemento": "Apto 52", "bairro": "Sé", "cidade": "São Paulo", "uf": "SP", "referencia": "" },
  "recado": "",
  "caixas": [{ "espacos": ["mirtilo-aveia", "mirtilo-aveia", "morango-cacau", "menta-cacau"], "quantidade": 1 }],
  "cupom": null,
  "entrega": { "metodo": "van", "dia": "2026-12-31" },
  "pagamento": { "tipo": "pix" },
  "total_visto_centavos": 5950
}
```

- `chave`: um UUID por tentativa. Repetir a mesma chave devolve o mesmo pedido.
- `numero` em branco quer dizer que o endereço não tem número.
- `espacos`: 4, 6, 8, 12 ou 16 barras.
- `pagamento` também pode ser `{ "tipo": "cartao", "token": "...", "parcelas": 1 }` ou `{ "tipo": "entrega", "modo": "dinheiro", "troco_centavos": 10000 }`. O número do cartão nunca vem para cá: o token é o que o meio de pagamento devolve ao navegador.

### Situações do pedido

`aguardando_pagamento` → `confirmado` → `em_separacao` → `a_caminho` → `entregue`. Em `cancelado`, o `motivo` é `pix_vencido`, `cliente`, `loja` ou `cartao_recusado`.

### Recusas

Toda recusa tem a frase pronta para a tela e, quando o site precisa agir, um motivo:

```json
{ "detail": "O preço mudou enquanto você comprava.", "motivo": "preco" }
```

| Código | Motivo | O que o site faz |
| --- | --- | --- |
| 409 | `preco` | Busca os preços de agora e pede para conferir |
| 409 | `estoque` | Volta ao carrinho e mostra o que acabou |
| 409 | `entrega` | Refaz a entrega |
| 409 | `cupom` | Tira o cupom |
| 402 | `cartao` | Oferece outro cartão ou o Pix |
| 422 | `dados` | Pede para conferir os campos. O que foi escrito não volta na resposta |
| 401 | | A chave ou o cookie não vale |
| 429 | | Tentativas demais |
