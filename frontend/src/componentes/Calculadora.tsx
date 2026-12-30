import { type CSSProperties, useState } from 'react';
import { PESO, ROTINAS, type Rotina, proteinaPorDia } from '../lib/proteina.ts';
import { link } from '../lib/rota.ts';
import { Entra, Titulo } from './Entra.tsx';
import { Seta } from './SeletorSabores.tsx';

/** Quanto de proteína a pessoa precisa por dia, e a parte que uma barra cobre. */
export function Calculadora() {
  const [peso, setPeso] = useState(70), [rotina, setRotina] = useState<Rotina>('media');
  const { de, ate, cobre } = proteinaPorDia(peso, rotina);
  return (
    <section id="calculadora" tabIndex={-1} aria-labelledby="t-calculadora" className="margem grid items-center gap-10 bg-fundo py-(--folga) lg:grid-cols-12 lg:gap-x-6">
      <div className="lg:col-span-5">
        <Titulo id="t-calculadora" linhas={['Quanta proteína', 'por dia?']} className="text-[clamp(2.75rem,min(1.2rem+2.9vw,8svh),4.5rem)]! lg:whitespace-nowrap" />
        <Entra i={2}><p className="mt-6 max-w-[34ch] text-lead leading-snug">Depende do seu peso e do quanto você treina. Faça a conta e veja quanto uma barra ajuda.</p></Entra>
        <Entra i={3}><p className="mt-5 max-w-[46ch] text-suave">Conta geral para adultos saudáveis. Gestantes, menores de 18 anos e quem tem problema nos rins seguem a orientação de um profissional.</p></Entra>
      </div>
      <Entra className="lg:col-span-7 lg:pl-[3vw]">
        <div className="rounded-(--rg) bg-ceu p-5 md:p-[clamp(1.5rem,3.4svh,2.25rem)]">
          <div className="flex items-baseline justify-between gap-4">
            <label htmlFor="peso" className="font-titulo text-[1.5rem] font-extrabold">Seu peso</label>
            <output htmlFor="peso" className="numero font-titulo text-[2.25rem] leading-none font-extrabold">{peso} kg</output>
          </div>
          <input id="peso" type="range" min={PESO.min} max={PESO.max} value={peso} onChange={(e) => setPeso(+e.target.value)} className="regua" style={{ '--p': `${((peso - PESO.min) / (PESO.max - PESO.min)) * 100}%` } as CSSProperties} />
          <fieldset className="mt-[min(1.5rem,2.6svh)]">
            <legend className="font-titulo text-[1.5rem] font-extrabold">Treinos na semana</legend>
            <div className="mt-3 grid gap-2 md:grid-cols-3">
              {ROTINAS.map((r) => (
                <label key={r.id} className="flex min-h-12 cursor-pointer items-center justify-center rounded-full bg-fundo/60 px-4 py-2 text-center leading-tight font-bold transition-colors has-checked:bg-tinta has-checked:text-fundo has-focus-visible:outline-3 has-focus-visible:outline-offset-3 hover:not-has-checked:bg-fundo">
                  <input type="radio" name="rotina" className="sr-only" checked={rotina === r.id} onChange={() => setRotina(r.id)} />{r.nome}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="mt-[min(1.5rem,2.6svh)] rounded-(--rm) bg-fundo p-5 md:p-6" aria-live="polite">
            <p className="numero"><strong className="font-titulo text-[clamp(2.75rem,min(4.4vw,7.6svh),4.25rem)] leading-none font-extrabold">{de} a {ate} g</strong> <span className="font-semibold">por dia</span></p>
            <div aria-hidden className="relative mt-3 h-11 overflow-hidden rounded-full bg-painel"><img src="/img/mirtilo-deitada.webp" alt="" className="h-full rounded-full object-cover transition-[width] duration-700 ease-corte" style={{ width: `${cobre}%` }} /></div>
            <p className="numero mt-3 leading-snug">Uma barra cobre 20 g, perto de <strong>{cobre}%</strong> do seu dia. O resto vem do prato.</p>
          </div>
          <a {...link('/minha-caixa')} className="botao mt-4 w-full">Montar a minha caixa <Seta para="dir" /></a>
        </div>
      </Entra>
    </section>
  );
}
