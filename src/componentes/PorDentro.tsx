import { type MotionValue, motion, useMotionValueEvent, useTransform } from 'motion/react';
import { useState } from 'react';

/** O que aparece na foto, e onde (em % da imagem). */
const PARTES = [
  { nome: 'Mirtilo inteiro', texto: 'A fruta entra inteira, nunca em essência.', x: 62.8, y: 25 },
  { nome: 'Geleia de mirtilo', texto: 'Mirtilo e tâmara, sem mais nada.', x: 49.6, y: 45.5 },
  { nome: 'Aveia em flocos', texto: 'Tostada antes de entrar na massa.', x: 59.6, y: 67 },
  { nome: 'Crocante de proteína', texto: 'Proteína de ervilha, 20 g por barra.', x: 61.7, y: 54 },
  { nome: 'Capa de iogurte', texto: 'Fina, só para dar o estalo.', x: 69, y: 6.5 },
];

/** O lado de dentro da barra. Com `abre`, aparece entre as duas metades conforme a página rola; sem ele, é uma tela comum. */
export function PorDentro({ abre, progresso }: { abre?: MotionValue<number>; progresso?: MotionValue<number> }) {
  return abre && progresso ? <Rolando abre={abre} progresso={progresso} /> : <div className="dentro"><Conteudo ativo={-1} /></div>;
}

function Rolando({ abre, progresso }: { abre: MotionValue<number>; progresso: MotionValue<number> }) {
  const [ativo, setAtivo] = useState(0);
  useMotionValueEvent(progresso, 'change', (p) => setAtivo(Math.max(0, Math.min(PARTES.length - 1, Math.floor(((p - 0.52) / 0.48) * PARTES.length)))));
  const clipPath = useTransform(abre, (v) => `inset(0% ${50 - v * 50}% 0% ${50 - v * 50}%)`);
  const visibility = useTransform(abre, (v) => (v > 0.001 ? 'visible' : 'hidden'));
  const escala = useTransform(progresso, [0.2, 0.52, 1], [1.25, 1.06, 1]);
  return <motion.div className="dentro" style={{ clipPath, visibility }}><Conteudo ativo={ativo} escala={escala} /></motion.div>;
}

function Conteudo({ ativo, escala }: { ativo: number; escala?: MotionValue<number> }) {
  return (
    <>
      <div className="dentro-foto">
        <motion.img src="/img/macro.webp" width={1536} height={864} alt="Barra de Mirtilo Aveia cortada ao meio, com mirtilos inteiros, geleia e aveia à mostra" style={{ scale: escala, transformOrigin: '66% 50%' }} />
        {PARTES.map((p, i) => <i key={p.nome} aria-hidden className="ponto" data-ativo={i === ativo} style={{ left: `${p.x}%`, top: `${p.y}%` }} />)}
      </div>
      <div className="margem absolute inset-0 flex flex-col justify-end pb-[5svh] deitada:justify-center deitada:pb-0">
        <h2 className="titulo text-[clamp(2.5rem,min(4.2vw,8.6svh),5rem)] deitada:max-w-[34vw]">Abra e veja o que tem dentro</h2>
        <ul className="mt-[3svh] deitada:mt-[5svh] deitada:max-w-[30vw]">
          {PARTES.map((p, i) => {
            const aceso = ativo < 0 || i === ativo;
            return (
              <li key={p.nome} className="py-[0.7svh]">
                <span className={`font-titulo text-[clamp(1.4rem,min(1.6vw,3.2svh),1.75rem)] leading-tight font-bold transition-colors duration-300 ${aceso ? 'text-fundo' : 'text-noite-suave'}`}>{p.nome}</span>
                <span className={`grid transition-[grid-template-rows,opacity] duration-500 ease-corte ${aceso ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}><span className="overflow-hidden">{p.texto}</span></span>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
