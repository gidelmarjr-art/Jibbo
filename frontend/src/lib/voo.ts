import type { Espacos } from './caixa-regras.ts';
import { semMovimento } from './rota.ts';
import { saborPor } from './sabores.ts';

/** A embalagem salta do botão até "Minha caixa", no topo. */
export function voarParaCaixa(de: HTMLElement, foto: string) {
  const alvo = document.querySelector<HTMLElement>('[data-caixa]');
  if (!alvo || semMovimento()) return;
  const a = de.getBoundingClientRect(), b = alvo.getBoundingClientRect(), img = new Image();
  img.src = `/img/${foto}-embalagem.webp`; img.alt = '';
  Object.assign(img.style, { position: 'fixed', zIndex: '70', height: '150px', left: `${a.left + a.width / 2 - 20}px`, top: `${a.top - 60}px`, pointerEvents: 'none' });
  document.body.append(img);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + 15);
  img.animate([
    { transform: 'translateY(40px) scale(.7)', opacity: 0 },
    { transform: 'translateY(-30px)', opacity: 1, offset: 0.3, easing: 'cubic-bezier(.6,0,.7,.4)' },
    { transform: `translate(${dx}px, ${dy}px) rotate(90deg) scale(.2)`, opacity: 1 },
  ], { duration: 750, easing: 'cubic-bezier(.16,1,.3,1)' }).finished.finally(() => {
    img.remove();
    alvo.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.09)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' });
  });
}

/* ---------- do leque para as colunas, e de volta ----------
   As duas páginas marcam as embalagens com data-barra. Antes da troca, guardamos onde cada uma está;
   depois da troca, cópias delas voam desses lugares até os novos, por cima da página. */
type Lugar = { x: number; y: number; h: number; giro: number };
export type Lugares = Map<string, Lugar>;
const PROPORCAO = 272 / 1000;

const giroDe = (el: HTMLElement) => {
  let g = 0;
  for (let e: HTMLElement | null = el; e && e !== document.body; e = e.parentElement) {
    const c = getComputedStyle(e);
    if (c.rotate !== 'none') g += parseFloat(c.rotate);
    if (c.transform !== 'none') { const m = new DOMMatrix(c.transform); g += (Math.atan2(m.b, m.a) * 180) / Math.PI; }
  }
  return g;
};
const lugarDe = (el: HTMLElement): Lugar => {
  const r = el.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2, h: Math.min(el.offsetHeight, el.offsetWidth / PROPORCAO), giro: giroDe(el) };
};
const barras = () => [...document.querySelectorAll<HTMLImageElement>('[data-barra]')];
const naTela = (l: Lugar) => l.y > 0 && l.y < innerHeight;

/** Onde as barras estão agora. Vazio quando quase nenhuma aparece na tela. */
export function guardarLugares(): Lugares {
  const l: Lugares = new Map(barras().map((b) => [b.dataset.barra!, lugarDe(b)]));
  return [...l.values()].filter(naTela).length >= 3 ? l : new Map();
}

/** Para quem chega às colunas sem passar pelo leque: um leque fechado, saindo de baixo da tela. */
const dobrado = (i: number, n: number): Lugar => {
  const h = Math.min(innerHeight * 0.4, 380), g = (i - (n - 1) / 2) * 5, a = (g * Math.PI) / 180;
  return { x: innerWidth / 2 + Math.sin(a) * h * 1.6, y: innerHeight + h * 1.9 - Math.cos(a) * h * 1.6, h, giro: g };
};

let parar = () => {};
/** Leva as barras dos lugares guardados até onde elas estão na página de agora. Resolve quando a última pousa. */
export async function pousar(partida: Lugares, montar: boolean): Promise<void> {
  parar();
  let viva = true;
  const alvos = barras(), camada = document.createElement('div');
  parar = () => { viva = false; camada.remove(); };
  if (!alvos.length || (!partida.size && !montar)) return;
  if (!partida.size) await Promise.race([Promise.all(alvos.map((a) => a.decode().catch(() => {}))), new Promise((ok) => setTimeout(ok, 2500))]);
  if (!viva) return;
  const destinos = alvos.map(lugarDe);
  if (!destinos.some(naTela)) return;
  camada.className = 'voo'; camada.setAttribute('aria-hidden', 'true');
  camada.style.height = `${document.documentElement.scrollHeight}px`;
  document.body.append(camada);
  const fim = alvos.map((alvo, i) => {
    const para = destinos[i]!, de = partida.get(alvo.dataset.barra!) ?? dobrado(i, alvos.length), w = para.h * PROPORCAO;
    const caixa = document.createElement('div'), img = new Image(), tempo = { duration: 950, delay: i * 24, fill: 'both' } as const;
    img.decoding = 'sync'; img.src = alvo.currentSrc || alvo.src; img.alt = '';
    Object.assign(caixa.style, { left: `${para.x - w / 2}px`, top: `${para.y + scrollY - para.h / 2}px`, width: `${w}px`, height: `${para.h}px` });
    caixa.append(img); camada.append(caixa);
    // na horizontal e na vertical com ritmos diferentes, o caminho vira uma curva
    caixa.animate({ translate: [`${de.x - para.x}px 0`, '0 0'] }, { ...tempo, easing: 'cubic-bezier(.6,0,.12,1)' });
    img.animate({ rotate: [`${de.giro}deg`, `${para.giro}deg`], scale: [de.h / para.h, 1] }, { ...tempo, easing: 'cubic-bezier(.5,0,.14,1)' });
    return img.animate({ translate: [`0 ${de.y - para.y}px`, '0 0'] }, { ...tempo, easing: 'cubic-bezier(.35,-.12,.2,1)' }).finished;
  });
  // se o navegador segurar a animação (aba escondida, aparelho lento), a página não fica esperando por ela
  await Promise.race([Promise.all(fim).catch(() => {}), new Promise((ok) => setTimeout(ok, 1700))]);
}
export const limparVoo = () => parar();

