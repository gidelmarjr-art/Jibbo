import { useEffect } from 'react';
import { flushSync } from 'react-dom';
import { create } from 'zustand';
import { nomeDe, quantosSabores, saborPor, sabores } from './sabores.ts';
import { useVitrine } from './loja.ts';
import { guardarLugares, limparVoo, pousar } from './voo.ts';

/* A inicial tem endereço para cada parte: /favoritos, /sabor/:id, /calculadora, /momentos, /nossa-historia e /duvidas.
   A de sabores fica em /sabores, com /sabores/:id para uma barra e /nutricao (ou /nutricao/:id) para o rótulo.
   A de fazer a caixa fica em /minha-caixa. A compra tem /carrinho, /entrega (com /como-chega embaixo) e /pagamento.
   Depois dela vêm /pedido/JB-XXXXXX e /acompanhar. /privacidade e /trocas são de texto, e /painel é o lado da loja. */
const SECOES = ['favoritos', 'nutricao', 'calculadora', 'momentos', 'nossa-historia', 'como-chega', 'duvidas'] as const;
const BASE = `Jibbo | Barra de proteína em ${quantosSabores} sabores`;
export const semMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

type Pagina = 'inicio' | 'sabores' | 'caixa' | 'carrinho' | 'entrega' | 'pagamento' | 'pedido' | 'privacidade' | 'trocas' | 'painel';
const PAGINAS = new Map<string, Pagina>([['sabores', 'sabores'], ['nutricao', 'sabores'], ['minha-caixa', 'caixa'], ['carrinho', 'carrinho'], ['entrega', 'entrega'], ['como-chega', 'entrega'], ['pagamento', 'pagamento'], ['pedido', 'pedido'], ['acompanhar', 'pedido'], ['privacidade', 'privacidade'], ['trocas', 'trocas'], ['painel', 'painel']]);
const TITULOS = new Map([['sabores', `Os ${quantosSabores} sabores | Jibbo`], ['nutricao', 'Rótulo | Jibbo'], ['minha-caixa', 'Faça a sua caixa | Jibbo'], ['carrinho', 'Carrinho | Jibbo'], ['entrega', 'Entrega | Jibbo'], ['como-chega', 'Como a caixa chega | Jibbo'], ['pagamento', 'Pagamento | Jibbo'], ['pedido', 'Seu pedido | Jibbo'], ['acompanhar', 'Acompanhar o pedido | Jibbo'], ['privacidade', 'Privacidade | Jibbo'], ['trocas', 'Trocas e devoluções | Jibbo'], ['painel', 'Painel da loja | Jibbo']]);
const paginaDe = (caminho: string): Pagina => PAGINAS.get(caminho.split('/')[1]!) ?? 'inicio';
/** A página de agora, e se as barras ainda estão voando de uma para a outra. */
export const usePagina = create<{ pagina: Pagina; caminho: string; voando: boolean }>()(() => ({ pagina: paginaDe(location.pathname), caminho: location.pathname, voando: /^\/sabores/.test(location.pathname) && !semMovimento() }));

/** Quanto rolar para a coluna aberta aparecer inteira, sem ficar atrás do topo. Com "de cima", conta a partir do começo da página. */
function ateAberta(deCima = false) {
  const r = document.querySelector('.coluna[data-ativa="true"]')?.getBoundingClientRect();
  if (!r) return 0;
  const sobra = r.bottom - innerHeight + 20;
  return deCima || sobra > 0 ? Math.min(r.top - 110, sobra) : Math.min(0, r.top - 110);
}

function mostrar(caminho: string, suave: boolean) {
  const [, a = '', b] = caminho.split('/');
  const sabor = ['sabor', 'sabores', 'nutricao'].includes(a) ? saborPor(b) : undefined;
  if (sabor) useVitrine.getState().ir(sabor.id);
  document.title = sabor ? `${nomeDe(sabor)} | Jibbo` : TITULOS.get(a) ?? BASE;
  const alvo = document.getElementById(a === 'sabor' && sabor ? 'favoritos' : (SECOES as readonly string[]).includes(a) ? a : '');
  let top = alvo ? alvo.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(alvo).scrollMarginTop) || 0) : 0;
  if (a === 'sabores' && sabor) top = Math.max(0, scrollY + ateAberta(true));
  scrollTo({ top, behavior: suave && !semMovimento() ? 'smooth' : 'instant' });
  if (alvo && suave) alvo.focus({ preventScroll: true });
}

