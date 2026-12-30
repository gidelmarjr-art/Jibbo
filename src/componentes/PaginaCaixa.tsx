import { type CSSProperties, type Ref, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { type Espacos, MAIOR, TAMANHOS, cheios, quantos, subtotal } from '../lib/caixa-regras.ts';
import { useAviso, useCaixa } from '../lib/loja.ts';
import { link, semMovimento, usePagina } from '../lib/rota.ts';
import { type Sabor, nomeDe, precoDe, real, saborPor, sabores } from '../lib/sabores.ts';
import { revoada } from '../lib/voo.ts';
import { Bandeja } from './Bandeja.tsx';
import { DeliveryPicker } from './DeliveryPicker.tsx';
import { Entra, Titulo } from './Entra.tsx';
import { Marca } from './Marca.tsx';
import { Seta } from './SeletorSabores.tsx';

export const PARA: Record<number, string> = { 4: 'Para conhecer', 6: 'De segunda a sábado', 8: 'Para dividir com alguém', 12: 'Três semanas de treino', 16: 'Um mês de treino' };

/** O lado de dentro da tampa apresenta a barra que a pessoa está olhando. */
function Dentro({ s, n, cheia }: { s?: Sabor; n: number; cheia: boolean }) {
  const sub = saborPor(s?.substituto);
  return (
    <div className="tampa" style={{ background: s?.corFundo ?? 'var(--color-azul)', color: s ? undefined : 'var(--color-fundo)' }}>
      {s
        ? <div key={s.id} className="contents"><Partida a={s} b={s} /><div className="tampa-texto tampa-barra"><p className="titulo tampa-nome">{nomeDe(s)}</p><p className="leading-snug">{s.disponivel ? s.resumo : `Esgotada hoje.${sub ? ` Que tal ${nomeDe(sub)}?` : ''}`}</p></div></div>
        : <><Partida a={sabores[0]!} b={sabores[0]!} /><div className="tampa-texto"><Marca className="tampa-marca" /><p className="leading-snug font-semibold">{cheia ? 'Pronta para fechar.' : n ? 'Continue de onde parou.' : 'Toque em uma barra para começar.'}</p></div></>}
    </div>
  );
}
/** O lado de fora: da cor do sabor quando a caixa é toda dele, azul quando é um mix. */
function Fora({ espacos }: { espacos: Espacos }) {
  const tipos = sabores.filter((s) => espacos.includes(s.id)).sort((a, b) => quantos(espacos, b.id) - quantos(espacos, a.id)), s = tipos[0], unico = tipos.length === 1;
  return s && (
    <div className="tampa" style={{ background: unico ? s.corFundo : 'var(--color-azul)', color: unico ? 'var(--color-tinta)' : 'var(--color-fundo)' }}>
      <Partida a={s} b={tipos[1] ?? s} />
      <div className="tampa-texto"><Marca className="tampa-marca" /><p className="leading-tight font-bold">{espacos.length} barras<br />{unico ? nomeDe(s) : `${tipos.length} sabores`}</p></div>
    </div>
  );
}
const Partida = ({ a, b }: { a: Sabor; b: Sabor }) => <div className="tampa-foto" aria-hidden><img src={`/img/${a.foto}-splash.webp`} alt="" /><img src={`/img/${a.foto}-esq.webp`} alt="" /><img src={`/img/${b.foto}-dir.webp`} alt="" /></div>;

/** Um sabor para escolher: tocar na barra coloca. Na tela larga ele é um lugar da fileira; no celular é um cartão, e o cartão inteiro é o botão. */
function Lugar({ s, q, um, total, por, tirar, olhar }: { s: Sabor; q: number; um: boolean; total: number; por: (s: Sabor) => void; tirar: (id: string) => void; olhar: (id: string) => void }) {
  const barra = useRef<HTMLButtonElement>(null), nome = nomeDe(s), conta = q > 0 && !um, b = 'grid shrink-0 place-items-center rounded-full text-lg leading-none font-bold transition-colors hover:bg-tinta hover:text-fundo';
  const menos = () => { tirar(s.id); if (q === 1) barra.current?.focus({ preventScroll: true }); };
  return (
    <li className="lugar" style={{ '--cor': s.corFundo } as CSSProperties} data-na-caixa={q > 0 || undefined} data-conta={conta || undefined} data-esgotado={!s.disponivel || undefined} onPointerEnter={(e) => { if (e.pointerType === 'mouse') olhar(s.id); }} onFocus={() => olhar(s.id)}>
      <button ref={barra} type="button" className="lugar-barra" disabled={!s.disponivel} onClick={() => por(s)} aria-label={um ? `Encher a caixa de ${nome}, ${real(s.preco * total)}` : `Colocar ${nome}, ${real(s.preco)}`} aria-description={s.resumo}>
        <img data-barra={s.id} src={`/img/${s.foto}-embalagem.webp`} width={272} height={1000} alt="" draggable={false} />
      </button>
      <p className="lugar-nome">{s.nome[0]}<br />{s.nome[1]}</p>
      <p className="lugar-preco numero">{s.disponivel ? real(um ? s.preco * total : s.preco) : 'Esgotado'}</p>
      {conta && <div role="group" aria-label={`Barras de ${nome}`} className="lugar-conta"><button type="button" className={b} onClick={menos} aria-label={`Menos uma de ${nome}`}>−</button><output className="numero font-bold">{q}</output><button type="button" className={b} onClick={() => por(s)} aria-label={`Mais uma de ${nome}`}>+</button></div>}
      {!conta && s.disponivel && <svg aria-hidden className="lugar-mais" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round"><path d={q ? 'M6.5 12.5l3.7 3.7 7.3-8' : 'M12 6.5v11M6.5 12h11'} /></svg>}
    </li>
  );
}

/** No celular, a caixa em miniatura que acompanha a escolha: as barras ficam em pé, uma em cada espaço. Tocar leva até a caixa de verdade. */
function Mini({ espacos, lugares, ver }: { espacos: Espacos; lugares: Ref<HTMLSpanElement>; ver: () => void }) {
  return (
    <button type="button" className="caixinha" onClick={ver} aria-label={`Ver a caixa. ${cheios(espacos)} de ${espacos.length} barras`}>
      <span ref={lugares} className="mini-espacos">{espacos.map((id, i) => { const s = saborPor(id); return <i key={i} className="espaco-mini">{s && <img key={s.id} src={`/img/${s.foto}-embalagem.webp`} alt="" />}</i>; })}</span>
      <span className="numero">{cheios(espacos)} de {espacos.length}</span>
    </button>
  );
}

/** A página de fazer a caixa. Na tela larga: em cima a caixa, embaixo as barras em pé. No celular: os sabores em cartões, depois a caixa, e uma miniatura dela presa embaixo. */
export function PaginaCaixa() {
  const { espacos, colocar, tirar, trocar, tamanho, encher, completar, esvaziar } = useCaixa(), avisar = useAviso((s) => s.avisar), voando = usePagina((s) => s.voando);
  const [um, setUm] = useState(false), [fechadaEm, setFechadaEm] = useState<Espacos | null>(null), [vista, olhar] = useState<string | null>(null);
  const lugares = useRef<HTMLOListElement>(null), mini = useRef<HTMLSpanElement>(null), fileira = useRef<HTMLUListElement>(null), antes = useRef(espacos);
  const n = cheios(espacos), total = espacos.length, falta = total - n, cheia = falta === 0, fechada = cheia && fechadaEm === espacos; // qualquer mudança na caixa abre a tampa

  useLayoutEffect(() => {
    const a = antes.current;
    antes.current = espacos;
    if (!lugares.current || !fileira.current || a === espacos) return;
    revoada(a, espacos, longe.current && mini.current ? mini.current : lugares.current, fileira.current);
  }, [espacos]);

  // no celular a caixa fica depois dos sabores: enquanto ela não aparece, as barras voam para a miniatura
  const longe = useRef(false), [aVista, setAVista] = useState(true);
  useEffect(() => {
    const alvo = lugares.current, estreita = matchMedia('(max-width: 1023px)');
    if (!alvo) return;
    let entra = true;
    const olho = new IntersectionObserver(([e]) => { entra = e!.isIntersecting; muda(); }, { rootMargin: '-90px 0px -150px', threshold: 0.2 });
    const muda = () => { longe.current = estreita.matches && !entra; setAVista(!longe.current); };
    olho.observe(alvo); estreita.addEventListener('change', muda);
    return () => { olho.disconnect(); estreita.removeEventListener('change', muda); };
  }, []);
  const verCaixa = () => lugares.current?.closest('.bandeja-lugar')?.scrollIntoView({ block: 'center', behavior: semMovimento() ? 'instant' : 'smooth' });

  // "Fechar" dá lugar a "Escolher a entrega", e "Abrir" faz o contrário: o foco vai junto
  const mudou = useRef(false);
  useEffect(() => { if (mudou.current) document.querySelectorAll<HTMLElement>('[data-passo]').forEach((e) => { if (e.offsetParent) e.focus({ preventScroll: true }); }); mudou.current = false; }, [fechada]);

  const desfazer = { nome: 'Desfazer', fazer: () => useCaixa.setState({ espacos }) };
  const por = (s: Sabor) => {
    olhar(s.id); // no iPhone o toque não dá foco
    if (um) { if (quantos(espacos, s.id) === total) return; encher(s.id); if (n) avisar(`Agora a caixa é toda de ${nomeDe(s)}.`, desfazer); return; }
    const vago = espacos.indexOf(null), maior = TAMANHOS.find((t) => t > total);
    if (vago >= 0) return trocar(vago, s.id);
    if (maior) avisar(`A caixa de ${total} está cheia.`, { nome: `Passar para ${maior}`, fazer: () => colocar(s.id) });
    else avisar(`A caixa de ${MAIOR} está cheia. Toque em uma barra dela para tirar.`);
  };
  const mix = () => { completar(); if (cheia) avisar('Outro mix na caixa.', desfazer); };
  const limpar = () => { esvaziar(); avisar('Caixa vazia.', desfazer); };
  const fechar = (sim: boolean) => {
    const dobrar = () => { mudou.current = true; setFechadaEm(sim ? espacos : null); };
    if (!longe.current) return dobrar();
    // a tampa só começa a descer quando a caixa já está na tela
    verCaixa(); setTimeout(dobrar, semMovimento() ? 0 : 650);
  };

  const conta = (botao: string) => (
    <div className="flex items-center justify-between gap-x-3 gap-y-3 sm:gap-x-6">
      <div className="min-w-0">
        <output className="numero block font-titulo text-[clamp(1.875rem,min(2.6vw,5svh),2.75rem)] leading-none font-extrabold">{real(subtotal(espacos, precoDe))}</output>
        <p className="numero mt-1 leading-tight max-sm:text-[0.9375rem]">{cheia ? `${espacos.reduce((g, id) => g + (saborPor(id)?.proteina ?? 0), 0)} g de proteína` : falta > 1 ? `Faltam ${falta} barras` : 'Falta 1 barra'}</p>
      </div>
      {fechada
        ? <a {...link('/entrega')} data-passo className={`botao whitespace-nowrap max-sm:px-5! max-sm:[&>svg]:hidden ${botao}`}>Escolher a entrega <Seta para="dir" /></a>
        : <button type="button" data-passo className={`botao whitespace-nowrap max-sm:px-5! ${botao}`} disabled={!cheia} onClick={() => fechar(true)}>Fechar a caixa</button>}
    </div>
  );

  return (
    <>
      <section id="minha-caixa" tabIndex={-1} aria-labelledby="t-caixa" data-voando={voando || undefined} className="oficina bg-fundo">
        <div className="oficina-controles">
          <Titulo nivel={1} id="t-caixa" linhas={['Faça a sua caixa']} className="text-[min(11.6vw,clamp(2.5rem,min(1.3rem+2.5vw,7.2svh),4rem))]!" />
          <Entra i={1} y={16} className="oficina-apoio max-sm:hidden"><p className="mt-2 max-w-[40ch] text-lead leading-snug">Toque nas barras e elas vão para a caixa. Pode repetir, e pode levar tudo de um sabor só.</p></Entra>
          <Entra i={2} y={16}>
            <fieldset className="mt-[clamp(0.9rem,2.4svh,1.6rem)]">
              <legend className="flex w-full flex-wrap items-baseline justify-between gap-x-2"><span className="font-titulo text-[1.5rem] leading-tight font-extrabold">Quantas barras?</span><span aria-hidden className="text-mini whitespace-nowrap">{PARA[total]}</span></legend>
              <div className="escolha mt-2">
                {TAMANHOS.map((t) => <label key={t} className="numero font-titulo text-[1.75rem] leading-none font-extrabold"><input type="radio" name="tamanho" className="sr-only" checked={total === t} onChange={() => tamanho(t)} aria-label={`${t} barras. ${PARA[t]}`} />{t}</label>)}
              </div>
            </fieldset>
          </Entra>
          <Entra i={3} y={16}>
            <fieldset className="mt-[clamp(0.75rem,2svh,1.25rem)]">
              <legend className="oficina-modo font-titulo text-[1.5rem] leading-tight font-extrabold max-lg:sr-only">Como encher?</legend>
              <div className="escolha lg:mt-2">
                {([['Uma a uma', false], ['Um sabor só', true]] as const).map(([nome, v]) => <label key={nome} className="font-bold"><input type="radio" name="modo" className="sr-only" checked={um === v} onChange={() => setUm(v)} />{nome}</label>)}
              </div>
            </fieldset>
          </Entra>
          <div className="oficina-atalhos">
            <button type="button" className="texto-link min-h-11" onClick={mix}>{cheia ? 'Sortear outro mix' : n ? 'Completar com um mix' : 'Encher com um mix'}</button>
            {n > 0 && <button type="button" className="texto-link min-h-11" onClick={limpar}>Esvaziar</button>}
            {fechada && <button type="button" className="texto-link min-h-11 max-lg:hidden" onClick={() => fechar(false)}>Abrir a caixa</button>}
          </div>
          <div className="mt-auto pt-2 max-lg:hidden">{conta('')}</div>
        </div>

        <Bandeja espacos={espacos} lugares={lugares} fechada={fechada} tocar={(i) => trocar(i, null)} dentro={<Dentro s={saborPor(vista)} n={n} cheia={cheia} />} fora={<Fora espacos={espacos} />} />

        <div className="fileira-cartao">
          <h2 className="sr-only">Escolha as barras</h2>
          <ul ref={fileira} className="fileira">
            {sabores.map((s) => <Lugar key={s.id} s={s} q={quantos(espacos, s.id)} um={um} total={total} por={por} tirar={tirar} olhar={olhar} />)}
          </ul>
        </div>

        <div className="oficina-abrir lg:hidden">{fechada && <button type="button" className="texto-link min-h-11" onClick={() => fechar(false)}>Abrir a caixa</button>}</div>
        <div className="barra-caixa lg:hidden" data-mini={!aVista || undefined}>
          <div className="barra-mini" inert={aVista}><Mini espacos={espacos} lugares={mini} ver={verCaixa} /></div>
          <div className="barra-conta">{conta('botao-branco')}</div>
        </div>
      </section>
      <DeliveryPicker />
    </>
  );
}
