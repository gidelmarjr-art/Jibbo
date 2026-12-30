# Jibbo: frontend

O site da loja e o painel, em React 19, Vite 8, TypeScript, Tailwind 4, Motion e Zustand. O que ele espera da API está em [docs/api.md](../docs/api.md).

## Páginas

| Rota                                                                                   | Conteúdo                                                                                                                                                                                                        |
| -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                                                                                    | A abertura e o cartão azul com o nome JIBBO, os favoritos, a barra por dentro, o leque dos dezesseis sabores, a calculadora, os momentos, a história, as etapas da fornada, o convite para a caixa e as dúvidas |
| `/favoritos`, `/sabor/:id`, `/calculadora`, `/momentos`, `/nossa-historia`, `/duvidas` | A mesma página, já no ponto certo                                                                                                                                                                               |
| `/sabores`, `/sabores/:id`                                                             | As dezesseis colunas, com a descrição, os valores, o preço e o botão da caixa                                                                                                                                   |
| `/nutricao`, `/nutricao/:id`                                                           | O rótulo: a tabela por 60 g e por 100 g, os ingredientes e os alérgenos                                                                                                                                         |
| `/minha-caixa`                                                                         | A caixa de 4, 6, 8, 12 ou 16 barras, uma a uma, de um sabor só ou com um mix sorteado                                                                                                                           |
| `/carrinho`                                                                            | As caixas fechadas, o cupom, a consulta do frete e o total. Vazio, mostra três caixas prontas                                                                                                                   |
| `/entrega`, `/como-chega`                                                              | Os dados, o endereço, o dia, o horário e o recado. Logo abaixo, como a caixa chega                                                                                                                              |
| `/pagamento`                                                                           | Pix, cartão em até 3 vezes ou, onde a van chega, na entrega                                                                                                                                                     |
| `/pedido/:numero`, `/acompanhar`                                                       | O caminho da caixa, e a busca pelo número e pelo e-mail                                                                                                                                                         |
| `/trocas`, `/privacidade`                                                              | O que a loja promete e o que faz com os dados. Os prazos escritos ali são os que o sistema cumpre                                                                                                               |
| `/painel`, `/painel/pedidos/:numero`, `/painel/sabores`, `/painel/cupons`              | O lado da loja, atrás da senha                                                                                                                                                                                  |

Quem abre o pagamento sem carrinho ou sem endereço volta para o que ficou faltando. Se um sabor acaba, o preço muda ou a van fecha no meio da compra, a tela avisa antes de cobrar.

## Mexer no código

Com Node 24:

```powershell
npm install
npm run dev
```

O site abre em http://localhost:5190 e o painel em http://localhost:5190/painel. Sem a [API](../backend/README.md#mexer-no-código) ligada, as páginas abrem, mas não dá para calcular a entrega nem comprar.

| Comando                        | Para que serve                                                                                                                             |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run build`                | Confere os tipos e gera a versão final em `dist/`                                                                                          |
| `npm run preview`              | Mostra a versão final em http://localhost:5191                                                                                             |
| `npm run testes`               | Testa as regras da caixa, da entrega, do carrinho, do pagamento e da conta de proteína, e confere se o site e a API dizem os mesmos preços |
| `npm run no-ar -- https://...` | Confere a loja publicada, sem comprar nada                                                                                                 |
| `npm run fotos`                | Recorta as fotos de `materiais/fotos` e grava em `public/img`. Com um nome no fim (`npm run fotos -- hero-`), refaz só essas               |
| `npm run embalagens`           | Refaz as embalagens de todos os sabores. Precisa do Chrome instalado                                                                       |

### Para testar a compra

- **Dados:** "Preencher com um exemplo", na entrega, põe dados inventados.
- **Cartão:** `4242 4242 4242 4242` é aprovado e `4000 0000 0000 0002` é recusado. Um cartão comum é barrado na tela.
- **Cupons:** `JIBBO10` dá 10% nas barras e `ENTREGA0`, entrega grátis.
- **Pix:** "Simular o pagamento" faz o papel do banco.
- **Pedido:** leve de um passo ao outro no painel e veja a página do cliente acompanhar. Os e-mails dão para ler ali mesmo, dentro do pedido.

## Onde fica cada coisa

```
src/App.tsx               a ordem da página e o tempo da abertura
src/estilos.css           cores, letras, a primeira tela e os favoritos
src/componentes/          uma parte da página por arquivo
src/componentes/pedido/   carrinho, entrega, pagamento e a página do pedido
src/painel/               o lado da loja, baixado só por quem abre /painel
src/lib/sabores.json      sabores, preços, ingredientes e cores
src/lib/caixa-regras.ts   regras da caixa: encher, trocar, mudar de tamanho
src/lib/proteina.ts       conta de proteína por dia e valores de referência do rótulo
src/lib/api.ts            conversa com a API e os erros dela
src/lib/servidor.ts       cada pergunta que o site faz para a API
src/lib/catalogo.ts       preço e estoque de agora
src/lib/entrega.ts        dias, horários e preços da van que aparecem na página
src/lib/pedido.ts         carrinho, escolha da entrega e total
src/lib/formulario.ts     máscaras e conferência dos campos
src/lib/pagamento.ts      cartão e parcelas
src/lib/qr.ts             desenho do QR code
src/lib/cep.ts            busca da rua pelo CEP, no ViaCEP
src/lib/loja.ts           estado da caixa, guardado no navegador
src/lib/compra.ts         estado do carrinho, dos dados e dos pedidos feitos ali
src/lib/rota.ts           endereços e troca entre as páginas
src/lib/voo.ts            o voo das barras entre o leque, as colunas e a caixa
materiais/fotos/          fotos originais, antes do recorte
public/img/               fotos prontas, que o site usa
scripts/                  recorte das fotos, embalagens e a conferência da loja no ar
```

