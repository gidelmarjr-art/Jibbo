# Jibbo: frontend

O site da loja e o painel, em React 19, Vite 8, TypeScript, Tailwind 4, Motion e Zustand. O que ele espera da API está em [docs/api.md](../docs/api.md).

O código é só para consulta. Veja [Uso do código](../README.md#uso-do-código).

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

## Para testar a compra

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

Todas as fotos foram **geradas por IA** e são ilustrativas. Onze sabores nascem das fotos dos cinco primeiros, com a capa, a massa e a calda pintadas de outra cor.

## O que é de amostra

Preços, valores nutricionais, ingredientes, alérgenos, prazos, a história da Lia e do Caio, as etapas da fornada e as respostas das dúvidas são exemplos.