/* ---------- da fileira para a caixa, e de volta ----------
   Compara a caixa de antes com a de agora: a barra que entrou salta da fileira e deita no espaço dela; a que saiu volta a ficar em pé. */
export function revoada(antes: Espacos, agora: Espacos, caixa: HTMLElement, fileira: HTMLElement) {
  if (antes === agora || antes.length !== agora.length || semMovimento() || document.hidden) return;
  const viagens = agora.flatMap((id, i) => [...(antes[i] && antes[i] !== id && !id ? [{ i, id: antes[i], entra: false }] : []), ...(id && antes[i] !== id ? [{ i, id, entra: true }] : [])]);
  const espera = Math.min(55, 520 / viagens.length), subiu = new Set<string>();
  viagens.forEach(({ i, id, entra }, ordem) => {
    const filho = caixa.children[i] as HTMLElement | undefined, lugar = filho?.querySelector<HTMLElement>('.espaco') ?? filho, emPe = fileira.querySelector<HTMLImageElement>(`[data-barra="${id}"]`);
    if (!lugar || !emPe) return;
    const a = emPe.getBoundingClientRect(), b = lugar.getBoundingClientRect();
    // na miniatura da caixa, presa embaixo no celular, a barra chega em pé e o voo não acompanha a rolagem
    const naMini = b.height > b.width, k = a.height / (naMini ? b.height : b.width);
    // a barra que está fora da tela sai da beirada
    const dx = Math.min(innerWidth + 40, Math.max(-40, a.x + a.width / 2)) - (b.x + b.width / 2), dy = Math.min(innerHeight + 80, Math.max(-80, a.y + a.height / 2)) - (b.y + b.height / 2);
    const viajante = document.createElement('div'), img = new Image(), tempo = { duration: entra ? 640 : 460, delay: ordem * espera, fill: 'both' } as const;
    viajante.className = 'viajante'; viajante.setAttribute('aria-hidden', 'true');
    img.src = `/img/${saborPor(id)!.foto}-${naMini ? 'embalagem' : 'deitada'}.webp`; img.alt = '';
    Object.assign(viajante.style, { position: naMini ? 'fixed' : 'absolute', left: `${b.x}px`, top: `${b.y + (naMini ? 0 : scrollY)}px`, width: `${b.width}px`, height: `${b.height}px` });
    viajante.append(img); document.body.append(viajante);
    const anda = (q: [string, string]) => (entra ? q : q.toReversed());
    viajante.animate({ translate: anda([`${dx}px 0`, '0 0']) }, { ...tempo, easing: entra ? 'cubic-bezier(.55,0,.2,1)' : 'cubic-bezier(.4,0,.6,1)' });
    img.animate({ rotate: anda([naMini ? '-14deg' : '-90deg', '0deg']), scale: anda([`${k}`, '1']) }, { ...tempo, easing: 'cubic-bezier(.45,0,.15,1)' });
    if (!entra) img.animate({ opacity: [1, 1, 0] }, tempo);
    // primeiro para cima, depois para o lado: sai da fileira sem atropelar as vizinhas
    void img.animate({ translate: anda([`0 ${dy}px`, '0 0']) }, { ...tempo, easing: entra ? 'cubic-bezier(.2,.75,.25,1)' : 'cubic-bezier(.6,0,.8,.4)' }).finished.finally(() => viajante.remove());
    if (!entra) return;
    lugar.querySelector('img')?.animate({ opacity: [0, 0] }, { duration: tempo.duration + tempo.delay });
    // e a próxima da fila sobe no lugar da que saiu
    if (!subiu.has(id)) emPe.animate([{ translate: '0 45%', opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 520, delay: tempo.delay + 90, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
    subiu.add(id);
  });
}
