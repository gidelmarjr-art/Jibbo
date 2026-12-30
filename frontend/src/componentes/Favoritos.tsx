import { AnimatePresence, type MotionValue, motion, useInView, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { useCaixa, useVitrine } from '../lib/loja.ts';
import { andarSabor, irParaSabor } from '../lib/rota.ts';
import { type Sabor, nomeDe, real, saborPor, soltoDe } from '../lib/sabores.ts';
import { voarParaCaixa } from '../lib/voo.ts';
import { AccordionIngredientes } from './AccordionIngredientes.tsx';
import { Migalhas } from './Migalhas.tsx';
import { ABERTO, PorDentro } from './PorDentro.tsx';
import { SeletorQuantidade } from './SeletorQuantidade.tsx';
import { Contador, SeletorSabores } from './SeletorSabores.tsx';

const CORTE = [0.16, 1, 0.3, 1] as const, PORTA = [0.76, 0, 0.18, 1] as const;
/** Instante da quebra, em ms. Igual ao --estala de .cena no CSS. */
const ESTALA = 160;
/** Parte da rolagem em que a barra fica parada na tela, só respirando. A cena tem 270svh de rolagem: 0.3 são uns 80svh. */
const ESPERA = 0.3;

/** Onde cada ingrediente para: x, y e tamanho em alturas da barra; giro em graus; frente = passa na frente das metades. */
const SOLTOS = [
  { x: -0.68, y: -0.69, t: 0.42, g: -14, frente: true },
  { x: 0.74, y: 0.78, t: 0.4, g: 16, frente: true },
  { x: 0.5, y: -0.74, t: 0.26, g: 24, frente: true },
  { x: -0.5, y: 0.8, t: 0.28, g: -22, frente: true },
  { x: -1.42, y: 0.74, t: 0.22, g: 12, frente: false },
  { x: 1.46, y: -0.66, t: 0.22, g: -18, frente: false },
];

/** Um sabor por tela. A barra quebra quando a seção chega, e de novo a cada troca. */
export function Favoritos() {
  const sabor = saborPor(useVitrine((s) => s.id))!, reduz = useReducedMotion();
  const cena = useRef<HTMLElement>(null), toque = useRef(0), palco = useRef<HTMLDivElement>(null);
  const chegou = useInView(palco, { once: true, amount: 0.45 });
  const { scrollYProgress } = useScroll({ target: cena, offset: ['start start', 'end end'] });
  /** 0 = barra na hero; 1 = as metades saíram da tela e só se vê o lado de dentro. */
  const abre = useTransform(scrollYProgress, [ESPERA, ABERTO], [0, reduz ? 0 : 1]), folga = useTransform(scrollYProgress, [0, ESPERA], [0, reduz ? 0 : 1]), some = useTransform(abre, [0, 0.12], [1, 0]);

  return (
    <section ref={cena} id="favoritos" tabIndex={-1} className="cena" aria-labelledby="t-favoritos">
      <div ref={palco} className="palco"
        onTouchStart={(e) => { toque.current = e.touches[0]!.clientX; }}
        onTouchEnd={(e) => { const d = e.changedTouches[0]!.clientX - toque.current; if (Math.abs(d) > 60 && abre.get() < 0.05) andarSabor(d < 0 ? 1 : -1); }}>
        <div className="recorte absolute inset-0 isolate">
          <Chao cor={sabor.corFundo} />
          <motion.h2 id="t-favoritos" className="favoritos-titulo titulo margem" style={{ opacity: some }}>Favoritos</motion.h2>
          <Nome sabor={sabor} abre={abre} visivel={chegou} />
          <Controles sabor={sabor} abre={abre} />
          {!reduz && <PorDentro abre={abre} progresso={scrollYProgress} />}
          <AnimatePresence>{chegou && <Barra key={sabor.id} sabor={sabor} abre={abre} folga={folga} />}</AnimatePresence>
        </div>
      </div>
      {reduz && <PorDentro />}
    </section>
  );
}

/** A cor nova abre do centro para os lados, como duas portas. */
function Chao({ cor }: { cor: string }) {
  const [camadas, setCamadas] = useState([{ n: 0, cor }]), reduz = useReducedMotion();
  useEffect(() => setCamadas((c) => (c.at(-1)!.cor === cor ? c : [...c.slice(-2), { n: c.at(-1)!.n + 1, cor }])), [cor]);
  return camadas.map((c) => <motion.div key={c.n} className="chao" style={{ background: c.cor }} initial={c.n ? { clipPath: 'inset(0% 50% 0% 50%)' } : false} animate={{ clipPath: 'inset(0% 0% 0% 0%)' }} transition={{ duration: reduz ? 0 : 0.75, ease: PORTA }} />);
}

function Nome({ sabor, abre, visivel }: { sabor: Sabor; abre: MotionValue<number>; visivel: boolean }) {
  const esq = useTransform(abre, [0, 1], ['0vw', '-46vw']), dir = useTransform(abre, [0, 1], ['0vw', '46vw']);
  const [a, b] = sabor.em, medidas = { '--em1': a + b + 0.21, '--em2': Math.max(a, b) } as CSSProperties;
  return (
    <h3 className="nome">
      <span className="sr-only">{nomeDe(sabor)}</span>
      <AnimatePresence>
        <motion.span key={sabor.id} aria-hidden className="nome-linha" style={medidas} initial="fora" animate={visivel ? 'dentro' : 'fora'} exit="sai">
          {sabor.nome.map((palavra, i) => (
            <motion.span key={palavra} data-acento={/[À-ÿ]/.test(palavra) || undefined} style={{ x: i ? dir : esq }}>
              <motion.span variants={{ fora: { y: '118%' }, dentro: { y: '0%', transition: { duration: 0.85, delay: 0.2 + i * 0.07, ease: CORTE } }, sai: { y: '-122%', transition: { duration: 0.38, ease: [0.6, 0, 0.9, 0.4] } } }}>{palavra}</motion.span>
            </motion.span>
          ))}
        </motion.span>
      </AnimatePresence>
    </h3>
  );
}

function Barra({ sabor, abre, folga }: { sabor: Sabor; abre: MotionValue<number>; folga: MotionValue<number> }) {
  const longe = useTransform([abre, folga], ([a, f]: number[]) => a! * 62 + f! * 1.6), esq = useTransform(longe, (v) => `${-v}vw`), dir = useTransform(longe, (v) => `${v}vw`);
  const some = useTransform(abre, [0, 0.3], [1, 0]), encolhe = useTransform([abre, folga], ([a, f]: number[]) => 1 + Math.min(1, a! / 0.3) * 0.27 + f! * 0.08);
  const foto = `/img/${sabor.foto}`, sai = { duration: 0.5, ease: [0.6, 0, 0.9, 0.5] as const };
  const soltos = (frente: boolean) => (
    <motion.div style={{ opacity: some }}>
      <motion.div exit={{ opacity: 0, scale: 0.7, transition: { duration: 0.22 } }}>
        {SOLTOS.map((s, i) => s.frente === frente && (
          <div key={i} data-i={i} className="solto" style={{ '--x': s.x, '--y': s.y, '--t': s.t, '--g': `${s.g}deg`, '--d': `${2.6 + i * 0.35}s` } as CSSProperties}><img src={soltoDe(sabor, i)} alt="" /></div>
        ))}
      </motion.div>
    </motion.div>
  );
  return (
    <div className="barra" aria-hidden>
      <motion.div style={{ opacity: some, scale: encolhe }}>
        <motion.div exit={{ opacity: 0, scale: 0.4, transition: { duration: 0.25 } }}><img className="splash" src={`${foto}-splash.webp`} alt="" /></motion.div>
      </motion.div>
      {soltos(false)}
      <motion.div className="metade esq" style={{ x: esq }}><motion.div className="size-full" exit={{ x: '-78vw', transition: sai }}><img className="size-full" src={`${foto}-esq.webp`} alt="" /></motion.div></motion.div>
      <motion.div className="metade dir" style={{ x: dir }}><motion.div className="size-full" exit={{ x: '78vw', transition: sai }}><img className="size-full" src={`${foto}-dir.webp`} alt="" /></motion.div></motion.div>
      {soltos(true)}
      <Migalhas cores={sabor.migalhas} espera={ESTALA} quantas={60} />
    </div>
  );
}

function Controles({ sabor, abre }: { sabor: Sabor; abre: MotionValue<number> }) {
  const [qtd, setQtd] = useState(1), colocar = useCaixa((s) => s.colocar), sub = saborPor(sabor.substituto);
  const opacity = useTransform(abre, [0, 0.2], [1, 0]), visibility = useTransform(abre, (v) => (v < 0.2 ? 'visible' : 'hidden'));
  useEffect(() => setQtd(1), [sabor.id]);
  return (
    <motion.div className="controles" style={{ opacity, visibility }}>
      <div className="chega" style={{ '--i': 0 } as CSSProperties}>
        <p key={sabor.id} className="chega max-w-[36ch] leading-snug max-md:text-[1rem]" style={{ animationDelay: '0.12s' }}><span className="hidden deitada:inline">{sabor.descricao}</span><span className="deitada:hidden">{sabor.resumo}</span></p>
        <div className="flex items-center justify-between">
          <AccordionIngredientes sabor={sabor} />
          <Contador className="md:hidden" />
        </div>
      </div>
      <div className="chega flex gap-2 max-md:w-full" style={{ '--i': 1 } as CSSProperties}>
        {sabor.disponivel ? (
          <>
            <div className="[&>div]:h-14"><SeletorQuantidade valor={qtd} mudar={setQtd} min={1} rotulo={`Quantidade de ${nomeDe(sabor)}`} fundo="bg-fundo" /></div>
            <button type="button" className="botao max-md:flex-1 max-md:gap-3! max-md:px-3! max-md:whitespace-nowrap max-[380px]:gap-2! max-[380px]:text-[0.9375rem]!" onClick={(e) => { colocar(sabor.id, qtd); voarParaCaixa(e.currentTarget, sabor.foto); }}>Colocar na caixa <span className="numero">{real(sabor.preco * qtd)}</span></button>
          </>
        ) : (
          <>
            <p className="flex h-14 items-center rounded-full bg-fundo/70 px-6 font-bold">Esgotado</p>
            {sub && <button type="button" className="botao max-md:flex-1" onClick={() => irParaSabor(sub.id)}>Ver {nomeDe(sub)}</button>}
          </>
        )}
      </div>
      <div className="chega" style={{ '--i': 2 } as CSSProperties}><SeletorSabores /></div>
    </motion.div>
  );
}
