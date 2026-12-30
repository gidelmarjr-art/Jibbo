import { useInView } from 'motion/react';
import { type CSSProperties, useRef, useState } from 'react';
import { link, usePagina } from '../lib/rota.ts';
import { QuantosSabores, nomeDe, sabores } from '../lib/sabores.ts';
import { Entra, Titulo } from './Entra.tsx';
import { Seta } from './SeletorSabores.tsx';

const MEIO = (sabores.length - 1) / 2;
/** O leque abre sempre o mesmo tanto; com mais sabores, as barras ficam mais juntas. */
const PASSO = `${115 / (sabores.length - 1)}deg`;

/** Todas as embalagens em um leque que se abre quando aparece. Cada uma leva à página de sabores, já aberta nela. */
export function Leque() {
  const caixa = useRef<HTMLDivElement>(null), visto = useInView(caixa, { once: true, amount: 0.3 });
  const voando = usePagina((s) => s.voando), [voltou] = useState(() => usePagina.getState().voando), [foco, setFoco] = useState(Math.round(MEIO)), s = sabores[foco]!;
  return (
    <section id="sabores" tabIndex={-1} aria-labelledby="t-sabores" data-voando={voando || undefined} className="overflow-clip bg-fundo pt-(--folga) pb-4">
      <div className="margem grid items-end gap-6 lg:grid-cols-[auto_minmax(0,26rem)] lg:justify-between lg:[&_h2]:whitespace-nowrap">
        <Titulo id="t-sabores" linhas={[`${QuantosSabores} sabores,`, 'o mesmo corte']} />
        <Entra i={2}><p className="max-w-[34ch] text-lead leading-snug">Toda barra tem 60 g, 20 g de proteína e o mesmo tamanho. Aqui você só escolhe o gosto.</p></Entra>
      </div>
      <div ref={caixa} className="leque" data-aberto={visto || voltou || undefined} style={{ '--passo': PASSO } as CSSProperties}>
        <ul>
          {sabores.map((x, i) => (
            <li key={x.id} data-foco={i === foco || undefined} style={{ '--i': i - MEIO } as CSSProperties} onPointerEnter={(e) => { if (e.pointerType === 'mouse') setFoco(i); }}>
              <a {...link(`/sabores/${x.id}`)} onFocus={() => setFoco(i)}><img data-barra={x.id} src={`/img/${x.foto}-embalagem.webp`} width={272} height={1000} alt={nomeDe(x)} draggable={false} /></a>
            </li>
          ))}
        </ul>
        <div className="leque-miolo">
          <p key={s.id} className="leque-nome titulo max-lg:hidden" aria-hidden>{s.nome[0]}<br />{s.nome[1]}</p>
          <a {...link('/sabores')} className="botao">Conhecer os {sabores.length} sabores <Seta para="dir" /></a>
        </div>
      </div>
    </section>
  );
}
