import { type MotionValue, motion, useMotionValueEvent, useTransform } from 'motion/react';
import { type CSSProperties, useState } from 'react';

/** O que aparece na foto. `x` e `y` são a ponta do alfinete, em % da imagem; `largo` troca o lugar nas telas largas, que mostram a barra até a borda direita; `desvio` empurra o nome para o lado no celular, para não tampar a ponta do vizinho. */
const PARTES: { nome: string; texto: string; x: number; y: number; largo?: [number, number]; haste?: number; desvio?: number }[] = [
  { nome: 'Capa de iogurte', texto: 'Fina, só para dar o estalo.', x: 57, y: 17.4, haste: 0.35, desvio: -68 },
  { nome: 'Mirtilo inteiro', texto: 'A fruta entra inteira, nunca em essência.', x: 63.5, y: 32, largo: [83.5, 71], desvio: -22 },
  { nome: 'Geleia de mirtilo', texto: 'Mirtilo e tâmara, sem mais nada.', x: 48.5, y: 44.5, desvio: -62 },
  { nome: 'Crocante de proteína', texto: 'Proteína de ervilha, 20 g por barra.', x: 61.7, y: 54, desvio: -38 },
  { nome: 'Aveia em flocos', texto: 'Tostada antes de entrar na massa.', x: 57, y: 73, largo: [82.4, 21], desvio: -64 },
];
/** Em que ponto da rolagem o lado de dentro já está todo aberto. É quando os alfinetes caem. */
export const ABERTO = 0.63;

/** O lado de dentro da barra. Com `abre`, aparece entre as duas metades conforme a página rola; sem ele, é uma tela comum. */
export function PorDentro({ abre, progresso }: { abre?: MotionValue<number>; progresso?: MotionValue<number> }) {
  return abre && progresso ? <Rolando abre={abre} progresso={progresso} /> : <div className="dentro"><Conteudo fincados /></div>;
}

function Rolando({ abre, progresso }: { abre: MotionValue<number>; progresso: MotionValue<number> }) {
  const [fincados, setFincados] = useState(false);
  useMotionValueEvent(progresso, 'change', (p) => setFincados(p > ABERTO - 0.05));
  const clipPath = useTransform(abre, (v) => `inset(0% ${50 - v * 50}% 0% ${50 - v * 50}%)`);
  const visibility = useTransform(abre, (v) => (v > 0.001 ? 'visible' : 'hidden'));
  const escala = useTransform(progresso, [0.25, ABERTO], [1.22, 1]);
  return <motion.div className="dentro" style={{ clipPath, visibility }}><Conteudo fincados={fincados} escala={escala} /></motion.div>;
}

function Conteudo({ fincados, escala }: { fincados: boolean; escala?: MotionValue<number> }) {
  /** O ingrediente sob o mouse, no alfinete ou na lista: um acende o outro. */
  const [alvo, setAlvo] = useState(-1);
  const aponta = (i: number) => ({ onPointerEnter: () => setAlvo(i), onPointerLeave: () => setAlvo(-1) });
  return (
    <>
      <motion.div className="dentro-foto" style={{ scale: escala, transformOrigin: '66% 50%' }}>
        <img src="/img/macro.webp" width={1536} height={864} alt="Barra de Mirtilo Aveia cortada ao meio, com mirtilos inteiros, geleia e aveia à mostra" />
        <div aria-hidden className="alfinetes" data-fincados={fincados}>
          {PARTES.map((p, i) => (
            <span key={p.nome} className="alfinete" data-alvo={i === alvo} {...aponta(i)}
              style={{ '--i': i, '--x': `${p.x}%`, '--y': `${p.y}%`, '--xl': `${p.largo?.[0] ?? p.x}%`, '--yl': `${p.largo?.[1] ?? p.y}%`, '--k': p.haste ?? 1, '--d': `${p.desvio ?? -50}%` } as CSSProperties}>
              <b>{p.nome}</b>
            </span>
          ))}
        </div>
      </motion.div>
      <div className="dentro-texto margem">
        <h2 className="titulo text-[clamp(2.25rem,min(4.2vw,8.6svh),5rem)] deitada:max-w-[34vw]">Abra e veja o que tem dentro</h2>
        <ul className="mt-[1.6svh] deitada:mt-[4.5svh] deitada:max-w-[30vw]">
          {PARTES.map((p, i) => (
            <li key={p.nome} className="dentro-parte" data-apagada={alvo >= 0 && i !== alvo} {...aponta(i)}>
              <span className="block font-titulo text-[clamp(1.2rem,min(1.6vw,3.2svh),1.75rem)] leading-tight font-bold">{p.nome}</span>
              <span className="block text-noite-suave max-[800px]:text-[0.9375rem] max-[800px]:leading-snug">{p.texto}</span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
