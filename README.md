# Jibbo

Site de uma marca de barras de proteína em dezesseis sabores. A página abre com a barra azul entrando inteira, envergando e partindo ao meio. A quebra abre a tela como duas portas, e as duas metades giram até virar o "I" de JIBBO, que fica flutuando no lugar da letra. O topo acompanha a página inteira.

É uma loja de demonstração: nada é cobrado nem enviado.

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
| Pedido | `/pedido` | O número, o QR code e o código do Pix com o tempo que falta, o caminho da caixa e tudo que foi escolhido. |

Quem abre o pagamento sem carrinho ou sem endereço volta para o que ficou faltando.

**O que fica no navegador:** o carrinho. Nome, e-mail, celular e endereço somem quando a aba fecha, a não ser que a pessoa marque "Guardar os meus dados neste aparelho". O CPF e o cartão nunca são gravados.

**O que sai do navegador:** só o CEP, para o [ViaCEP](https://viacep.com.br), que devolve a rua. Se ele não responder, a pessoa escreve o endereço à mão.

### Para testar

- "Preencher com um exemplo", na entrega, põe dados inventados.
- Cartão aprovado: `4242 4242 4242 4242`. Cartão recusado: `4000 0000 0000 0002`. Só cartões de teste passam: um cartão comum é barrado na tela.
- Cupons: `JIBBO10` (10% nas barras) e `ENTREGA0` (entrega grátis).
- No Pix, "Simular o pagamento" faz o papel do banco.

### O que falta para vender de verdade

O pagamento é uma demonstração: nenhum pedido é enviado e nada é cobrado. Antes de abrir a loja, é preciso:

1. Um servidor que receba o pedido e refaça as contas (preço, cupom e frete). O que chega do navegador pode ter sido alterado.
2. Um meio de pagamento, como Mercado Pago, Pagar.me ou Stripe. O cartão vai direto do navegador para ele, nunca para o nosso código, e é ele que avisa quando o Pix cai.
3. O preço de frete da transportadora de verdade.
4. A política de privacidade, já que o site passa a receber CPF e endereço.

## Como rodar

```bash
npm install
npm run dev
```

O site abre em http://localhost:5190.

| Comando | Para que serve |
| --- | --- |
| `npm run build` | Confere os tipos e gera a versão final em `dist/` |
| `npm run preview` | Mostra a versão final em http://localhost:5191 |
| `npm run testes` | Testa as regras da caixa, da entrega, do carrinho, do endereço, do pagamento e da conta de proteína |
| `npm run fotos` | Recorta as fotos de `materiais/fotos` e grava em `public/img`. Com um nome no fim (`npm run fotos -- hero-`), refaz só essas |
| `npm run embalagens` | Refaz as embalagens de todos os sabores (precisa do Chrome instalado) |

## Onde mexer

```
src/
  lib/
    sabores.json      sabores, preços, ingredientes e cores
    caixa-regras.ts   regras da caixa (encher, trocar, mudar de tamanho)
    proteina.ts       conta de proteína por dia e valores de referência do rótulo
    entrega.ts        dias, horários e preços da van
    pedido.ts         carrinho, cupons, frete por CEP e total
    formulario.ts     máscaras e conferência dos campos (CPF, celular, CEP, endereço)
    pagamento.ts      cartão, parcelas e código do Pix
    qr.ts             desenho do QR code
    cep.ts            busca da rua pelo CEP
    loja.ts           estado da caixa, guardado no navegador
    compra.ts         estado do carrinho, dos dados e do último pedido
    rota.ts           endereços e troca entre as páginas
    voo.ts            o voo das barras: entre o leque, as colunas e a fileira, e da fileira para a caixa
  componentes/        uma parte da página por arquivo
    pedido/           carrinho, entrega, pagamento e pedido feito
  App.tsx             a ordem da página e o tempo da abertura
  estilos.css         cores, letras, a primeira tela e os favoritos
materiais/fotos/      fotos originais, antes do recorte
scripts/              recorte das fotos e desenho das embalagens
```

- **Mudar preço ou texto de um sabor:** edite `src/lib/sabores.json`.
- **Trocar a foto de um dos onze sabores feitos por cor:** eles nascem das fotos dos cinco primeiros, com a capa, a massa e a calda pintadas de outra cor. A tabela `DERIVADOS`, em `scripts/fotos.mjs`, diz de qual foto cada um sai, e as cores ficam em `scripts/derivar.mjs`. Quando tiver a foto própria, ponha em `materiais/fotos` com o nome no mesmo padrão dos cinco primeiros, passe o sabor de `DERIVADOS` para `SABORES`, tire a linha `soltos` dele em `sabores.json` e rode `npm run fotos` e `npm run embalagens`.
- **Criar um sabor:** acrescente em `sabores.json` (o campo `em` é a largura do nome, em letras) e gere as imagens. O número de sabores nos textos se ajusta sozinho, menos no `index.html`.
- **Mudar do que a barra é feita:** `capa`, `massa`, `porCima` e `combina`, em `sabores.json`.
- **Mudar as frutas da abertura:** a lista `FRUTAS`, em `Abertura.tsx` (foto, tamanho, lugar e plano de cada uma).
- **Mudar o tamanho dos títulos:** `--text-chamada`, no começo do `src/estilos.css`. Ela mede a largura e a altura da tela, para título e conteúdo caberem juntos.
- **Mudar o respiro das seções:** `--folga`, logo abaixo.
- **Mudar a abertura do leque:** `PASSO`, em `Leque.tsx` (o ângulo total, dividido pelas barras), e `--raio` (distância do eixo), em `.leque`, no `src/estilos.css`.
- **Mudar os tamanhos da caixa:** `TAMANHOS`, em `caixa-regras.ts`, e a frase de cada um em `PARA`, no `PaginaCaixa.tsx`. Use números que fechem fileiras de 2 e de 4 (os testes avisam).
- **Marcar como esgotado:** troque `disponivel` para `false`. O site passa a sugerir o sabor escrito em `substituto`.
- **Trocar o sabor da abertura:** é sempre o primeiro da lista em `sabores.json`. A foto dele inteiro é `barra-inteira.webp`.
- **Mudar as cores do site:** `--color-azul`, `--color-ceu`, `--color-tinta` e `--color-painel`, no começo de `src/estilos.css`.
- **Mudar os cantos arredondados:** `--rg` (cartões grandes) e `--rm` (cartões menores), em `src/estilos.css`. Os botões são sempre pílulas.
- **Mudar quanto a barra espera antes de abrir:** `ESPERA`, em `src/componentes/Favoritos.tsx`.
- **Trocar as fotos em volta do nome:** a lista `RECORTES`, em `scripts/fotos.mjs`, diz de qual foto sai cada recorte.
- **Mudar o horário de corte ou os feriados:** edite `src/lib/entrega.ts`.
- **Mudar o frete, os prazos ou os cupons:** `REGIOES` e `CUPONS`, em `src/lib/pedido.ts`. A van fica em `METODOS`, no `entrega.ts`.
- **Mudar as parcelas:** `PARCELAS`, em `src/lib/pagamento.ts` (até quantas vezes e a menor parcela).
- **Mudar o tempo do Pix:** `PIX_MINUTOS`, no mesmo arquivo. A chave da loja vai em `PIX`; só preencha quando houver quem confirme o pagamento.

## Regras que o site segue

- A van da manhã leva os pedidos feitos até as 14h da véspera, no horário de São Paulo.
- Não há entrega aos domingos, no Natal e no Ano-Novo.
- Se a caixa enche, ela passa sozinha para o tamanho seguinte. Se diminui e alguma barra não cabe, aparece a opção de desfazer.
- Quem pede menos movimento no aparelho vê o site direto, sem a abertura.

## Trocar antes de publicar

Tudo abaixo é exemplo:

- preços, valores nutricionais, ingredientes, alérgenos e a composição de cada barra (capa, massa, cobertura e com o que vai bem);
- a história, os nomes Lia e Caio e a assinatura;
- prazos e preços de entrega, cupons e parcelas;
- o pagamento, que é de demonstração (veja "O que falta para vender de verdade");
- as etapas da fornada e o funcionamento do forno;
- respostas das dúvidas, como validade e conservação;
- as fotos, que foram geradas por inteligência artificial (as de oito sabores são as mesmas fotos com outras cores).

## Feito com

React, TypeScript, Vite, Tailwind CSS, Motion e Zustand.
#   J i b b o  
 