import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { type Espacos, MAIOR, type Tamanho, adaptar, cheios, colocar, completar, encher, redimensionar, tirar, vazia } from './caixa-regras.ts';
import { nomeDe, saborPor, sabores } from './sabores.ts';

/** O sabor que está na hero. A cor dele vale para a página toda. */
type Vitrine = { id: string; ir: (id: string) => void };
export const useVitrine = create<Vitrine>()((set, get) => ({
  // quem chega por /sabor/:id ou /sabores/:id já começa no sabor do endereço
  id: saborPor(location.pathname.split('/')[2])?.id ?? sabores[0]!.id,
  ir: (id) => { if (saborPor(id) && id !== get().id) set({ id }); },
}));

/** O aviso curto que desce do botão da caixa. */
type Aviso = { n: number; texto: string; acao?: { nome: string; fazer: () => void } };
export const useAviso = create<{ aviso: Aviso | null; avisar: (texto: string, acao?: Aviso['acao']) => void; fechar: () => void }>()((set, get) => ({
  aviso: null,
  avisar: (texto, acao) => set({ aviso: { n: (get().aviso?.n ?? 0) + 1, texto, acao } }),
  fechar: () => set({ aviso: null }),
}));

const disponiveis = sabores.filter((s) => s.disponivel).map((s) => s.id);
type Caixa = {
  espacos: Espacos;
  colocar: (id: string, n?: number) => void;
  tirar: (id: string) => void;
  trocar: (i: number, id: string | null) => void;
  tamanho: (t: Tamanho) => void;
  encher: (id: string) => void;
  completar: () => void;
  esvaziar: () => void;
};
export const useCaixa = create<Caixa>()(persist((set, get) => ({
  espacos: vazia(8),
  colocar: (id, n = 1) => {
    const s = saborPor(id); if (!s?.disponivel) return;
    const r = colocar(get().espacos, id, n), { avisar } = useAviso.getState();
    set({ espacos: r.espacos });
    if (r.sobraram) avisar(r.entraram ? `Couberam ${r.entraram} de ${n}. A caixa de ${MAIOR} está cheia.` : `A caixa de ${MAIOR} está cheia. Tire uma barra para trocar.`);
    else if (r.cresceu) avisar(`Sua caixa passou para ${r.espacos.length} barras.`);
    else avisar(`${n > 1 ? `${n} barras de ` : ''}${nomeDe(s)} na caixa. ${cheios(r.espacos)} de ${r.espacos.length}.`);
  },
  tirar: (id) => set({ espacos: tirar(get().espacos, id) }),
  trocar: (i, id) => set({ espacos: get().espacos.with(i, id) }),
  tamanho: (t) => {
    const antes = get().espacos, r = redimensionar(antes, t);
    set({ espacos: r.espacos });
    if (r.sairam) useAviso.getState().avisar(r.sairam > 1 ? `${r.sairam} barras não couberam e saíram.` : '1 barra não coube e saiu.', { nome: 'Desfazer', fazer: () => set({ espacos: antes }) });
  },
  encher: (id) => { if (saborPor(id)?.disponivel) set({ espacos: encher(get().espacos, id) }); },
  // o mix sorteia a ordem, senão os últimos sabores da lista nunca entrariam em uma caixa pequena. Com a caixa cheia, sorteia outra inteira
  completar: () => set({ espacos: completar(get().espacos.includes(null) ? get().espacos : vazia(get().espacos.length as Tamanho), disponiveis.map((id) => ({ id, n: Math.random() })).sort((a, b) => a.n - b.n).map((x) => x.id)) }),
  esvaziar: () => set({ espacos: vazia(get().espacos.length as Tamanho) }),
}), {
  name: 'jibbo-caixa',
  partialize: (s) => ({ espacos: s.espacos }),
  // o que veio do navegador pode ser de uma versão antiga: só entra o que ainda existe
  merge: (salvo, atual) => {
    const e = (salvo as { espacos?: unknown } | undefined)?.espacos;
    if (!Array.isArray(e) || !e.length) return atual;
    return { ...atual, espacos: adaptar(e.map((id) => (typeof id === 'string' && saborPor(id)?.disponivel ? id : null))) };
  },
}));
