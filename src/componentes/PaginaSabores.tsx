import { type CSSProperties } from 'react';
import { useCaixa, useVitrine } from '../lib/loja.ts';
import { escolherBarra, link, usePagina } from '../lib/rota.ts';
import { QuantosSabores, nomeDe, real, saborPor, sabores } from '../lib/sabores.ts';
import { voarParaCaixa } from '../lib/voo.ts';
import { Entra, Titulo } from './Entra.tsx';
import { Nutricao } from './Nutricao.tsx';

const META = Math.ceil(sabores.length / 2), FILEIRAS = [sabores.slice(0, META), sabores.slice(META)];

/** A página das barras: o leque se desfaz em colunas, a coluna em foco conta o que é, e o rótulo dela vem embaixo. */
export function PaginaSabores() {
  const ativa = useVitrine((s) => s.id), focar = useVitrine((s) => s.ir), colocar = useCaixa((s) => s.colocar), voando = usePagina((s) => s.voando);
  return (
    <>
      <section id="sabores" tabIndex={-1} aria-labelledby="t-prateleira" data-voando={voando || undefined} className="bg-fundo pt-(--topo) pb-(--folga)">
        <div className="margem flex flex-wrap items-end justify-between gap-x-10 gap-y-3 pb-5">
          <Titulo nivel={1} id="t-prateleira" linhas={[`${QuantosSabores}, lado a lado`]} className="text-[min(12vw,clamp(2.5rem,min(1.6rem+2.6vw,7.6svh),4.25rem))]!" />
          <Entra i={2} y={16}><p className="max-w-[38ch] text-lead leading-snug">Escolha uma barra para ver do que ela é feita. O rótulo completo vem logo abaixo.</p></Entra>
        </div>
        {FILEIRAS.map((fileira, f) => <div key={f} className="colunas">
          {fileira.map((s, i) => {
            const aberta = s.id === ativa, sub = saborPor(s.substituto);
            return (
              // o mouse parado não escolhe: quando as colunas se mexem embaixo dele, o navegador também avisa
              <article key={s.id} className="coluna" data-ativa={aberta} style={{ background: s.corFundo, '--i': f * META + i } as CSSProperties} onPointerMove={(e) => { if (!voando && e.pointerType === 'mouse' && (e.movementX || e.movementY)) focar(s.id); }}>
                <button type="button" className="absolute inset-0 z-[1] w-full rounded-(--rm) text-left outline-offset-[-8px]" aria-expanded={aberta} onClick={() => escolherBarra(s.id, 'sabores')}>
                  <span className={`titulo absolute left-6 text-[2rem] leading-none! transition-[top,translate] duration-500 ease-corte lg:hidden ${aberta ? 'top-7' : 'top-1/2 -translate-y-1/2'}`}>{s.nome[0]}<br />{s.nome[1]}</span>
                  <span className="sr-only max-lg:hidden">{nomeDe(s)}</span>
                </button>
                <img className="coluna-foto" data-barra={s.id} src={`/img/${s.foto}-embalagem.webp`} width={272} height={1000} alt={`Embalagem da barra ${nomeDe(s)}`} />
                <div className="coluna-texto z-[2]" inert={!aberta}>
                  <h2 className="titulo text-sub leading-none! max-lg:hidden">{nomeDe(s)}</h2>
                  <p className="leading-snug font-medium lg:mt-2"><span className="max-xl:hidden">{s.descricao}</span><span className="xl:hidden">{s.resumo}</span></p>
                  <dl className="numero mt-4 grid grid-cols-2 gap-x-4 gap-y-2 lg:grid-cols-4 lg:max-xl:gap-x-2">
                    {[['Proteína', `${s.proteina} g`], ['Fibras', `${s.fibra} g`], ['Açúcares', `${s.acucar} g`], ['Energia', `${s.kcal} kcal`]].map(([n, v]) => <div key={n} className="flex flex-col-reverse leading-tight"><dt className="text-mini">{n}</dt><dd className="font-titulo text-[1.5rem] leading-none font-extrabold whitespace-nowrap lg:max-xl:text-[1.25rem]">{v}</dd></div>)}
                  </dl>
                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1">
                    {s.disponivel
                      ? <button type="button" className="botao min-h-12! gap-3! px-5! max-lg:w-full" onClick={(e) => { colocar(s.id, 1); voarParaCaixa(e.currentTarget, s.foto); }}>Colocar na caixa <span className="numero max-lg:hidden">{real(s.preco)}</span></button>
                      : sub && <button type="button" className="botao min-h-12! px-5! max-lg:w-full" onClick={() => escolherBarra(sub.id, 'sabores')}>Esgotado. Ver {nomeDe(sub)}</button>}
                    <a {...link(`/nutricao/${s.id}`)} className="texto-link inline-flex min-h-11 items-center">Ver o rótulo</a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>)}
      </section>
      <Nutricao />
    </>
  );
}
