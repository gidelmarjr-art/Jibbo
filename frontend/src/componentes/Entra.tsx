import { motion } from 'motion/react';
import type { ReactNode } from 'react';

/** Entrada de cada parte de uma seção: sobe um pouco quando aparece, uma vez só. */
export const Entra = ({ children, i = 0, y = 28, className }: { children: ReactNode; i?: number; y?: number; className?: string }) => (
  <motion.div className={className} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '0px 0px -12% 0px' }} transition={{ duration: 0.8, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }}>
    {children}
  </motion.div>
);

/** Título que sobe de trás de um corte reto, linha por linha. */
export const Titulo = ({ linhas, className = '', id, nivel = 2 }: { linhas: string[]; className?: string; id?: string; nivel?: 1 | 2 }) => {
  const H = nivel === 1 ? motion.h1 : motion.h2;
  return <H id={id} className={`titulo text-chamada ${className}`} initial="fora" whileInView="dentro" viewport={{ once: true, margin: '0px 0px -10% 0px' }}>
    {linhas.map((l, i) => (
      <span key={l} className="-mt-[0.14em] -mb-[0.14em] block overflow-hidden pt-[0.18em] pb-[0.14em]">
        <motion.span className="block" variants={{ fora: { y: '112%' }, dentro: { y: 0, transition: { duration: 0.9, delay: i * 0.09, ease: [0.16, 1, 0.3, 1] } } }}>{l}{i < linhas.length - 1 ? ' ' : ''}</motion.span>
      </span>
    ))}
  </H>;
};
