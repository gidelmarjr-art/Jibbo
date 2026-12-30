import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useRef } from 'react';
import { CORTE, METODOS } from '../lib/entrega.ts';
import { link } from '../lib/rota.ts';
import { nomeDe, real, sabores } from '../lib/sabores.ts';
import { Seta } from './SeletorSabores.tsx';

const SITE = [['Favoritos', '/favoritos'], ['Rótulo', '/nutricao'], ['Quanta proteína', '/calculadora'], ['Nossa história', '/nossa-historia'], ['Minha caixa', '/minha-caixa'], ['Entrega', '/entrega'], ['Dúvidas', '/duvidas']] as const;

/** A página termina ao contrário de como abriu: as duas metades da marca se juntam. */
export function Rodape() {
  const ref = useRef<HTMLDivElement>(null), reduz = useReducedMotion();
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start end', 'end end'] });
  const esq = useTransform(p, [0.15, 0.95], [reduz ? '0vw' : '-42vw', '0vw']), dir = useTransform(p, [0.15, 0.95], [reduz ? '0vw' : '42vw', '0vw']);
  const letras = 'block font-titulo text-[41vw] leading-[0.8] font-black tracking-[-0.01em] whitespace-nowrap', a = 'inline-block py-1.5 underline-offset-4 hover:underline', h = 'mb-2 font-titulo text-[1.5rem] font-extrabold';
  return (
    <footer className="overflow-hidden rounded-t-(--rg) bg-azul pt-[clamp(4.5rem,9vw,8rem)] text-fundo">
      <div className="margem flex flex-wrap items-end justify-between gap-8">
        <p className="titulo text-chamada">Parta uma hoje</p>
        <a {...link('/minha-caixa')} className="botao botao-branco">Montar a minha caixa <Seta para="dir" /></a>
      </div>
      <div className="margem mt-[clamp(3.5rem,7vw,6rem)] grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-5">
        <nav aria-label="Sabores" className="sm:col-span-2"><p className={h}>Sabores</p><ul className="columns-2 gap-x-6">{sabores.map((s) => <li key={s.id}><a {...link(`/sabores/${s.id}`)} className={a}>{nomeDe(s)}</a></li>)}</ul></nav>
        <nav aria-label="Rodapé"><p className={h}>O site</p><ul>{SITE.map(([n, c]) => <li key={c}><a {...link(c)} className={a}>{n}</a></li>)}</ul></nav>
        <div><p className={h}>Entrega</p>{METODOS.map((m) => <p key={m.id} className="numero mb-3 leading-snug">{m.nome}<br />{m.horario}, {real(m.preco)}</p>)}<p className="max-w-[26ch] leading-snug">Pedido até as {CORTE}h sai na van da manhã seguinte.</p></div>
        <div><p className={h}>Forno</p><p className="max-w-[26ch] leading-snug">Aceso de segunda a sábado. Fecha aos domingos, no Natal e no Ano-Novo.</p></div>
      </div>
      <div ref={ref} aria-hidden className="relative mt-[clamp(3rem,6vw,5rem)] flex justify-center text-fundo">
        <motion.span className={letras} style={{ x: esq, clipPath: 'inset(-10% 50% -10% -5%)' }}>JIBBO</motion.span>
        <motion.span className={`${letras} absolute`} style={{ x: dir, y: '3.2%', clipPath: 'inset(-10% -5% -10% 50.4%)' }}>JIBBO</motion.span>
      </div>
      <div className="margem flex flex-wrap items-center justify-between gap-x-10 gap-y-3 pt-7 pb-6">
        <p>© 2026 Jibbo. Loja de demonstração, com fotos geradas por IA.</p>
        <a {...link('/')} className={a}>Voltar ao topo</a>
      </div>
    </footer>
  );
}
