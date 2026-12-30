# Jibbo

Site de uma marca de barras de proteína em dezesseis sabores. A página abre com a barra azul entrando inteira, envergando e partindo ao meio. A quebra abre a tela como duas portas, e as duas metades giram até virar o "I" de JIBBO, que fica flutuando no lugar da letra. O topo acompanha a página inteira.

Por trás do site há uma loja inteira: banco de dados, estoque, cupons, frete, pagamento, e-mails, acompanhamento do pedido e um painel para quem trabalha nela. Só o banco que cobra é simulado, então nada é cobrado nem enviado.

## O que tem na página

| Parte | Endereço | O que faz |
| --- | --- | --- |
| Início | `/` | Um cartão azul com o nome JIBBO e a barra no lugar do "I". Em volta, fotos que levam a cada parte, o selo de 20 g, a próxima van e a pílula dos sabores. A abertura só toca aqui. |
| Favoritos | `/favoritos` e `/sabor/:id` | Um sabor por tela, com cor própria. Troca pelas setas, pelo teclado (← →), pelo toque ou pelas miniaturas. Tem quantidade, ingredientes e o botão de colocar na caixa. |
| Por dentro | logo abaixo | A barra fica parada por quase uma tela de rolagem. Depois as metades saem, a tela entra nela e caem cinco alfinetes com o nome de cada ingrediente. O lugar de cada um está em `PARTES`, no `PorDentro.tsx`. |
| Dezesseis sabores | depois dos favoritos | As 16 embalagens em um leque que se abre. Cada uma leva à página de sabores. |
| Quanta proteína por dia? | `/calculadora` | A pessoa informa o peso e os treinos e vê a faixa de proteína e quanto uma barra cobre. |
| Cabe em qualquer hora | `/momentos` | Três momentos do dia, cada um com um sabor. |
| Nossa história | `/nossa-historia` | A história da Lia e do Caio. |
| Da aveia ao pacote | depois da história | As cinco etapas da fornada. |
| Faça a sua caixa | depois da receita | O convite para a página da caixa, com um exemplo que muda de tamanho. Quem já tem barras vê a própria caixa. |
| Dúvidas | `/duvidas` | Perguntas comuns. |

## A página de sabores

| Parte | Endereço | O que faz |
| --- | --- | --- |
| Dezesseis, lado a lado | `/sabores` e `/sabores/:id` | As embalagens voam do leque e montam duas fileiras de colunas. A coluna aberta mostra a descrição, os valores, o preço e o botão da caixa. No celular, são faixas que abrem ao toque. |
| O rótulo | `/nutricao` e `/nutricao/:id` | A barra partida, do que ela é feita, a tabela por 60 g e por 100 g com a porcentagem do dia, os ingredientes e os alérgenos. Acompanha a barra escolhida em cima. |

Ao voltar pelo navegador, as barras refazem o leque no mesmo ponto da página.

## A página de fazer a caixa

| Parte | Endereço | O que faz |
| --- | --- | --- |
| Faça a sua caixa | `/minha-caixa` | Caixas de 4, 6, 8, 12 ou 16 barras. As 16 embalagens ficam em pé embaixo; ao toque, a barra voa e deita no espaço dela. No celular e no tablet cada sabor é um cartão, e uma miniatura da caixa fica presa embaixo da tela. Tocar em uma barra da caixa tira. Dá para encher uma a uma, com um sabor só ou com um mix sorteado. A tampa mostra a barra escolhida e fecha quando a caixa está cheia. |

A caixa fechada vai para o carrinho, e a bancada fica livre para outra. A caixa fica guardada no navegador. Uma caixa guardada de 18, de quando esse tamanho existia, passa para 16.

## A compra

| Parte | Endereço | O que faz |
| --- | --- | --- |
| Carrinho | `/carrinho` | As caixas fechadas, com quantidade, trocar as barras, tirar e desfazer. Cupom, consulta de frete pelo CEP e o resumo com o total. Vazio, mostra três caixas prontas. |
| Entrega | `/entrega` | Nome, CPF, e-mail e celular. Endereço completo, com a rua preenchida pelo CEP. Endereços guardados, dia, horário e recado. |
| Como a caixa chega | `/como-chega` | Logo abaixo da entrega: os horários da van e o que muda fora da Grande São Paulo. |
| Pagamento | `/pagamento` | Pix, cartão em até 3 vezes ou, onde a van chega, na entrega (maquininha ou dinheiro com troco). |
| Pedido | `/pedido/:numero` | O QR code e o código do Pix com o tempo que falta, o caminho da caixa com a hora de cada passo e o botão de cancelar. Atualiza sozinho quando a loja muda alguma coisa. |
| Acompanhar | `/acompanhar` | Acha um pedido pelo número e pelo e-mail, e lista os que foram feitos naquele aparelho. |
| Regras | `/trocas` e `/privacidade` | O que a loja promete e o que faz com os dados. Os prazos escritos ali são os que o sistema cumpre. |

