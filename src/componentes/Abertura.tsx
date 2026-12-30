import { type MotionValue, motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { type CSSProperties, useRef, useState } from 'react';
import { METODOS, diasDeEntrega } from '../lib/entrega.ts';
import { link } from '../lib/rota.ts';
import { nomeDe, sabores, QuantosSabores, quantosSabores } from '../lib/sabores.ts';
import { Migalhas } from './Migalhas.tsx';
import { Seta } from './SeletorSabores.tsx';

export type Fase = 'espera' | 'abrindo' | 'aberta';
/** Instante da quebra, em ms. Igual ao --estala de .inicio no CSS. */
const ESTALA = 1100;
const AZUL = sabores[0]!; // a barra da marca é a primeira da lista
/** Cinco cores bem diferentes para a pílula da primeira tela; as outras ficam no "+8". */
const NA_PILULA = [0, 3, 5, 6, 10].flatMap((i) => sabores[i] ?? []);

/**
 * O que chega com a barra e voa para fora na quebra: a fruta e a aveia de que ela é feita.
 * Foto, tamanho, lugar na tela deitada (x, y), lugar em pé (x, y), giro e plano. Medidas em corpos do letreiro, a partir do meio.
 * Plano: 0 atrás da barra, 1 na frente dela, 2 bem perto de quem olha, fora de foco.
 */
const FRUTAS = [
  [1, 0.5, -1.6, -0.6, -0.62, -1.3, -12, 2], [6, 0.54, 1.56, 0.64, 0.66, 1.3, 18, 2],
  [3, 0.28, -0.98, 0.52, -0.42, 0.66, -10, 1], [2, 0.32, 0.64, -0.54, 0.34, -0.62, 8, 0],
  [5, 0.27, -0.5, -0.52, -0.32, -0.72, -14, 0], [6, 0.23, 1.2, -0.24, 0.6, -1.06, 20, 1],
  [1, 0.21, -1.3, 0.08, -0.6, 1.06, 0, 1], [5, 0.25, 0.86, 0.5, 0.3, 0.98, 24, 1],
  [4, 0.18, 0.3, 0.46, 0.44, 0.52, -20, 1], [4, 0.16, 0.06, -0.44, 0.02, -0.98, 32, 0],
  [1, 0.14, -0.38, 0.45, -0.08, 0.44, 0, 0], [3, 0.22, 1.62, -0.7, 0.2, -1.42, 14, 0],
  [2, 0.24, -1.62, 0.66, -0.2, 1.42, -16, 0], [6, 0.13, -0.92, -0.3, -0.66, -0.4, 0, 0],
  [4, 0.14, -1.02, -0.7, -0.12, -1.24, -38, 1], [4, 0.13, 1.12, 0.14, 0.7, 0.36, 48, 0],
] as const;

/** As fotos em volta do nome: arquivo, para onde levam, o que dizem e quanto andam com a rolagem. O lugar de cada uma está em .foto-solta. */
const FOTOS = [
  ['mesa', '/momentos', 'Cabe no seu dia', -90],
  ['grade', '/sabores', `Os ${quantosSabores} sabores`, -170],
  ['porta', '/como-chega', 'Como a caixa chega', -240],
  ['dentro', '/nutricao', 'O que tem dentro', -130],
] as const;

/**
 * A primeira tela. A barra azul entra inteira, quebra e abre a tela; depois as duas metades
 * giram e viram o "I" de JIBBO, que fica flutuando no lugar da letra.
 */
export function Abertura({ fase }: { fase: Fase }) {
  const raiz = useRef<HTMLElement>(null), reduz = useReducedMotion(), abrindo = fase === 'abrindo';
  const [van] = useState(() => diasDeEntrega(new Date()).find((d) => d.vanAberta));
  const { scrollYProgress } = useScroll({ target: raiz, offset: ['start start', 'end start'] });
  const vai = useTransform(scrollYProgress, [0, 1], [0, reduz ? 0 : 1]);
  const some = useTransform(vai, [0, 0.35], [1, 0]);

  return (
    <section ref={raiz} id="inicio" tabIndex={-1} className={`inicio ${fase === 'aberta' ? '' : 'abrindo'}`}>
      {fase !== 'espera' && (
        <div className="treme absolute inset-0 isolate">
          <div className="inicio-cartao" />
          {FOTOS.map(([foto, caminho, texto, anda], i) => <FotoSolta key={foto} {...{ foto, caminho, texto, anda, vai, i }} />)}
          <Letreiro vai={vai} />
          <motion.div style={{ opacity: some }}>
            {[1, 2, 3, 4, 5, 6].map((n) => <div key={n} className="ar" aria-hidden><img src={`/img/${AZUL.foto}-solto-${n}.webp`} alt="" /></div>)}
          </motion.div>
          <p className="selo chega"><strong>{AZUL.proteina} g</strong> de proteína em cada barra</p>
          <p className="inicio-fala chega">Barra de proteína com fruta de verdade e capa fina<span className="max-sm:hidden">, feita no forno e entregue na sua porta</span>.</p>
          <div className="inicio-acao chega">
            {van && <a {...link('/como-chega')} className="group block leading-tight"><span className="block text-corpo opacity-80">Próxima van</span><span className="texto-link text-lead group-hover:underline-offset-8">{van.titulo}, {METODOS[0].horario}</span></a>}
            <div className="mt-4 flex flex-wrap gap-2.5">
              <a {...link('/minha-caixa')} className="botao botao-branco max-md:w-full">Montar a minha caixa <Seta para="dir" /></a>
              <a {...link('/favoritos')} className="botao [--b2:var(--color-tinta)] [--b:color-mix(in_srgb,var(--color-fundo)_18%,transparent)] max-md:hidden">Ver os favoritos</a>
            </div>
          </div>
          <div className="inicio-sabores chega" role="group" aria-label="Escolha um sabor">
            <span aria-hidden className="pr-1 pl-3 font-bold">{QuantosSabores} sabores</span>
            {NA_PILULA.map((s) => <a key={s.id} {...link(`/sabor/${s.id}`)} aria-label={nomeDe(s)} title={nomeDe(s)} style={{ background: s.corFundo }}><img src={`/img/${s.foto}-embalagem.webp`} alt="" width={272} height={1000} /></a>)}
            <a {...link('/sabores')} aria-label={`Ver os ${sabores.length} sabores`} className="numero grid! place-items-center bg-tinta font-bold text-fundo">+{sabores.length - NA_PILULA.length}</a>
          </div>
          {abrindo && <div aria-hidden><div className="porta esq" /><div className="porta dir" /></div>}
          {abrindo && FRUTAS.map(([n, t, x, y, xp, yp, g, plano], i) => (
            <div key={i} aria-hidden className="fruta" data-plano={plano} style={{ '--t': t, '--xd': x, '--yd': y, '--xp': xp, '--yp': yp, '--g': `${g}deg`, '--i': i } as CSSProperties}><img src={`/img/${AZUL.foto}-solto-${n}.webp`} alt="" /></div>
          ))}
          <BarraDoI vai={vai} abrindo={abrindo} />
        </div>
      )}
    </section>
  );
}

function FotoSolta({ foto, caminho, texto, anda, vai, i }: { foto: string; caminho: string; texto: string; anda: number; vai: MotionValue<number>; i: number }) {
  const y = useTransform(vai, [0, 1], [0, anda]);
  return (
    <div className={`foto-solta foto-${foto}`} style={{ '--i': i } as CSSProperties}>
      <motion.div style={{ y }}><a {...link(caminho)} aria-label={texto}><img src={`/img/hero-${foto}.webp`} alt="" /><span aria-hidden>{texto}</span></a></motion.div>
    </div>
  );
}

function Letreiro({ vai }: { vai: MotionValue<number> }) {
  const esq = useTransform(vai, [0, 1], ['0vw', '-34vw']), dir = useTransform(vai, [0, 1], ['0vw', '34vw']);
  return (
    <h1 className="letreiro">
      <span className="sr-only">Jibbo, barra de proteína</span>
      <span aria-hidden className="letreiro-linha"><motion.span className="lado esq" style={{ x: esq }}><span>J</span></motion.span><span className="vaga" /><motion.span className="lado" style={{ x: dir }}><span>B</span></motion.span></span>
      <motion.span aria-hidden className="letreiro-linha" style={{ x: dir }}><span className="lado"><span>B</span></span><span className="lado"><span>O</span></span></motion.span>
    </h1>
  );
}

function BarraDoI({ vai, abrindo }: { vai: MotionValue<number>; abrindo: boolean }) {
  // no quadro girado, o x das metades é a vertical da tela
  const cima = useTransform(vai, (v) => `${-v * 46}svh`), baixo = useTransform(vai, (v) => `${v * 46}svh`);
  return (
    <div aria-hidden className="letra-i">
      {abrindo && <img className="splash" src={`/img/${AZUL.foto}-splash.webp`} alt="" />}
      <div className="letra-i-gira">
        <div className="letra-i-balanca">
          {(['esq', 'dir'] as const).map((lado) => (
            <motion.div key={lado} className={`metade ${lado}`} style={{ x: lado === 'esq' ? cima : baixo }}><div><img src={`/img/${AZUL.foto}-${lado}.webp`} alt="" /></div></motion.div>
          ))}
        </div>
      </div>
      {abrindo && <><Migalhas cores={AZUL.migalhas} espera={ESTALA} quantas={110} /><div className="inteira"><img src="/img/barra-inteira.webp" alt="" /><img src="/img/barra-inteira.webp" alt="" /></div></>}
    </div>
  );
}
