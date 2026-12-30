# Jibbo

Loja de barras de proteína em dezesseis sabores, com **pedido de ponta a ponta**. O cliente monta a própria caixa, compra sem criar conta e vê o pedido andar sozinho na tela. A loja separa, entrega e cuida do estoque em um painel próprio, e o servidor refaz cada conta antes de aceitar a venda.

![Abertura do site: o nome JIBBO em letras grandes sobre um cartão azul, com uma barra de mirtilo partida no lugar da letra i](docs/fotos/abertura.webp)

**Projeto de portfólio:** a loja funciona inteira, mas o pagamento é simulado e nada é cobrado nem enviado. O conteúdo ainda é de amostra.

**Neste arquivo:** [O que o site faz](#o-que-o-site-faz) · [As páginas](#as-páginas) · [Como um pedido anda](#como-um-pedido-anda) · [Como o projeto é organizado](#como-o-projeto-é-organizado) · [Como funciona por dentro](#como-funciona-por-dentro)

## O que o site faz

- **Entrada animada:** a barra azul entra inteira, enverga e parte ao meio. A quebra abre a tela, e as duas metades viram o "I" de JIBBO.
- **Caixa do seu jeito:** de 4 a 16 barras, misturadas, de um sabor só ou com um mix sorteado. Cada barra voa até o lugar dela.
- **Compra sem conta:** o CEP preenche a rua e mostra os dias e o preço da entrega. Dá para pagar com Pix, cartão ou na porta.
- **Pedido ao vivo:** a página do pedido se atualiza sozinha. A cor e o texto mudam a cada etapa.
- **Estoque que não falha:** dois clientes nunca levam a última barra. Cancelar, ou deixar o Pix vencer, devolve as barras à prateleira.
- **Calculadora de proteína:** estima quanto a pessoa precisa por dia, pelo peso e pelos treinos, e quanto uma barra cobre.
- **Painel da loja:** os pedidos, o que separar, o estoque, os preços e os cupons, atrás de uma senha.

![Animação: a barra parte ao meio e abre a tela, as metades entram no nome JIBBO e a rolagem leva até o lado de dentro da barra](docs/fotos/animacao.webp)

## As páginas

### Página inicial (`/`)

Cada sabor dos favoritos tem uma cor própria, que toma a tela inteira quando ele é escolhido.

#### Da barra à sua rotina

| Os favoritos                                                                                                                     | Por dentro da barra                                                                                           |
| -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| ![Barra de mirtilo partida ao meio, com iogurte espirrando, sobre um fundo lilás com o nome do sabor](docs/fotos/favoritos.webp) | ![Barra vista de perto, com cinco alfinetes que dizem o nome de cada ingrediente](docs/fotos/por-dentro.webp) |
| **Os dezesseis sabores**                                                                                                         | **Quanta proteína por dia**                                                                                   |
| ![As dezesseis embalagens abertas em um leque, com o doce de leite no meio](docs/fotos/leque.webp)                               | ![Calculadora para 70 kg e até 3 treinos por semana: de 84 a 112 gramas por dia](docs/fotos/calculadora.webp) |
| **Em qualquer hora**                                                                                                             | **Dúvidas**                                                                                                   |
| ![Três momentos do dia, cada um com um sabor: no meio da tarde, antes do treino e no caminho](docs/fotos/momentos.webp)          | ![Perguntas frequentes, com a resposta sobre como guardar as barras aberta](docs/fotos/duvidas.webp)          |

Por dentro da barra, é a rolagem da página que separa as metades e solta os alfinetes.

### Sabores (`/sabores`) e caixa (`/minha-caixa`)

As embalagens saem voando do leque e montam as colunas. A coluna aberta conta do que a barra é feita, e o preço e o estoque vêm do servidor.

![Dezesseis colunas coloridas, uma por sabor, com a de mirtilo e aveia aberta mostrando os valores e o preço](docs/fotos/sabores.webp)

| O rótulo                                                                                                                | A caixa                                                                                         |
| ----------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| ![Tabela nutricional de um sabor, com ingredientes e alérgenos, e os dezesseis sabores em cima](docs/fotos/rotulo.webp) | ![Caixa de oito barras cheia, com as dezesseis embalagens em pé embaixo](docs/fotos/caixa.webp) |

### Compra (`/carrinho`, `/entrega` e `/pagamento`)

O carrinho fica guardado no navegador. O CPF e o cartão nunca ficam, e o número do cartão não chega ao servidor.

![Formulário de entrega com endereço, dia e horário, ao lado do resumo com o total](docs/fotos/entrega.webp)

| O carrinho                                                                                      | O pagamento                                                                                                 |
| ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| ![Duas caixas no carrinho, com quantidade, preço e a consulta do CEP](docs/fotos/carrinho.webp) | ![Pagamento com um cartão de teste, que aparece desenhado ao lado do formulário](docs/fotos/pagamento.webp) |

### Pedido (`/pedido/número`)

O link do e-mail abre o pedido sem login. Quem perdeu o link acha o pedido em `/acompanhar`, com o número e o e-mail da compra.

![Pedido esperando o Pix, com o QR code, o código para copiar e o tempo que falta](docs/fotos/pix.webp)

![Pedido a caminho: três das quatro etapas estão marcadas, cada uma com a hora em que aconteceu](docs/fotos/pedido.webp)

### Painel (`/painel`)

A entrada é só com a senha da loja. As fotos abaixo foram tiradas em uma cópia de teste, com clientes inventados.

![Painel com a lista de pedidos em aberto, as vendas do dia, as barras para separar e o que está acabando](docs/fotos/painel.webp)

| O pedido por inteiro                                                                                                               | O estoque e os preços                                                                                              |
| ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| ![Um pedido no painel: o próximo passo, as barras de cada caixa, o recado, o cliente e o pagamento](docs/fotos/painel-pedido.webp) | ![Lista de sabores com o estoque, o preço e a chave que mostra ou esconde na loja](docs/fotos/painel-sabores.webp) |
| **Os cupons**                                                                                                                      | **A entrada**                                                                                                      |
| ![Cupons valendo ao lado do formulário que cria um novo](docs/fotos/painel-cupons.webp)                                            | ![Tela que pede a senha da loja](docs/fotos/porta.webp)                                                            |

| Tela    | O que dá para fazer                                                                                              |
| ------- | ---------------------------------------------------------------------------------------------------------------- |
| Pedidos | Procurar, filtrar, passar cada pedido para a próxima etapa, cancelar, ler os e-mails e imprimir a folha da caixa |
| Sabores | Dar entrada e saída de barras, mudar o preço e tirar um sabor da loja sem apagar                                 |
| Cupons  | Criar desconto ou entrega grátis, com mínimo, limite de usos e último dia, e ligar ou desligar                   |

**Quer mexer no painel?** Rode a loja na sua máquina, como mostra o [README do backend](backend/README.md#mexer-no-código). A senha de teste está em [backend/.env.example](backend/.env.example).

### No celular

O site tem uma composição própria para telas pequenas. Na caixa, cada sabor vira um cartão, e a miniatura fica presa embaixo.

![Abertura, caixa, carrinho e pedido a caminho no celular](docs/fotos/celular.webp)

## Como um pedido anda

À esquerda, a loja. À direita, o celular do cliente, que ninguém toca:

![Animação: a loja leva o pedido da separação até a entrega no painel, e a tela do cliente muda a cada passo](docs/fotos/ao-vivo.webp)

A tela do cliente se atualiza a cada 20 segundos, ou a cada 4 enquanto espera o Pix. A animação corta essa espera.

Um pedido anda um passo por vez, e o servidor recusa qualquer pulo:

| Situação            | O que o cliente vê        | Próximo passo da loja             | Ainda dá para cancelar?            |
| ------------------- | ------------------------- | --------------------------------- | ---------------------------------- |
| Esperando pagamento | Falta só o Pix            | Nenhum: ele anda quando o Pix cai | **Sim**, e as barras voltam        |
| Para separar        | Pedido confirmado         | Começar a separar                 | **Sim**, e o dinheiro também volta |
| Na bancada          | Sua caixa está na bancada | Saiu para entrega                 | Só a loja cancela                  |
| A caminho           | Sua caixa está a caminho  | Foi entregue                      | Não, a caixa já saiu da loja       |
| Entregue            | A caixa chegou            | Nenhum                            | Não                                |

## Como o projeto é organizado

```text
frontend/           O site e o painel, em React
  src/componentes/  As partes da página, a caixa e a compra, uma por arquivo
  src/painel/       O lado da loja, baixado só por quem abre /painel
  src/lib/          Sabores, regras da caixa, carrinho, rotas e chamadas ao servidor
  materiais/        Fotos originais, antes do recorte
  scripts/          Recorte das fotos, embalagens e a conferência da loja no ar
backend/            O servidor, em Python
  app/rotas/        Endereços da loja, dos pedidos, dos pagamentos e do painel
  app/servicos/     Regras da loja: estoque, entrega, cupons, pagamento e e-mails
  app/modelos/      As tabelas do banco
  migracoes/        O histórico das tabelas
  testes/           Testes das regras e das rotas
docs/               O contrato entre as duas partes e as fotos deste README
```

Cada parte tem o próprio README, com os comandos e os detalhes: [frontend](frontend/README.md) e [backend](backend/README.md). As rotas e os formatos estão em [docs/api.md](docs/api.md), e o passo a passo para colocar no ar, em [Publicar](backend/README.md#publicar).

### Tecnologias

| Tecnologia            | Para que serve aqui                                               |
| --------------------- | ----------------------------------------------------------------- |
| React 19 e Vite 8     | Páginas do site e telas do painel                                 |
| TypeScript 7          | Tipos que apontam erros antes de publicar                         |
| Tailwind CSS 4        | Estilos, com as cores e as fontes da marca                        |
| Motion 15             | Animações da abertura, das barras e das páginas                   |
| Zustand 5             | Caixa e carrinho guardados no navegador                           |
| Python 3.13 e FastAPI | Servidor com as rotas e as regras da loja                         |
| PostgreSQL 17         | Banco com sabores, estoque, cupons, pedidos e e-mails             |
| SQLAlchemy e Alembic  | Conversa com o banco e mudanças nas tabelas                       |
| Docker                | O banco na sua máquina com um comando só                          |
| Vercel e Supabase     | Hospedagem para a qual o site, o servidor e o banco estão prontos |

## Como funciona por dentro

- **Quem decide é o servidor:** o site mostra as contas, e a API refaz preço, estoque, cupom, frete e prazo. Se o total não bate com o que a pessoa viu, o pedido não entra.
- **Última barra:** o servidor trava os sabores enquanto confere e baixa o estoque, na mesma operação que cria o pedido.
- **Um clique, um pedido:** cada tentativa leva uma chave. Clicar duas vezes, ou perder a internet no meio, não faz dois pedidos.
- **Pix com prazo:** o código vale 30 minutos, e as barras ficam separadas por 2 horas. Dinheiro que cai depois disso volta para o cliente.
- **Preço da época:** cada pedido guarda o nome e o preço do dia da compra. Mudar o cadastro não altera o que já foi vendido.
- **Número do pedido:** é sorteado, nunca em sequência, e há limite de tentativas para ninguém achar pedidos no chute.
- **E-mail que não se perde:** ele é gravado junto com a mudança do pedido e tentado de novo se o envio falhar. Sem um servidor de e-mail, fica só no painel.
- **Conversa entre as partes:** o navegador só fala com o site, que repassa os pedidos ao servidor. Assim, o acesso do painel fica em um cookie que os scripts da página não leem.
- **Banco fechado:** nenhuma tabela fica aberta para a API pública do Supabase, e um teste avisa se alguma escapar.
- **Dado pessoal com prazo:** nome, contato, CPF e endereço são apagados 90 dias depois de um cancelamento e 5 anos depois de uma entrega.
- **Testes:** são 99 no servidor, contra um PostgreSQL de verdade, e 31 no site.
- **Acessibilidade:** quem prefere menos movimento no aparelho vê o site direto, sem a abertura e com o mesmo conteúdo. O site também funciona pelo teclado.