Quem abre o pagamento sem carrinho ou sem endereço volta para o que ficou faltando. Se um sabor acaba, o preço muda ou a van fecha com a pessoa no meio da compra, a tela avisa antes de cobrar.

**Quem decide é o servidor.** O site mostra as contas, e a API refaz todas: preço, estoque, cupom, frete e prazo. Se o total não bate com o que a pessoa viu, o pedido não entra. Clicar duas vezes, ou perder a internet no meio, não faz dois pedidos.

**O que fica no navegador:** o carrinho e a chave para abrir os pedidos feitos ali. Nome, e-mail, celular e endereço somem quando a aba fecha, a não ser que a pessoa marque "Guardar os meus dados neste aparelho". O CPF e o cartão nunca são gravados.

**O que fica no banco:** o pedido, com os dados de entrega. Eles são apagados sozinhos 90 dias depois de um cancelamento e 5 anos depois de uma entrega. O número do cartão não chega à API.

**O que vai para fora:** só o CEP, para o [ViaCEP](https://viacep.com.br), que devolve a rua. Se ele não responder, a pessoa escreve o endereço à mão.

## O painel da loja

Fica em `/painel`. Na sua máquina, a senha é a `PAINEL_SENHA` do arquivo [backend/.env.example](backend/.env.example).

| Parte | Endereço | O que faz |
| --- | --- | --- |
| Pedidos | `/painel` | A venda do dia, o que separar somando todas as caixas, o que está acabando e a lista de pedidos, com busca e filtros. Pedido novo aparece sozinho. |
| Um pedido | `/painel/pedidos/:numero` | O que vai em cada caixa, o cliente, o pagamento e os e-mails enviados. Um botão leva ao próximo passo, e outro imprime a folha que vai com a caixa. |
| Sabores | `/painel/sabores` | Entrada e saída de estoque, preço e o que está à venda. |
| Cupons | `/painel/cupons` | Cria cupom de desconto ou de entrega grátis, com mínimo, limite de usos e último dia. |

### Para testar

- "Preencher com um exemplo", na entrega, põe dados inventados.
- Cartão aprovado: `4242 4242 4242 4242`. Cartão recusado: `4000 0000 0000 0002`. Só cartões de teste passam: um cartão comum é barrado na tela.
- Cupons: `JIBBO10` (10% nas barras) e `ENTREGA0` (entrega grátis).
- No Pix, "Simular o pagamento" faz o papel do banco.
- Leve o pedido de um passo ao outro no painel e veja a página do cliente acompanhar.
- Os e-mails não saem sem um servidor de e-mail, mas dá para ler cada um no pedido, dentro do painel.

### O que falta para vender de verdade

O sistema está pronto. O que falta depende de contas e decisões da loja:

1. **Uma conta em um meio de pagamento**, como Mercado Pago, Pagar.me ou Stripe. O lugar dele é [backend/app/servicos/meio_pagamento.py](backend/app/servicos/meio_pagamento.py), que hoje imita um banco, e o campo do cartão, no `EtapaPagamento.tsx`, passa a ser o deles.
2. **Um servidor de e-mail**, em `SMTP_URL`, e o endereço de quem envia, em `EMAIL_DE`.
3. **O frete da transportadora**, por contrato ou pela API dela. Hoje é uma tabela por região, em [backend/app/servicos/entrega.py](backend/app/servicos/entrega.py).
4. **A nota fiscal**, que não é emitida pelo sistema.
5. **A revisão dos textos** de `/trocas` e `/privacidade` por quem entende de lei, com o CNPJ, o endereço e o e-mail de verdade (hoje é `oi@jibbo.example`, em `PaginaTexto.tsx`).

## Como o projeto é organizado

| Pasta | O que tem |
| --- | --- |
| [`frontend/`](frontend) | O site: React, Vite e as fotos. Tudo que está descrito acima. |
| [`backend/`](backend/README.md) | A API e o banco de dados: FastAPI e PostgreSQL. |
| [`docs/api.md`](docs/api.md) | Os endereços da API e o que cada um recebe e devolve. |

## Como rodar

São dois terminais. No primeiro, a API, com o Docker aberto (na primeira vez, siga a instalação do [backend/README.md](backend/README.md)):

```bash
cd backend
docker compose up -d --wait
.venv/Scripts/python -m uvicorn app.main:app --reload --port 8010
```

No segundo, o site:

```bash
cd frontend
npm install
npm run dev
```

O site abre em http://localhost:5190 e o painel em http://localhost:5190/painel. Sem a API, as páginas abrem, mas não dá para calcular a entrega nem comprar.

## Como publicar

O site e a API vão para a Vercel, em dois projetos ligados a este mesmo repositório, e o banco para o Supabase. Os planos grátis bastam para o portfólio; a Vercel pede um plano pago para loja que vende de verdade.

1. **O site.** Na Vercel, importe o repositório com a pasta `frontend` em **Root Directory** e publique. Guarde o endereço que ele ganhar. Por enquanto a loja abre, mas não vende.
2. **O banco.** No Supabase, crie um projeto na região São Paulo. Em **Connect > Transaction pooler**, copie o endereço da porta 6543, ponha a senha do banco no lugar de `[YOUR-PASSWORD]` (sem os colchetes, só com letras e números) e `?sslmode=require` no fim.
3. **As variáveis.** Em `backend/.env.producao`, que fica só na sua máquina, preencha `SITE_URL` com o endereço do passo 1 e `DATABASE_URL` com o do passo 2. As senhas já estão lá. Se o arquivo não existir, veja [backend/README.md](backend/README.md#publicar).
4. **A API.** Na Vercel, importe o repositório de novo, agora com a pasta `backend`. Cole o conteúdo do `.env.producao` em **Environment Variables** e publique. A própria publicação cria as tabelas e põe os sabores.
5. **A ligação.** No projeto do site, crie a variável `API_URL` com o endereço principal da API, o que aparece em **Domains** (os endereços compridos, de cada publicação, pedem login), e publique o site de novo.
6. **A conferência.** Ela olha as páginas, a API, o banco, a entrega e o painel, sem comprar nada, e diz o que arrumar:

```bash
npm --prefix frontend run no-ar -- https://ENDERECO-DO-SITE
```

Depois disso, cada `git push` na `main` publica o site e a API sozinho.

Os comandos abaixo são todos de dentro de `frontend/`. Os do backend estão em [backend/README.md](backend/README.md).

| Comando | Para que serve |
| --- | --- |
| `npm run build` | Confere os tipos e gera a versão final em `dist/` |
| `npm run preview` | Mostra a versão final em http://localhost:5191 |
| `npm run testes` | Testa as regras da caixa, da entrega, do carrinho, do endereço, do pagamento e da conta de proteína, e confere se o site e a API dizem os mesmos preços |
| `npm run no-ar -- https://...` | Confere a loja publicada, sem comprar nada |
| `npm run fotos` | Recorta as fotos de `materiais/fotos` e grava em `public/img`. Com um nome no fim (`npm run fotos -- hero-`), refaz só essas |
| `npm run embalagens` | Refaz as embalagens de todos os sabores (precisa do Chrome instalado) |

## Onde mexer

Os caminhos daqui em diante são de dentro de `frontend/`.

```
src/
  lib/
    sabores.json      sabores, preços, ingredientes e cores
    caixa-regras.ts   regras da caixa (encher, trocar, mudar de tamanho)
    proteina.ts       conta de proteína por dia e valores de referência do rótulo
    api.ts            conversa com a API e os erros dela
    servidor.ts       cada pergunta que o site faz para a API
    catalogo.ts       preço e estoque de agora
    entrega.ts        dias, horários e preços da van que aparecem na página
    pedido.ts         carrinho, escolha da entrega e total
    formulario.ts     máscaras e conferência dos campos (CPF, celular, CEP, endereço)
    pagamento.ts      cartão e parcelas
    qr.ts             desenho do QR code
    cep.ts            busca da rua pelo CEP
    loja.ts           estado da caixa, guardado no navegador
    compra.ts         estado do carrinho, dos dados e dos pedidos feitos aqui
    rota.ts           endereços e troca entre as páginas
    voo.ts            o voo das barras: entre o leque, as colunas e a fileira, e da fileira para a caixa
  componentes/        uma parte da página por arquivo
    pedido/           carrinho, entrega, pagamento e a página do pedido
  painel/             o lado da loja, que só é baixado por quem abre /painel
  App.tsx             a ordem da página e o tempo da abertura
  estilos.css         cores, letras, a primeira tela e os favoritos
materiais/fotos/      fotos originais, antes do recorte
scripts/              recorte das fotos e desenho das embalagens
```

- **Mudar o preço de um sabor:** no painel. O preço que vem junto com o site está em `src/lib/sabores.json` e em `../backend/app/dados/loja.json`; mude os dois.
- **Mudar o texto de um sabor:** edite `src/lib/sabores.json`.
- **Trocar a foto de um dos onze sabores feitos por cor:** eles nascem das fotos dos cinco primeiros, com a capa, a massa e a calda pintadas de outra cor. A tabela `DERIVADOS`, em `scripts/fotos.mjs`, diz de qual foto cada um sai, e as cores ficam em `scripts/derivar.mjs`. Quando tiver a foto própria, ponha em `materiais/fotos` com o nome no mesmo padrão dos cinco primeiros, passe o sabor de `DERIVADOS` para `SABORES`, tire a linha `soltos` dele em `sabores.json` e rode `npm run fotos` e `npm run embalagens`.
- **Criar um sabor:** acrescente em `sabores.json` (o campo `em` é a largura do nome, em letras) e em `../backend/app/dados/loja.json`, gere as imagens e rode `python -m app.semear` no backend. O número de sabores nos textos se ajusta sozinho, menos no `index.html`.
- **Mudar do que a barra é feita:** `capa`, `massa`, `porCima` e `combina`, em `sabores.json`.
- **Mudar as frutas da abertura:** a lista `FRUTAS`, em `Abertura.tsx` (foto, tamanho, lugar e plano de cada uma).
- **Mudar o tamanho dos títulos:** `--text-chamada`, no começo do `src/estilos.css`. Ela mede a largura e a altura da tela, para título e conteúdo caberem juntos.
- **Mudar o respiro das seções:** `--folga`, logo abaixo.
- **Mudar a abertura do leque:** `PASSO`, em `Leque.tsx` (o ângulo total, dividido pelas barras), e `--raio` (distância do eixo), em `.leque`, no `src/estilos.css`.
- **Mudar os tamanhos da caixa:** `TAMANHOS`, em `caixa-regras.ts`, e a frase de cada um em `PARA`, no `PaginaCaixa.tsx`. Use números que fechem fileiras de 2 e de 4 (os testes avisam).
- **Marcar como esgotado:** no painel, zere o estoque ou desligue o sabor. O site passa a sugerir o sabor escrito em `substituto`.
- **Trocar o sabor da abertura:** é sempre o primeiro da lista em `sabores.json`. A foto dele inteiro é `barra-inteira.webp`.
- **Mudar as cores do site:** `--color-azul`, `--color-ceu`, `--color-tinta` e `--color-painel`, no começo de `src/estilos.css`.
- **Mudar os cantos arredondados:** `--rg` (cartões grandes) e `--rm` (cartões menores), em `src/estilos.css`. Os botões são sempre pílulas.
- **Mudar quanto a barra espera antes de abrir:** `ESPERA`, em `src/componentes/Favoritos.tsx`.
- **Trocar as fotos em volta do nome:** a lista `RECORTES`, em `scripts/fotos.mjs`, diz de qual foto sai cada recorte.
- **Mudar a van, o horário de corte ou os feriados:** edite `src/lib/entrega.ts` e `../backend/app/servicos/entrega.py`. Um teste avisa se os dois disserem coisas diferentes.
- **Mudar o frete e os prazos da transportadora:** só em `../backend/app/servicos/entrega.py`.
- **Mudar os cupons:** no painel.
- **Mudar as parcelas:** `PARCELAS`, em `src/lib/pagamento.ts` (até quantas vezes e a menor parcela), e a mesma regra em `../backend/app/servicos/pagamentos.py`.
- **Mudar o tempo do Pix:** `PIX_MINUTOS`, no mesmo arquivo e no ambiente da API.

## Regras que o site segue

- A van da manhã leva os pedidos feitos até as 14h da véspera, no horário de São Paulo.
- Não há entrega aos domingos, no Natal e no Ano-Novo.
- Pagar na entrega só existe onde a van chega.
- As barras de um Pix ficam separadas por 2 horas. O código vale 30 minutos e pode ser gerado de novo nesse tempo. Se o dinheiro cair depois, ele volta.
- O cliente cancela sozinho até a separação começar. A loja cancela até a caixa sair.
- Se a caixa enche, ela passa sozinha para o tamanho seguinte. Se diminui e alguma barra não cabe, aparece a opção de desfazer.
- Quem pede menos movimento no aparelho vê o site direto, sem a abertura.

## Trocar antes de publicar

Tudo abaixo é exemplo:

- preços, valores nutricionais, ingredientes, alérgenos e a composição de cada barra (capa, massa, cobertura e com o que vai bem);
- a história, os nomes Lia e Caio e a assinatura;
- prazos e preços de entrega, cupons e parcelas;
- o estoque inicial, em `backend/app/dados/loja.json`;
- o pagamento, que é de demonstração, e o e-mail de contato (veja "O que falta para vender de verdade");
- as etapas da fornada e o funcionamento do forno;
- respostas das dúvidas, como validade e conservação;
- as fotos, que foram geradas por inteligência artificial (as de oito sabores são as mesmas fotos com outras cores).

## Feito com

React, TypeScript, Vite, Tailwind CSS, Motion e Zustand no site. Python, FastAPI, SQLAlchemy e PostgreSQL na API.
#   J i b b o  
 