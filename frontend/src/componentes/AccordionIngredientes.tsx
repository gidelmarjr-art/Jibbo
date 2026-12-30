import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useId, useRef, useState } from 'react';
import { type Sabor, nomeDe } from '../lib/sabores.ts';

/** Abre para cima, por cima da cena: a tela não pula de tamanho. */
export function AccordionIngredientes({ sabor }: { sabor: Sabor }) {
  const [aberto, setAberto] = useState(false), id = useId(), raiz = useRef<HTMLDivElement>(null), botao = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: PointerEvent) => { if (!raiz.current?.contains(e.target as Node)) setAberto(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setAberto(false); botao.current?.focus(); } };
    const y0 = scrollY, rolou = () => { if (Math.abs(scrollY - y0) > innerHeight * 0.12) setAberto(false); };
    addEventListener('pointerdown', fora); addEventListener('keydown', esc); addEventListener('scroll', rolou, { passive: true });
    return () => { removeEventListener('pointerdown', fora); removeEventListener('keydown', esc); removeEventListener('scroll', rolou); };
  }, [aberto]);
  const fatos = [['Proteína', `${sabor.proteina} g`], ['Fibras', `${sabor.fibra} g`], ['Açúcares', `${sabor.acucar} g`], ['Energia', `${sabor.kcal} kcal`]];
  return (
    <div ref={raiz} className="relative">
      <button ref={botao} type="button" aria-expanded={aberto} aria-controls={id} onClick={() => setAberto(!aberto)} className="flex min-h-11 items-center gap-3 font-bold">
        <span className="texto-link">Ingredientes e alérgenos</span>
        <span aria-hidden className={`text-xl leading-none transition-transform duration-300 ${aberto ? 'rotate-45' : ''}`}>+</span>
      </button>
      <AnimatePresence>
        {aberto && (
          <motion.div id={id} role="region" aria-label={`Ingredientes de ${nomeDe(sabor)}`} className="absolute bottom-full left-0 z-10 w-[min(29rem,calc(100vw-2*var(--m)))] rounded-(--rm) bg-fundo p-6 text-mini leading-normal"
            initial={{ clipPath: 'inset(100% 0 0 0 round 1.5rem)' }} animate={{ clipPath: 'inset(0% 0 0 0 round 1.5rem)' }} exit={{ clipPath: 'inset(100% 0 0 0 round 1.5rem)' }} transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}>
            <p>{sabor.ingredientes}</p>
            <p className="mt-3 font-bold">{sabor.alergenos}</p>
            <dl className="mt-5 flex justify-between gap-3 whitespace-nowrap">
              {fatos.map(([n, v]) => <div key={n}><dt className="text-suave">{n}</dt><dd className="numero font-titulo text-2xl font-extrabold">{v}</dd></div>)}
            </dl>
            <p className="mt-3 text-suave">Valores por barra de 60 g.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
