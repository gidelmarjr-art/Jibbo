import '@fontsource/herr-von-muellerhoff/latin-400.css';
import { motion, useScroll, useTransform } from 'motion/react';
import { useRef } from 'react';
import { Entra, Titulo } from './Entra.tsx';

export function NossaHistoria() {
  const foto = useRef<HTMLDivElement>(null), larga = useRef<HTMLDivElement>(null);
  const { scrollYProgress: a } = useScroll({ target: foto, offset: ['start end', 'end start'] });
  const { scrollYProgress: b } = useScroll({ target: larga, offset: ['start end', 'end start'] });
  const y = useTransform(a, [0, 1], ['-6%', '6%']), clipPath = useTransform(b, [0.08, 0.42], ['inset(0% 32% 0% 32% round 3rem)', 'inset(0% 0% 0% 0% round 3rem)']), escala = useTransform(b, [0, 1], [1.18, 1]);
  return (
    <section id="nossa-historia" tabIndex={-1} aria-labelledby="t-historia" className="bg-fundo pb-3">
      <div className="margem grid gap-10 md:grid-cols-12 md:gap-x-6">
        <div ref={foto} className="aspect-[4/5] overflow-hidden rounded-(--rg) md:col-span-6 lg:aspect-auto lg:h-[calc(100svh-var(--topo)-1.25rem)] lg:min-h-[34rem]">
          <motion.img style={{ y, scale: 1.13 }} className="size-full object-cover" src="/img/cozinha.webp" width={1024} height={1280} loading="lazy" alt="Assadeira com barras cortadas em linhas retas, uma régua de aço ao lado e dois aventais pendurados perto do forno" />
        </div>
        <div className="flex flex-col justify-between gap-8 md:col-span-6 md:pl-[4vw]">
          <Titulo id="t-historia" linhas={['Duas pessoas,', 'um forno']} className="text-[clamp(3rem,min(1.3rem+3.5vw,8.6svh),5rem)]! whitespace-nowrap" />
          <div className="max-w-[33rem] space-y-4">
            <Entra><p className="text-lead leading-snug">A Jibbo começou no apartamento 52, com uma assadeira emprestada e uma régua de aço.</p></Entra>
            <Entra i={1}><p>A régua era para cortar todas as barras do mesmo tamanho, sem briga pelo pedaço maior. Saíam doze por fornada, divididas com os vizinhos do andar.</p></Entra>
            <Entra i={2}><p>Quando o prédio inteiro começou a pedir, a receita foi para o papel: aveia tostada, fruta de verdade, proteína de ervilha e uma capa bem fina.</p></Entra>
            <Entra i={3}><p>Hoje o forno é maior. O corte continua reto.</p></Entra>
            <Entra i={4}><p className="pt-2 font-[Herr_Von_Muellerhoff] text-[3.75rem] leading-[0.8]" aria-label="Assinado: Lia e Caio">Lia e Caio</p><p className="mt-3 text-suave">Quem assa, corta e embala</p></Entra>
          </div>
        </div>
      </div>
      <motion.div ref={larga} className="mx-(--borda) mt-(--folga) h-[min(92svh,62vw)] min-h-80 overflow-hidden" style={{ clipPath }}>
        <motion.img style={{ scale: escala }} className="size-full object-cover" src="/img/grade.webp" width={1536} height={1024} loading="lazy" alt="Cinco fileiras de barras recém-cobertas na grade, cada fileira com uma capa" />
      </motion.div>
    </section>
  );
}
