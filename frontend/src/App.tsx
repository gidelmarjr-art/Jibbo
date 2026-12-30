import { MotionConfig } from 'motion/react';
import { Suspense, lazy, useEffect, useState } from 'react';
import { Abertura, type Fase } from './componentes/Abertura.tsx';
import { Aviso } from './componentes/Aviso.tsx';
import { Calculadora } from './componentes/Calculadora.tsx';
import { ConviteCaixa } from './componentes/ConviteCaixa.tsx';
import { Duvidas } from './componentes/Duvidas.tsx';
import { Favoritos } from './componentes/Favoritos.tsx';
import { Momentos } from './componentes/Momentos.tsx';
import { NossaHistoria } from './componentes/NossaHistoria.tsx';
import { PaginaCaixa } from './componentes/PaginaCaixa.tsx';
import { PaginaSabores } from './componentes/PaginaSabores.tsx';
import { Passos } from './componentes/Passos.tsx';
import { PaginaTexto } from './componentes/PaginaTexto.tsx';
import { PaginaCompra } from './componentes/pedido/PaginaCompra.tsx';
import { PaginaPedido } from './componentes/pedido/PaginaPedido.tsx';
import { Rodape } from './componentes/Rodape.tsx';
import { Leque } from './componentes/Leque.tsx';
import { Topo } from './componentes/Topo.tsx';
import { useSaboresDeAgora } from './lib/catalogo.ts';
import { useVitrine } from './lib/loja.ts';
import { andarSabor, link, semMovimento, usePagina, useRota } from './lib/rota.ts';
import { sabores, soltoDe } from './lib/sabores.ts';

/** O lado da loja só é baixado por quem abre /painel. */
const Painel = lazy(() => import('./painel/Painel.tsx'));

/** A abertura é só para quem chega pela porta da frente; links diretos vão direto. */
const naHero = () => location.pathname === '/';
/** As setas valem enquanto a barra está parada na tela, antes de a rolagem abrir o lado de dentro. */
const foraDosFavoritos = () => { const f = document.getElementById('favoritos'), t = f ? f.getBoundingClientRect().top / innerHeight : 9; return t > 0.4 || t < -0.75; };
const carregar = (src: string) => { const i = new Image(); i.src = src; return i.decode().catch(() => {}); };
/** Duração da abertura, da barra entrando até a tela solta. */
const ABERTURA_MS = 3100;

export function App() {
  const atual = useVitrine((s) => s.id), pagina = usePagina((s) => s.pagina), caminho = usePagina((s) => s.caminho);
  const [fase, setFase] = useState<Fase>(() => (naHero() && !semMovimento() ? 'espera' : 'aberta'));
  useRota();
  useSaboresDeAgora(pagina);

  // a abertura só começa com as fotos dela prontas; se a rede demorar, começa assim mesmo
  useEffect(() => {
    if (fase !== 'espera') return;
    let vivo = true;
    const f = sabores[0]!.foto;
    const fotos = ['barra-inteira', `${f}-esq`, `${f}-dir`, `${f}-splash`, ...[1, 2, 3, 4, 5, 6].map((n) => `${f}-solto-${n}`)].map((n) => carregar(`/img/${n}.webp`));
    void Promise.race([Promise.all([...fotos, document.fonts.load('900 100px "Big Shoulders Variable"')]), new Promise((ok) => setTimeout(ok, 3000))]).then(() => { if (vivo) setFase('abrindo'); });
    return () => { vivo = false; };
  }, [fase]);

  // durante a abertura a página não rola; qualquer toque ou tecla adianta
  useEffect(() => {
    const h = document.documentElement;
    h.classList.toggle('trancado', fase !== 'aberta');
    if (fase !== 'abrindo') return;
    const soltar = () => setFase('aberta'), id = setTimeout(soltar, ABERTURA_MS), eventos = ['pointerdown', 'keydown', 'wheel', 'touchmove'] as const;
    eventos.forEach((e) => addEventListener(e, soltar, { passive: true }));
    return () => { clearTimeout(id); eventos.forEach((e) => removeEventListener(e, soltar)); };
  }, [fase]);

  // com os favoritos na tela, as setas do teclado trocam o sabor
  useEffect(() => {
    if (fase !== 'aberta') return;
    const tecla = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || foraDosFavoritos() || document.documentElement.classList.contains('trancado')) return;
      if (e.key === 'ArrowRight') andarSabor(1); else if (e.key === 'ArrowLeft') andarSabor(-1);
    };
    addEventListener('keydown', tecla);
    return () => removeEventListener('keydown', tecla);
  }, [fase]);

  // depois de aberta, adianta as fotos dos sabores vizinhos para a troca ser instantânea
  useEffect(() => {
    if (fase !== 'aberta') return;
    const id = setTimeout(() => [1, -1, 2].forEach((passo) => {
      const s = sabores.at((sabores.findIndex((x) => x.id === atual) + passo) % sabores.length)!;
      for (const src of [...['esq', 'dir', 'splash'].map((n) => `/img/${s.foto}-${n}.webp`), ...[0, 1, 2, 3, 4, 5].map((i) => soltoDe(s, i))]) void carregar(src);
    }), 500);
    return () => clearTimeout(id);
  }, [fase, atual]);

  if (pagina === 'painel') return <MotionConfig reducedMotion="user"><Suspense fallback={null}><Painel caminho={caminho} /></Suspense><Aviso /></MotionConfig>;
  return (
    <MotionConfig reducedMotion="user">
      <a {...link('/favoritos')} className="sr-only z-[80] bg-tinta p-4 text-fundo focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Pular para os favoritos</a>
      <Topo fase={fase} />
      {pagina === 'sabores' ? <main><PaginaSabores /></main> : pagina === 'caixa' ? <main><PaginaCaixa /></main> : pagina === 'pedido' ? <main><PaginaPedido caminho={caminho} /></main> : pagina === 'privacidade' || pagina === 'trocas' ? <main><PaginaTexto qual={pagina} /></main> : pagina !== 'inicio' ? <main><PaginaCompra etapa={pagina} /></main> : <main>
        <Abertura fase={fase} />
        <Favoritos />
        <Leque />
        <Calculadora />
        <Momentos />
        <NossaHistoria />
        <Passos />
        <ConviteCaixa />
        <Duvidas />
      </main>}
      <Rodape />
      <Aviso />
    </MotionConfig>
  );
}
