import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef } from 'react';
import { useVitrine } from '../lib/loja.ts';
import { porcentoVD } from '../lib/proteina.ts';
import { escolherBarra, link } from '../lib/rota.ts';
import { nomeDe, saborPor, sabores } from '../lib/sabores.ts';
import { Entra, Titulo } from './Entra.tsx';

const PESO = 60;
const um = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
const LINHAS = [
  ['Energia', 'kcal', 'kcal', 'kcal'],
  ['Proteína', 'proteina', 'g', 'proteina'],
  ['Carboidratos', 'carbo', 'g', 'carbo'],
  ['Açúcares', 'acucar', 'g', null],
  ['Fibras', 'fibra', 'g', 'fibra'],
  ['Gorduras', 'gordura', 'g', 'gordura'],
  ['Sódio', 'sodio', 'mg', 'sodio'],
] as const;

const CAMADAS = [['Capa', 'capa'], ['Massa', 'massa'], ['Por cima', 'porCima'], ['Vai bem com', 'combina']] as const;
const PARTIDA = [['splash', { opacity: 0, scale: 0.4 }], ['esq', { opacity: 0, x: '-45%' }], ['dir', { opacity: 0, x: '45%' }]] as const;

/** A barra escolhida, partida e por escrito. No rótulo em tamanho de ler, a faixa de cor de cada linha é a parte do dia que ela cobre. */
export function Nutricao() {
  const id = useVitrine((v) => v.id), s = saborPor(id)!, fileira = useRef<HTMLDivElement>(null);
  // no celular a fileira rola de lado: a pílula escolhida fica sempre à vista
  useEffect(() => { const f = fileira.current!, b = f.querySelector<HTMLElement>('[aria-pressed="true"]')!; f.scrollTo({ left: b.offsetLeft - f.offsetLeft + b.offsetWidth / 2 - f.clientWidth / 2, behavior: 'smooth' }); }, [id]);
  return (
    <section id="nutricao" tabIndex={-1} aria-labelledby="t-nutricao" className="cartao mb-3 bg-painel py-(--folga)">
      <div className="grid items-end gap-y-6 lg:gap-y-4 lg:grid-cols-12 lg:gap-x-3 lg:px-[calc(var(--m)-var(--borda))]">
        <Titulo id="t-nutricao" linhas={['O rótulo por inteiro']} className="max-lg:px-[calc(var(--m)-var(--borda))] lg:col-span-7" />
        <Entra i={2} className="max-lg:px-[calc(var(--m)-var(--borda))] lg:col-span-5"><p className="max-w-[44ch] text-lead leading-snug lg:ml-auto">Escolha o sabor e veja tudo o que entra em uma barra de {PESO} g, do primeiro ingrediente ao sal.</p></Entra>
      <div ref={fileira} className="fileira-pilulas max-lg:px-[calc(var(--m)-var(--borda))] lg:col-span-12" role="group" aria-label="Sabor do rótulo">
        {sabores.map((x) => <button key={x.id} type="button" aria-pressed={x.id === id} onClick={() => escolherBarra(x.id, 'nutricao')} className="pilula"><i aria-hidden style={{ background: x.corFundo }} />{nomeDe(x)}</button>)}
      </div>
      </div>
      <div className="margem mt-6 grid gap-3 lg:mt-4 lg:grid-cols-12">
        <div className="flex flex-col overflow-hidden rounded-(--rm) p-6 transition-colors duration-700 md:p-7 lg:col-span-5" style={{ background: s.corFundo }}>
          <h3 className="titulo text-sub leading-none!">{nomeDe(s)}</h3>
          <div className="partida">
            <AnimatePresence initial={false}>
              <motion.div key={s.id} role="img" aria-label={`A barra ${nomeDe(s)} partida ao meio`} className="absolute inset-0" exit={{ opacity: 0, transition: { duration: 0.15 } }}>
                {PARTIDA.map(([lado, fora]) => <motion.img key={lado} src={`/img/${s.foto}-${lado}.webp`} alt="" className={`partida-${lado}`} initial={fora} animate={{ opacity: 1, scale: 1, x: '0%' }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }} />)}
              </motion.div>
            </AnimatePresence>
          </div>
          <dl className="mt-auto grid grid-cols-2 gap-x-6 gap-y-3 leading-snug">
            {CAMADAS.map(([n, campo]) => <div key={campo}><dt>{n}</dt><dd className="font-bold">{s[campo]}</dd></div>)}
          </dl>
        </div>
        <table className="rotulo numero lg:col-span-7">
          <caption className="sr-only">Informação nutricional da barra {nomeDe(s)}</caption>
          <thead><tr><th scope="col">Em cada porção</th><th scope="col">{PESO} g</th><th scope="col">100 g</th><th scope="col">% do dia</th></tr></thead>
          <tbody>
            {LINHAS.map(([nome, campo, un, vd]) => {
              const v = s[campo], p = vd ? porcentoVD(vd, v) : null;
              return (
                <tr key={campo}>
                  <th scope="row"><i aria-hidden style={{ width: `${p ?? 0}%`, background: s.corFundo }} /><span>{nome}</span></th>
                  <td>{um(v)} {un}</td><td>{campo === 'kcal' || campo === 'sodio' ? Math.round((v / PESO) * 100) : um((v / PESO) * 100)} {un}</td><td>{p === null ? 'sem meta' : `${p}%`}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="rounded-(--rm) bg-fundo p-6 lg:col-span-7">
          <h3 className="font-titulo text-[1.5rem] leading-tight font-extrabold">Ingredientes</h3>
          <p className="mt-2 max-w-[60ch]">{s.ingredientes}</p>
        </div>
        <div className="flex flex-col justify-between gap-3 rounded-(--rm) bg-tinta p-6 text-fundo lg:col-span-5">
          <div><h3 className="font-titulo text-[1.5rem] leading-tight font-extrabold">Alérgenos</h3><p className="mt-2">{s.alergenos}</p></div>
          <a {...link('/duvidas')} className="texto-link self-start">Tirar uma dúvida</a>
        </div>
      </div>
      <p className="margem mt-4 max-w-[120ch] text-mini text-suave">% do dia: valores de referência da Anvisa para uma dieta de 2.000 kcal. As suas necessidades podem ser maiores ou menores.</p>
    </section>
  );
}
