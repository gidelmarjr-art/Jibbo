import { AnimatePresence, motion } from 'motion/react';
import type { CSSProperties, ReactNode, Ref } from 'react';
import { type Espacos, cheios } from '../lib/caixa-regras.ts';
import { nomeDe, saborPor } from '../lib/sabores.ts';
import { Marca } from './Marca.tsx';

type Props = { espacos: Espacos; /** Sem isto, a caixa é só uma vitrine. */ tocar?: (i: number) => void; lugares?: Ref<HTMLOListElement>; fechada?: boolean; /** O lado de dentro da tampa. */ dentro?: ReactNode; /** O lado de fora, quando ela fecha. */ fora?: ReactNode };
const suave = { layout: { duration: 0.55, ease: [0.16, 1, 0.3, 1] as const } };

/** A caixa aberta, vista de cima, com a tampa presa na beirada de trás. A barra tem sempre o mesmo tamanho: quem cresce é a caixa. */
export function Bandeja({ espacos, tocar, lugares, fechada = false, dentro, fora }: Props) {
  const total = espacos.length, n = cheios(espacos), colunas = Math.min(4, total / 2);
  return (
    <div className="bandeja-lugar"><div className="bandeja-conjunto" data-fechada={fechada || undefined} style={{ '--colunas': colunas, '--linhas': total / colunas } as CSSProperties}>
      {/* fechar é uma dobra em dois tempos: o lado de dentro sobe até ficar de perfil, e daí desce o lado de fora */}
      <motion.div layout transition={{ ...suave, duration: 0.26, delay: fechada ? 0 : 0.3, ease: fechada ? [0.6, 0, 0.9, 0.5] : [0.16, 1, 0.3, 1] }} className="tampa-dentro" animate={{ rotateX: fechada ? -90 : 0 }} initial={false} style={{ transformPerspective: 1400, originY: 1, borderRadius: '28px 28px 0 0' }}>{dentro}</motion.div>
      <motion.div layout transition={suave} className="bandeja" style={{ borderRadius: '0 0 28px 28px' }}>
        <ol ref={lugares} className="bandeja-espacos" aria-label={`Caixa com ${total} espaços`} inert={fechada}>
          {espacos.map((id, i) => {
            const s = saborPor(id), foto = s && <img key={s.id} src={`/img/${s.foto}-deitada.webp`} alt={tocar ? '' : nomeDe(s)} style={{ animationDelay: `${i * 0.03}s` }} />;
            return (
              <motion.li layout transition={suave} key={i}>
                {tocar
                  ? <button type="button" className="espaco" disabled={!s} onClick={() => tocar(i)} aria-label={s ? `Espaço ${i + 1}: ${nomeDe(s)}. Tirar da caixa` : `Espaço ${i + 1}: vazio`}>{foto}{s && <i aria-hidden />}</button>
                  : <span className="espaco">{foto}</span>}
              </motion.li>
            );
          })}
        </ol>
        <motion.div layout="position" transition={suave} className="bandeja-pe">
          <Marca className="text-[2rem] md:text-[2.25rem]" />
          <p className="numero font-semibold" aria-live="polite">{n === total ? `Completa, ${total} barras` : `${n} de ${total} barras`}</p>
        </motion.div>
        <AnimatePresence initial={false}>
          {fechada && <motion.div key="fora" className="tampa-fora" style={{ transformPerspective: 1400, originY: 0 }} initial={{ rotateX: 90 }} animate={{ rotateX: 0, transition: { duration: 0.5, delay: 0.26, ease: [0.3, 1.25, 0.5, 1] } }} exit={{ rotateX: 90, transition: { duration: 0.3, ease: [0.6, 0, 0.9, 0.5] } }}>{fora}</motion.div>}
        </AnimatePresence>
      </motion.div>
    </div></div>
  );
}