## O que mudar e onde

| Para mudar                                   | Onde                                                                                                                                        |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Preço, estoque, esgotado e cupons            | No painel. Sem estoque, o site sugere o sabor escrito em `substituto`, no `sabores.json`                                                    |
| Texto, ingredientes e composição de um sabor | `src/lib/sabores.json`                                                                                                                      |
| Preço que vem junto com o site               | `src/lib/sabores.json` e `../backend/app/dados/loja.json`. Um teste avisa se forem diferentes                                               |
| Sabor da abertura                            | É sempre o primeiro de `sabores.json`. A foto dele inteiro é `barra-inteira.webp`                                                           |
| Van, horário de corte e feriados             | `src/lib/entrega.ts` e `../backend/app/servicos/entrega.py`. Um teste avisa se forem diferentes                                             |
| Frete e prazos da transportadora             | Só em `../backend/app/servicos/entrega.py`                                                                                                  |
| Parcelas                                     | `PARCELAS`, em `src/lib/pagamento.ts`, e a mesma regra em `../backend/app/servicos/pagamentos.py`                                           |
| Tempo do Pix                                 | `PIX_MINUTOS`, em `src/lib/pagamento.ts` e no ambiente da API                                                                               |
| Tamanhos da caixa                            | `TAMANHOS`, em `src/lib/caixa-regras.ts`, e a frase de cada um em `PARA`, no `PaginaCaixa.tsx`. Use números que fechem fileiras de 2 e de 4 |
| Cores do site                                | `--color-azul`, `--color-ceu`, `--color-tinta` e `--color-painel`, no começo de `src/estilos.css`                                           |
| Cantos arredondados                          | `--rg` nos cartões grandes e `--rm` nos menores, em `src/estilos.css`                                                                       |
| Tamanho dos títulos e respiro das seções     | `--text-chamada` e `--folga`, em `src/estilos.css`                                                                                          |
| E-mail de contato                            | `PaginaTexto.tsx`. Hoje é um endereço de exemplo                                                                                            |

**Para criar um sabor:** acrescente em `sabores.json` (o campo `em` é a largura do nome, em letras) e em `../backend/app/dados/loja.json`, gere as imagens e rode `python -m app.semear` no backend. O número de sabores nos textos se ajusta sozinho, menos no `index.html`.

## Movimento

- **Abertura:** toca só ao entrar em `/`. As frutas em volta da barra estão na lista `FRUTAS`, em `Abertura.tsx`, com a foto, o tamanho e o lugar de cada uma.
- **Favoritos:** cada sabor toma a tela com a própria cor. Troca pelas setas, pelo teclado, pelo toque ou pelas miniaturas.
- **Por dentro da barra:** quem manda é a rolagem. `ESPERA`, em `Favoritos.tsx`, diz quanto a barra fica parada antes de abrir, e `PARTES`, em `PorDentro.tsx`, o lugar de cada alfinete.
- **Leque:** `PASSO`, em `Leque.tsx`, é o ângulo entre as barras, e `--raio`, em `src/estilos.css`, a distância do eixo. Ao voltar pelo navegador, as barras refazem o leque no mesmo ponto.
- **Caixa:** a barra voa e deita no espaço dela. Tocar em uma barra da caixa tira.
- **Menos movimento:** quem pede isso no aparelho vê o site direto, sem a abertura e com o mesmo conteúdo.

## O que fica no navegador

O carrinho, a caixa e a chave para abrir os pedidos feitos ali. Nome, e-mail, celular e endereço somem quando a aba fecha, a não ser que a pessoa marque "Guardar os meus dados neste aparelho". O CPF e o cartão nunca são gravados.

Para fora vai só o CEP, para o [ViaCEP](https://viacep.com.br), que devolve a rua. Se ele não responder, a pessoa escreve o endereço à mão.

## Fotos

Todas as fotos foram **geradas por IA** e são ilustrativas. Onze sabores nascem das fotos dos cinco primeiros, com a capa, a massa e a calda pintadas de outra cor: a tabela `DERIVADOS`, em `scripts/fotos.mjs`, diz de qual foto cada um sai, e as cores ficam em `scripts/derivar.mjs`.

Para usar a foto própria de um desses onze:

1. Ponha a foto em `materiais/fotos`, com o nome no mesmo padrão dos cinco primeiros.
2. Passe o sabor de `DERIVADOS` para `SABORES`, em `scripts/fotos.mjs`, e tire a linha `soltos` dele em `sabores.json`.
3. Rode `npm run fotos` e `npm run embalagens`.

As fotos em volta do nome JIBBO saem da lista `RECORTES`, no mesmo `scripts/fotos.mjs`.

## O que é de amostra

Preços, valores nutricionais, ingredientes, alérgenos, prazos, a história da Lia e do Caio, as etapas da fornada e as respostas das dúvidas são exemplos. Troque antes de vender de verdade.
