import { useState } from 'react';
import { TAMANHOS, type Tamanho, cheios, completar, vazia } from '../lib/caixa-regras.ts';
import { useCaixa } from '../lib/loja.ts';
import { ir, link } from '../lib/rota.ts';
import { sabores } from '../lib/sabores.ts';
import { Bandeja } from './Bandeja.tsx';
import { Marca } from './Marca.tsx';
import { Entra, Titulo } from './Entra.tsx';
import { PARA } from './PaginaCaixa.tsx';
import { Seta } from './SeletorSabores.tsx';

const BOM_SABER = [
  ['Repita à vontade', 'Misture sabores ou leve a caixa toda do seu preferido.'],
  ['Três meses na gaveta', 'Fechada, em lugar seco e fresco. Não precisa de geladeira.'],
  ['A caixa fica guardada', 'Feche a página e volte depois: a sua escolha continua aqui.'],
  ['Pediu até as 14h, sai amanhã', 'Na van da manhã. Depois disso, com o entregador da noite.'],
] as const;
/** Um sabor diferente em cada lugar, alternando as cores da lista. */
const ORDEM = [0, 6, 3, 11, 14, 8, 1, 5, 9, 12, 2, 13, 7, 10, 15, 4].map((i) => sabores[i]?.id).filter((x): x is string => Boolean(x));

/** Na página inicial, o convite: a caixa de exemplo muda de tamanho na hora. Quem já tem barras vê a própria caixa. */
export function ConviteCaixa() {
  const { espacos, tamanho } = useCaixa(), n = cheios(espacos), [t, setT] = useState<Tamanho>(12);
  return (
    <section aria-labelledby="t-convite" className="cartao mt-3 bg-painel py-(--folga)">
      <div className="margem grid items-center gap-x-[4vw] gap-y-8 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Titulo id="t-convite" linhas={['Faça a', 'sua caixa']} />
          {n > 0 ? <>
            <Entra i={2}><p className="mt-5 max-w-[34ch] text-lead leading-snug">A sua já tem {n} de {espacos.length} barras. Falta pouco para ela sair da nossa bancada.</p></Entra>
            <Entra i={3} className="mt-7"><a {...link('/minha-caixa')} className="botao">Continuar a minha caixa <Seta para="dir" /></a></Entra>
          </> : <>
            <Entra i={2}><p className="mt-5 max-w-[34ch] text-lead leading-snug">De 4 a 16 barras. Uma de cada, várias iguais ou a caixa toda de um sabor só.</p></Entra>
            <Entra i={3} className="mt-7 max-w-[27rem]">
              <fieldset>
                <legend className="flex w-full flex-wrap items-baseline justify-between gap-x-4"><span className="font-titulo text-[1.5rem] leading-tight font-extrabold">Quantas barras?</span><span aria-hidden className="text-mini whitespace-nowrap">{PARA[t]}</span></legend>
                <div className="escolha mt-2 [--fundo:var(--color-fundo)]">
                  {TAMANHOS.map((x) => <label key={x} className="numero font-titulo text-[1.75rem] leading-none font-extrabold"><input type="radio" name="tamanho-convite" className="sr-only" checked={x === t} onChange={() => setT(x)} aria-label={`${x} barras. ${PARA[x]}`} />{x}</label>)}
                </div>
              </fieldset>
              <a {...link('/minha-caixa')} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); tamanho(t); ir('/minha-caixa'); }} className="botao mt-4">Fazer uma caixa de {t} <Seta para="dir" /></a>
            </Entra>
          </>}
        </div>
        <Entra className="lg:col-span-8"><div className="convite-caixa"><Bandeja espacos={n > 0 ? espacos : completar(vazia(t), ORDEM)} dentro={<div className="tampa bg-azul text-fundo"><div className="tampa-foto" aria-hidden>{['splash', 'esq', 'dir'].map((p) => <img key={p} src={`/img/mirtilo-${p}.webp`} alt="" loading="lazy" />)}</div><div className="tampa-texto"><Marca className="tampa-marca" /><p className="leading-snug font-semibold">20 g de proteína em cada barra.</p></div></div>} /></div></Entra>
      </div>
      <ul className="margem mt-[clamp(1.75rem,4.5svh,3rem)] grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {BOM_SABER.map(([titulo, d], i) => (
          <li key={titulo}><Entra i={i} className="flex h-full gap-4 rounded-(--rm) bg-fundo p-5"><span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-azul text-fundo"><svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><path d="M4 13l5.5 5.5L20 6" /></svg></span><div><h3 className="text-[1.125rem] leading-snug font-bold">{titulo}</h3><p className="mt-1 leading-snug">{d}</p></div></Entra></li>
        ))}
      </ul>
    </section>
  );
}
