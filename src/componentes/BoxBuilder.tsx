import { useRef, useState } from 'react';
import { TAMANHOS, cheios, quantos, subtotal } from '../lib/caixa-regras.ts';
import { useAviso, useCaixa } from '../lib/loja.ts';
import { link } from '../lib/rota.ts';
import { nomeDe, real, saborPor, sabores } from '../lib/sabores.ts';
import { Entra, Titulo } from './Entra.tsx';
import { Marca } from './Marca.tsx';
import { SeletorQuantidade } from './SeletorQuantidade.tsx';

const BOM_SABER = [
  ['Misture à vontade', 'Cada espaço aceita um sabor diferente, sem preço a mais.'],
  ['Três meses na gaveta', 'Fechada, em lugar seco e fresco. Não precisa de geladeira.'],
  ['A caixa fica guardada', 'Feche a página e volte depois: a sua escolha continua aqui.'],
  ['Pediu até as 14h, sai amanhã', 'Na van da manhã. Depois disso, com o entregador da noite.'],
] as const;
const PORQUE = { 6: 'Uma semana', 12: 'Duas semanas', 18: 'Para dividir' };
export const precoDe = (id: string) => saborPor(id)?.preco ?? 0;

export function BoxBuilder() {
  const { espacos, colocar, tirar, trocar, tamanho, completar, esvaziar } = useCaixa();
  const [aberto, setAberto] = useState<number | null>(null), [todos, setTodos] = useState(false), escolha = useRef<HTMLDialogElement>(null);
  const n = cheios(espacos), total = espacos.length, cheia = n === total, dentro = aberto === null ? null : espacos[aberto];
  const esvaziarComVolta = () => { esvaziar(); useAviso.getState().avisar('Caixa vazia.', { nome: 'Desfazer', fazer: () => useCaixa.setState({ espacos }) }); };
  const abrir = (i: number) => { setAberto(i); escolha.current?.showModal(); };
  const escolher = (id: string | null) => { if (aberto !== null) trocar(aberto, id); escolha.current?.close(); };
  return (
    <section id="minha-caixa" tabIndex={-1} aria-labelledby="t-caixa" className="cartao mt-3 bg-painel py-(--folga)">
      <div className="margem grid gap-10 lg:grid-cols-12 lg:gap-x-6">
        <div className="lg:col-span-7">
          <div className="lg:sticky lg:top-(--topo)">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
            <Titulo id="t-caixa" linhas={['Monte a', 'sua caixa']} />
            <Entra i={2}><p className="max-w-[34ch] text-lead leading-snug">Toque em um espaço para escolher o sabor, ou deixe a gente completar com um mix.</p></Entra>
          </div>
          <Entra>
            <div className="rounded-(--rm) bg-tinta p-[clamp(0.6rem,1.4vw,1.25rem)] pb-0!">
              <ol className={`caixa-espacos grid grid-cols-2 gap-[clamp(0.35rem,0.7vw,0.6rem)] ${total > 6 ? 'md:grid-cols-3' : ''}`} aria-label={`Caixa com ${total} espaços`}>
                {espacos.map((id, i) => {
                  const s = saborPor(id);
                  return (
                    <li key={i}>
                      <button type="button" className="espaco text-fundo" onClick={() => abrir(i)} aria-label={s ? `Espaço ${i + 1}: ${nomeDe(s)}. Trocar ou tirar` : `Espaço ${i + 1}: vazio. Escolher sabor`}>
                        {s ? <img key={s.id} src={`/img/${s.foto}-deitada.webp`} alt="" style={{ animationDelay: `${(i % 6) * 0.03}s` }} /> : <i aria-hidden />}
                      </button>
                    </li>
                  );
                })}
              </ol>
              <div className="flex items-center justify-between py-3.5 text-fundo">
                <Marca className="text-[2rem] md:text-[2.25rem]" />
                <p className="numero font-semibold" aria-live="polite">{cheia ? `Caixa completa, ${total} barras` : `${n} de ${total} barras`}</p>
              </div>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-[1fr_2fr]">
              <div className="rounded-(--rm) bg-fundo/70 p-4 md:px-6">
                <output className="numero block font-titulo text-[clamp(2.25rem,min(3vw,5.4svh),3.25rem)] leading-none font-extrabold">{espacos.reduce((g, id) => g + (saborPor(id)?.proteina ?? 0), 0)} g</output>
                <p className="mt-1 leading-tight">de proteína na caixa</p>
              </div>
              <div className="flex flex-col justify-between gap-2 rounded-(--rm) bg-fundo/70 p-4 md:px-6">
                <div className="flex h-8 gap-1 overflow-hidden rounded-full" aria-hidden>
                  {sabores.filter((s) => (n ? espacos.includes(s.id) : s.disponivel)).map((s) => <span key={s.id} className="min-w-0 origin-left transition-[flex-grow] duration-700 ease-corte" style={{ background: `color-mix(in oklab, ${s.corFundo} 82%, var(--color-tinta))`, flexGrow: n ? quantos(espacos, s.id) : 1, opacity: n ? 1 : 0.35 }} />)}
                </div>
                {n > 0
                  ? <button type="button" className="texto-link min-h-11 self-start" onClick={esvaziarComVolta}>Esvaziar a caixa</button>
                  : <p className="leading-tight">O seu mix aparece aqui.</p>}
              </div>
            </div>
          </Entra>
          </div>
        </div>

        <div className="lg:col-span-5 lg:pl-[2vw]">
          <Entra>
            <fieldset>
              <legend className="font-titulo text-[1.5rem] leading-none font-extrabold">Quantas barras?</legend>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {TAMANHOS.map((t) => (
                  <label key={t} className="flex cursor-pointer flex-col rounded-[1.25rem] bg-fundo/70 px-5 py-3 transition-colors has-checked:bg-tinta has-checked:text-fundo has-focus-visible:outline-3 has-focus-visible:outline-offset-3 hover:not-has-checked:bg-fundo">
                    <input type="radio" name="tamanho" className="sr-only" checked={total === t} onChange={() => tamanho(t)} />
                    <span className="numero font-titulo text-[2rem] leading-none font-extrabold">{t}</span>
                    <span className="text-mini leading-tight">{PORQUE[t]}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </Entra>

          <ul className="mt-4 space-y-1.5">
            {sabores.filter((s, i) => todos || i < 6 || espacos.includes(s.id)).map((s, i) => {
              const q = quantos(espacos, s.id), sub = saborPor(s.substituto);
              return (
                <li key={s.id}>
                  <Entra i={i % 6} y={16} className="flex min-h-[clamp(3.5rem,6.8svh,4.5rem)] items-center gap-4 rounded-[1.25rem] bg-fundo py-1.5 pr-2.5 pl-1.5">
                    <span className="grid h-[clamp(2.8rem,5.4svh,3.75rem)] w-14 shrink-0 place-items-center rounded-[0.95rem]" style={{ background: s.corFundo }}><img src={`/img/${s.foto}-embalagem.webp`} alt="" className="h-[clamp(2.5rem,4.9svh,3.4rem)] w-auto" loading="lazy" /></span>
                    <span className="min-w-0 flex-1 leading-tight"><strong className="block">{nomeDe(s)}</strong><span className="numero text-suave">{s.disponivel ? `${real(s.preco)} cada` : 'Esgotado'}</span></span>
                    {s.disponivel
                      ? <SeletorQuantidade valor={q} rotulo={`Barras de ${nomeDe(s)}`} mudar={(v) => (v > q ? colocar(s.id) : tirar(s.id))} podeSomar={n < 18} />
                      : sub && <button type="button" className="texto-link min-h-12 text-right leading-tight max-sm:max-w-28" onClick={() => colocar(sub.id)}>Pôr {nomeDe(sub)}</button>}
                  </Entra>
                </li>
              );
            })}
          </ul>
          <button type="button" className="botao botao-claro mt-1.5 min-h-12! w-full [--b:var(--color-fundo)]" aria-expanded={todos} onClick={() => setTodos(!todos)}>{todos ? 'Mostrar menos' : `Ver os ${sabores.length} sabores`}</button>

          <Entra className="mt-4">
            <div className="flex items-baseline justify-between">
              <span className="font-bold">Subtotal</span>
              <output className="numero font-titulo text-[2.5rem] leading-none font-extrabold">{real(subtotal(espacos, precoDe))}</output>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <button type="button" className="botao [--b:var(--color-fundo)] [--b2:#fff] [--t:var(--color-tinta)]" disabled={cheia} onClick={completar}>Completar com um mix</button>
              <a {...link('/entrega')} className="botao">Escolher a entrega</a>
            </div>
          </Entra>
        </div>
      </div>

      <ul className="margem mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {BOM_SABER.map(([t, d], i) => (
          <li key={t}><Entra i={i} className="flex h-full gap-4 rounded-(--rm) bg-fundo p-5"><span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-azul text-fundo"><svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><path d="M4 13l5.5 5.5L20 6" /></svg></span><div><h3 className="text-[1.125rem] leading-snug font-bold">{t}</h3><p className="mt-1 leading-snug">{d}</p></div></Entra></li>
        ))}
      </ul>

      <dialog ref={escolha} aria-labelledby="t-escolha" onClose={() => setAberto(null)} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        <div className="p-6 pt-0 md:p-8 md:pt-0">
          <div className="sticky top-0 z-[1] -mx-2 flex items-start justify-between gap-6 bg-fundo px-2 pt-6 pb-4 md:pt-8">
            <h3 id="t-escolha" className="titulo text-sub">{dentro ? 'Trocar esta barra' : 'Qual sabor entra aqui?'}</h3>
            <button type="button" className="texto-link -mt-1 min-h-11" onClick={() => escolha.current?.close()}>Fechar</button>
          </div>
          <div className="mt-1 grid grid-cols-5 gap-2 max-sm:grid-cols-3">
            {sabores.map((s) => (
              <button key={s.id} type="button" disabled={!s.disponivel} onClick={() => escolher(s.id)} className="group flex flex-col items-center gap-3 rounded-[1.25rem] px-2 pt-4 pb-3 text-center leading-tight outline-offset-2 disabled:opacity-55" style={{ background: s.corFundo }}>
                <img src={`/img/${s.foto}-embalagem.webp`} alt="" className="h-28 w-auto transition-transform duration-500 ease-corte group-enabled:group-hover:-translate-y-2 sm:h-36" />
                <span className="font-bold">{nomeDe(s)}{!s.disponivel && <span className="block font-medium">Esgotado</span>}</span>
              </button>
            ))}
          </div>
          {dentro && <button type="button" className="botao botao-claro mt-5 w-full" onClick={() => escolher(null)}>Tirar da caixa</button>}
        </div>
      </dialog>
    </section>
  );
}
