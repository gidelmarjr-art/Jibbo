import { type CSSProperties } from 'react';
import { Entra, Titulo } from './Entra.tsx';

const PASSOS = [
  ['tostar', 'Tostar', 'A aveia vai ao forno sozinha, até a cozinha cheirar a biscoito.'],
  ['misturar', 'Misturar', 'Tâmara, proteína de ervilha e fruta inteira entram na mesma tigela.'],
  ['cortar', 'Cortar', 'Uma régua de aço, uma lâmina e barras de 60 g, todas iguais.'],
  ['cobrir', 'Cobrir', 'A capa cai fina, seca na grade e fica pronta para estalar.'],
  ['', 'Embalar', 'Fechada no mesmo dia. A partir daí, dura três meses.'],
] as const;

/** A receita em cinco cartões que descem como uma escada. No celular, é uma fileira para arrastar. */
export function Passos() {
  return (
    <section aria-labelledby="t-passos" className="cartao overflow-hidden bg-noite py-[clamp(4.5rem,9vw,8rem)] text-fundo">
      <div className="margem grid items-end gap-6 lg:grid-cols-12">
        <Titulo id="t-passos" linhas={['Da aveia', 'ao pacote']} className="lg:col-span-7" />
        <Entra i={2} className="lg:col-span-5 lg:pl-[2vw]"><p className="max-w-[34ch] text-lead leading-snug text-noite-suave">Cada fornada passa pelas mesmas cinco etapas, na mesma ordem, na mesma bancada.</p></Entra>
      </div>
      <ol className="passos">
        {PASSOS.map(([foto, nome, texto], i) => (
          <li key={nome} style={{ '--i': i } as CSSProperties}>
            <Entra i={i} className="overflow-hidden rounded-(--rm) bg-noite-2">
              {foto
                ? <img src={`/img/passo-${foto}.webp`} width={520} height={520} alt="" loading="lazy" className="aspect-square w-full object-cover" />
                : <div aria-hidden className="relative aspect-square overflow-hidden bg-ceu">{['cookie', 'mirtilo', 'morango'].map((f, n) => <img key={f} src={`/img/${f}-embalagem.webp`} alt="" loading="lazy" className="absolute top-[9%] h-[112%] w-auto" style={{ left: `${10 + n * 27}%`, rotate: `${(n - 1) * 7}deg` }} />)}</div>}
              <div className="p-5"><h3 className="titulo text-[2rem]">{nome}</h3><p className="mt-2 leading-snug text-noite-suave">{texto}</p></div>
            </Entra>
          </li>
        ))}
      </ol>
    </section>
  );
}
