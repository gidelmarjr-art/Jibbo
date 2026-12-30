import { useState } from 'react';
import { link } from '../lib/rota.ts';
import { Entra, Titulo } from './Entra.tsx';

const DUVIDAS = [
  ['Como guardo as barras?', 'Em lugar seco e fresco, por até três meses, sem geladeira. Depois de aberta, coma no mesmo dia.'],
  ['De onde vem a proteína?', 'De ervilha. São 20 g em cada barra de 60 g, em todos os sabores.'],
  ['Tem opção sem leite ou vegana?', 'Ainda não. Todas levam leite, e a Mel Baunilha e a Pão de Mel levam mel. A lista completa de cada sabor fica no rótulo, aqui na página.'],
  ['Quem tem doença celíaca pode comer?', 'Não é indicado. Todas levam aveia e podem conter trigo, porque dividem a mesma bancada.'],
  ['Quantas posso comer por dia?', 'Pense nela como lanche: uma, às vezes duas. A barra completa o dia, mas não substitui uma refeição.'],
  ['Posso misturar sabores?', 'Pode, e também pode repetir. A caixa leva 4, 6, 8, 12 ou 16 barras: uma de cada, várias iguais ou toda de um sabor só.'],
  ['Até que horas peço para receber amanhã?', 'Até as 14h, com a van da manhã. Depois disso, o entregador da noite ainda atende. No domingo, no Natal e no Ano-Novo o forno descansa e a entrega volta no dia seguinte.'],
  ['Entregam fora de São Paulo?', 'Sim, no Brasil todo, com transportadora. Escreva o CEP no carrinho para ver o preço e o prazo.'],
  ['Como posso pagar?', 'Com Pix, com cartão em até 3 vezes sem juros ou, onde a nossa van chega, na entrega: maquininha ou dinheiro.'],
  ['Onde vejo o meu pedido?', 'Em Acompanhar pedido, no fim da página, com o número e o e-mail da compra. Até a separação começar, dá para cancelar por lá.'],
  ['E se um sabor acabar?', 'Ele aparece como esgotado, com a sugestão do sabor mais parecido para pôr no lugar.'],
] as const;

export function Duvidas() {
  const [aberta, setAberta] = useState(0);
  return (
    <section id="duvidas" tabIndex={-1} aria-labelledby="t-duvidas" className="margem grid gap-10 bg-fundo py-(--folga) lg:grid-cols-12 lg:gap-x-6">
      <div className="lg:col-span-5">
        <div className="lg:sticky lg:top-28">
          <Titulo id="t-duvidas" linhas={['Dúvidas', 'comuns']} />
          <Entra i={2}><p className="mt-6 max-w-[32ch] text-lead leading-snug">São as perguntas que mais chegam. Ingredientes e alérgenos de cada sabor ficam no rótulo.</p></Entra>
          <Entra i={3}><a {...link('/nutricao')} className="botao botao-claro mt-6">Ver o rótulo</a></Entra>
        </div>
      </div>
      <ul className="space-y-1.5 lg:col-span-7">
        {DUVIDAS.map(([p, r], i) => {
          const sim = i === aberta;
          return (
            <li key={p}>
              <Entra i={i % 5} y={16} className={`rounded-(--rm) transition-colors duration-300 ${sim ? 'bg-ceu' : 'bg-painel hover:bg-[#dfe6f1]'}`}>
                <h3><button type="button" id={`p-${i}`} aria-expanded={sim} aria-controls={`r-${i}`} onClick={() => setAberta(sim ? -1 : i)} className="flex w-full items-center justify-between gap-5 rounded-(--rm) px-6 py-[clamp(0.55rem,1.05svh,1rem)] text-left text-[1.0938rem] max-lg:py-4 leading-snug font-bold">
                  {p}<span aria-hidden className={`mais ${sim ? 'aberto' : ''}`} />
                </button></h3>
                <div id={`r-${i}`} role="region" aria-labelledby={`p-${i}`} inert={!sim} className={`grid transition-[grid-template-rows] duration-500 ease-corte ${sim ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}><p className="overflow-hidden"><span className="block max-w-[54ch] px-6 pb-5">{r}</span></p></div>
              </Entra>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
