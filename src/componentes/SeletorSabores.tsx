import { useEffect, useRef } from 'react';
import { andarSabor, irParaSabor, semMovimento } from '../lib/rota.ts';
import { nomeDe, sabores } from '../lib/sabores.ts';
import { useVitrine } from '../lib/loja.ts';

const seta = 'grid size-12 shrink-0 place-items-center rounded-full bg-tinta text-fundo transition-transform active:scale-95';
export const Seta = ({ para }: { para: 'esq' | 'dir' }) => (
  <svg viewBox="0 0 24 24" className={`size-5 ${para === 'esq' ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3 12h17M13 5l7 7-7 7" /></svg>
);

const dois = (v: number) => String(v).padStart(2, '0');

export function Contador({ className = '' }: { className?: string }) {
  const id = useVitrine((s) => s.id), i = sabores.findIndex((s) => s.id === id);
  return <p className={`numero font-titulo text-[1.75rem] leading-none font-extrabold ${className}`}><span className="sr-only">Sabor {i + 1} de {sabores.length}</span><span aria-hidden>{dois(i + 1)}/{dois(sabores.length)}</span></p>;
}

/** A fita das embalagens: cabem umas cinco, e a que está na tela fica sempre no meio. */
export function SeletorSabores() {
  const id = useVitrine((s) => s.id), fita = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const f = fita.current!, b = f.querySelector<HTMLElement>('[aria-pressed="true"]')!;
    f.scrollTo({ left: b.offsetLeft + b.offsetWidth / 2 - f.clientWidth / 2, behavior: semMovimento() ? 'instant' : 'smooth' });
  }, [id]);
  return (
    <div className="flex items-end justify-between gap-3 md:justify-end md:gap-5" role="group" aria-label="Escolha o sabor">
      <Contador className="mr-1 pb-2.5 max-md:hidden" />
      <button type="button" className={seta} onClick={() => andarSabor(-1)} aria-label="Sabor anterior"><Seta para="esq" /></button>
      <div ref={fita} className="fita" onTouchStart={(e) => e.stopPropagation()} onTouchEnd={(e) => e.stopPropagation()}>
        {sabores.map((s) => (
          <button key={s.id} type="button" className="mini" aria-pressed={s.id === id} aria-label={nomeDe(s)} onClick={() => irParaSabor(s.id)}><img src={`/img/${s.foto}-embalagem.webp`} alt="" width={272} height={1000} /></button>
        ))}
      </div>
      <button type="button" className={seta} onClick={() => andarSabor(1)} aria-label="Próximo sabor"><Seta para="dir" /></button>
    </div>
  );
}
