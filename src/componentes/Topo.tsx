import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { cheios } from '../lib/caixa-regras.ts';
import { useCarrinho } from '../lib/compra.ts';
import { useCaixa } from '../lib/loja.ts';
import { quantasCaixas } from '../lib/pedido.ts';
import { link, usePagina } from '../lib/rota.ts';
import type { Fase } from './Abertura.tsx';
import { Marca } from './Marca.tsx';

const LINKS = [['Favoritos', '/favoritos'], ['Sabores', '/sabores'], ['Rótulo', '/nutricao'], ['Nossa história', '/nossa-historia'], ['Entrega', '/entrega'], ['Dúvidas', '/duvidas']] as const;

/** A seção que está no meio da tela, para marcar o link dela. */
function useSecaoAtual(pagina: string) {
  const [atual, setAtual] = useState('');
  useEffect(() => {
    const o = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setAtual(e.target.id); }), { rootMargin: '-45% 0px -54% 0px' });
    document.querySelectorAll('main > section').forEach((s) => o.observe(s));
    return () => o.disconnect();
  }, [pagina]);
  return atual;
}

/** Na abertura, o topo entra logo como pílula, que se lê no branco e no azul, e só se solta quando as portas já saíram. */
const PORTAS_MS = 2050;

export function Topo({ fase }: { fase: Fase }) {
  const [menu, setMenu] = useState(false), [rolou, setRolou] = useState(false), pagina = usePagina((s) => s.pagina);
  const [portas, setPortas] = useState(false), abrindo = fase === 'abrindo';
  useEffect(() => { if (!abrindo) return; const id = setTimeout(() => setPortas(true), PORTAS_MS); return () => clearTimeout(id); }, [abrindo]);
  const solto = rolou || pagina !== 'inicio' || fase === 'espera' || (abrindo && !portas), atual = useSecaoAtual(pagina), espacos = useCaixa((s) => s.espacos), caixas = useCarrinho((s) => quantasCaixas(s.itens)), { scrollY } = useScroll(), botao = useRef<HTMLButtonElement>(null);
  useMotionValueEvent(scrollY, 'change', (y) => setRolou(y > 24));
  useEffect(() => {
    document.documentElement.classList.toggle('trancado', menu);
    if (!menu) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setMenu(false); botao.current?.focus(); } };
    addEventListener('keydown', esc);
    return () => { removeEventListener('keydown', esc); document.documentElement.classList.remove('trancado'); };
  }, [menu]);
  return (
    <>
      <header className={`topo ${fase === 'aberta' ? '' : 'na-abertura'} ${solto && !menu ? 'na-pilula' : 'text-fundo'}`}>
        <a {...link('/', () => setMenu(false))} className="min-w-0 justify-self-start overflow-x-clip text-[2.375rem] leading-none max-[380px]:text-[2.125rem]" aria-label="Jibbo, início"><Marca /></a>
        <nav aria-label="Principal" className="hidden lg:flex">
          {LINKS.map(([n, p]) => <a key={p} {...link(p)} aria-current={p === `/${atual}` ? 'location' : undefined} className="flex h-10 items-center rounded-full px-3.5 font-semibold transition-colors hover:bg-current/12 aria-[current]:bg-current/12">{n}</a>)}
        </nav>
        <div className="flex shrink-0 items-center gap-2 justify-self-end">
          <a {...link('/minha-caixa', () => setMenu(false))} data-caixa className={`botao min-h-11! gap-3! px-5! py-0! max-[380px]:gap-2! max-[380px]:px-4! ${solto && !menu ? '' : 'botao-branco'}`}>
            <span className="whitespace-nowrap max-[479px]:hidden">Minha caixa</span><span className="max-[345px]:sr-only min-[480px]:hidden">Caixa</span> <span className="numero" aria-label={`${cheios(espacos)} de ${espacos.length} barras`}>{cheios(espacos)}/{espacos.length}</span>
          </a>
          <a {...link('/carrinho', () => setMenu(false))} className="carrinho-topo" aria-label={caixas ? `Carrinho, ${caixas} ${caixas > 1 ? 'caixas' : 'caixa'}` : 'Carrinho vazio'}>
            <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round"><path d="M5.5 8.5h13l-1 11.5h-11zM8.75 11V7a3.25 3.25 0 0 1 6.5 0v4" /></svg>
            {caixas > 0 && <span key={caixas} aria-hidden className="numero">{caixas}</span>}
          </a>
          <button ref={botao} type="button" className="grid size-11 place-items-center rounded-full lg:hidden" aria-expanded={menu} aria-label={menu ? 'Fechar o menu' : 'Abrir o menu'} onClick={() => setMenu(!menu)}>
            <span aria-hidden className="relative block h-3.5 w-7">
              <i className={`absolute left-0 block h-[3px] w-full rounded-full bg-current transition-[top,rotate] duration-300 ${menu ? 'top-1.5 rotate-45' : 'top-0'}`} />
              <i className={`absolute left-0 block h-[3px] w-full rounded-full bg-current transition-[top,rotate] duration-300 ${menu ? 'top-1.5 -rotate-45' : 'top-3'}`} />
            </span>
          </button>
        </div>
      </header>
      <AnimatePresence>
        {menu && (
          <motion.div className="fixed inset-0 z-40 text-fundo lg:hidden" exit={{ opacity: 1, transition: { duration: 0.5 } }}>
            {(['-100%', '100%'] as const).map((x, i) => <motion.div key={x} className={`absolute inset-y-0 w-[50.1%] bg-noite ${i ? 'right-0' : 'left-0'}`} initial={{ x }} animate={{ x: 0 }} exit={{ x }} transition={{ duration: 0.5, ease: [0.76, 0, 0.18, 1] }} />)}
            <motion.nav aria-label="Menu" className="margem absolute inset-0 flex flex-col justify-center" exit={{ opacity: 0, transition: { duration: 0.15 } }}>
              {LINKS.map(([n, p], i) => (
                <span key={p} className="overflow-hidden"><motion.a {...link(p, () => { document.documentElement.classList.remove('trancado'); setMenu(false); })} className="titulo block py-2 whitespace-nowrap text-[clamp(2.75rem,14.4vw,5rem)]" initial={{ y: '110%' }} animate={{ y: 0 }} transition={{ delay: 0.3 + i * 0.06, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}>{n}</motion.a></span>
              ))}
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