/** Troca de página: as barras que estão na tela voam para o lugar delas na outra. */
let trocas = 0;
async function assentar(montar: boolean, partida = new Map() as ReturnType<typeof guardarLugares>) {
  const vez = ++trocas;
  await pousar(partida, montar);
  if (vez !== trocas) return;
  flushSync(() => usePagina.setState({ voando: false }));
  limparVoo();
}
function trocarPagina(caminho: string, posicionar: () => void) {
  const pagina = paginaDe(caminho), voa = !semMovimento() && !/^\/(nutricao|carrinho|entrega|como-chega|pagamento|pedido|acompanhar|privacidade|trocas|painel)/.test(caminho), partida = voa ? guardarLugares() : new Map();
  limparVoo();
  // o sabor muda antes da página: as colunas já nascem no tamanho certo, e as barras sabem onde pousar
  useVitrine.getState().ir(caminho.split('/')[2] ?? '');
  flushSync(() => usePagina.setState({ pagina, caminho, voando: voa && (pagina === 'sabores' || partida.size > 0) }));
  posicionar();
  void assentar(voa && pagina === 'sabores', partida);
}

export function ir(caminho: string) {
  if (location.pathname !== caminho) { history.replaceState({ y: scrollY }, ''); history.pushState(null, '', caminho); }
  if (paginaDe(caminho) === usePagina.getState().pagina) { usePagina.setState({ caminho }); return mostrar(caminho, true); }
  trocarPagina(caminho, () => { mostrar(caminho, false); (document.getElementById(caminho.split('/')[1]!) ?? document.querySelector<HTMLElement>('main > section'))?.focus({ preventScroll: true }); });
}
/** Na página de sabores: a barra escolhida vale para as colunas e para o rótulo, e o endereço acompanha. */
export function escolherBarra(id: string, parte: 'sabores' | 'nutricao') {
  useVitrine.getState().ir(id);
  history.replaceState(null, '', `/${parte}/${id}`);
  document.title = `${nomeDe(saborPor(id)!)} | Jibbo`;
  // depois que a coluna termina de abrir, garante que ela cabe na tela
  if (parte === 'sabores') setTimeout(() => { const d = ateAberta(); if (d) scrollBy({ top: d, behavior: semMovimento() ? 'instant' : 'smooth' }); }, semMovimento() ? 0 : 640);
}
/** Troca de sabor nos favoritos: o endereço acompanha, sem encher o histórico. */
export function irParaSabor(id: string) {
  useVitrine.getState().ir(id);
  const s = saborPor(id)!;
  history.replaceState(null, '', `/sabor/${id}`);
  document.title = `${nomeDe(s)} | Jibbo`;
}

/** Sabor anterior ou próximo, em círculo. */
export function andarSabor(passo: 1 | -1) {
  const i = sabores.findIndex((s) => s.id === useVitrine.getState().id);
  irParaSabor(sabores[(i + passo + sabores.length) % sabores.length]!.id);
}

/** Clique em link interno sem recarregar. Ctrl, Shift e botão do meio continuam do navegador. */
export const link = (caminho: string, depois?: () => void) => ({
  href: caminho,
  onClick: (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault(); depois?.(); ir(caminho);
  },
});

export function useRota() {
  useEffect(() => {
    history.scrollRestoration = 'manual';
    const chegada = location.pathname, gestos = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
    let mexeu = false;
    const parar = () => { mexeu = true; };
    if (chegada !== '/') {
      gestos.forEach((g) => addEventListener(g, parar, { passive: true, once: true }));
      mostrar(chegada, false);
      if (usePagina.getState().voando) void assentar(true);
      // as letras da marca chegam depois e mudam as alturas: acerta a posição, se a pessoa ainda não mexeu
      void document.fonts.ready.then(() => { if (!mexeu && location.pathname === chegada) mostrar(chegada, false); });
    }
    const voltar = (e: PopStateEvent) => {
      const c = location.pathname, y = (e.state as { y?: number } | null)?.y;
      const posicionar = () => { mostrar(c, false); if (typeof y === 'number') scrollTo({ top: y, behavior: 'instant' }); };
      if (paginaDe(c) === usePagina.getState().pagina) { usePagina.setState({ caminho: c }); posicionar(); } else trocarPagina(c, posicionar);
    };
    addEventListener('popstate', voltar);
    return () => { mexeu = true; removeEventListener('popstate', voltar); gestos.forEach((g) => removeEventListener(g, parar)); };
  }, []);
}
