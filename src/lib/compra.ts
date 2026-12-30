import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { type Espacos, TAMANHOS } from './caixa-regras.ts';
import { type Dados, type Endereco, semDados, semEndereco } from './formulario.ts';
import { type Item, MAX_CAIXAS, type contas, cupomDe, juntar, quantasCaixas } from './pedido.ts';
import { saborPor } from './sabores.ts';

const novoId = () => Math.random().toString(36).slice(2, 9);

/* ---------- o carrinho: caixas fechadas, prontas para ir ---------- */
type Carrinho = { itens: Item[]; cupom: string | null; /** Falso quando já são caixas iguais demais. */ por: (e: Espacos) => boolean; quantidade: (id: string, q: number) => void; tirar: (id: string) => void; usarCupom: (codigo: string | null) => boolean; limpar: () => void };
export const useCarrinho = create<Carrinho>()(persist((set, get) => ({
  itens: [], cupom: null,
  por: (e) => { const antes = get().itens, itens = juntar(antes, e, novoId()); set({ itens }); return quantasCaixas(itens) > quantasCaixas(antes); },
  quantidade: (id, q) => set({ itens: get().itens.map((i) => (i.id === id ? { ...i, q: Math.max(1, Math.min(MAX_CAIXAS, q)) } : i)) }),
  tirar: (id) => set({ itens: get().itens.filter((i) => i.id !== id) }),
  usarCupom: (codigo) => { const c = cupomDe(codigo); if (codigo && !c) return false; set({ cupom: c?.codigo ?? null }); return true; },
  limpar: () => set({ itens: [], cupom: null }),
}), {
  name: 'jibbo-carrinho',
  partialize: ({ itens, cupom }) => ({ itens, cupom }),
  // o que veio do navegador pode ser antigo: só fica caixa cheia, de um tamanho que existe e com sabores à venda
  merge: (salvo, atual) => {
    const s = salvo as Partial<Carrinho> | undefined, itens = Array.isArray(s?.itens) ? s.itens : [];
    return { ...atual, cupom: cupomDe(s?.cupom)?.codigo ?? null, itens: itens.filter((i) => Array.isArray(i?.espacos) && (TAMANHOS as readonly number[]).includes(i.espacos.length) && i.espacos.every((x) => saborPor(x)?.disponivel) && i.q >= 1 && i.q <= MAX_CAIXAS) };
  },
}));

/* ---------- quem compra, para onde vai e o último pedido ---------- */
export type Pedido = {
  numero: string; itens: Item[]; contas: ReturnType<typeof contas>; cupom: string | null;
  nome: string; email: string; endereco: Endereco; recado: string;
  entrega: { local: boolean; metodo: string; nome: string; chega: string };
  pagamento: { tipo: 'pix' | 'cartao' | 'entrega'; texto: string }; pago: boolean; pix?: { codigo: string; ate: number };
};
type Compra = {
  dados: Dados; enderecos: Endereco[]; /** O endereço escolhido, entre os guardados. */ endereco: string; /** O que está sendo escrito agora. Nulo quando a pessoa só escolhe. */ rascunho: Endereco | null;
  /** O último CEP que a pessoa escreveu, aqui ou na consulta do carrinho. */ cep: string;
  dia: string; metodo: string; recado: string; guardar: boolean; pedido: Pedido | null;
  mudar: (p: Partial<Compra>) => void; fecharRascunho: () => void; tirarEndereco: (id: string) => void;
};
/* Sem o "guardar", tudo some quando a aba fecha. O CPF não é gravado em nenhum dos dois casos, e o cartão nem passa por aqui. */
const cofre = {
  getItem: (n: string) => localStorage.getItem(n) ?? sessionStorage.getItem(n),
  setItem: (n: string, v: string) => { const fica = (JSON.parse(v) as { state: { guardar: boolean } }).state.guardar; (fica ? localStorage : sessionStorage).setItem(n, v); (fica ? sessionStorage : localStorage).removeItem(n); },
  removeItem: (n: string) => { localStorage.removeItem(n); sessionStorage.removeItem(n); },
};
export const useCompra = create<Compra>()(persist((set, get) => ({
  dados: semDados, enderecos: [], endereco: '', rascunho: semEndereco, cep: '', dia: '', metodo: 'van', recado: '', guardar: false, pedido: null,
  mudar: (p) => set(p),
  fecharRascunho: () => {
    const { rascunho: r, enderecos } = get(); if (!r) return;
    const pronto = { ...r, id: r.id || novoId() };
    set({ rascunho: null, endereco: pronto.id, cep: pronto.cep, enderecos: enderecos.some((e) => e.id === pronto.id) ? enderecos.map((e) => (e.id === pronto.id ? pronto : e)) : [...enderecos, pronto] });
  },
  tirarEndereco: (id) => { const enderecos = get().enderecos.filter((e) => e.id !== id); set({ enderecos, endereco: get().endereco === id ? enderecos[0]?.id ?? '' : get().endereco, rascunho: enderecos.length ? null : semEndereco }); },
}), {
  name: 'jibbo-compra', storage: createJSONStorage(() => cofre),
  partialize: ({ dados, enderecos, endereco, rascunho, cep, recado, guardar, pedido }) => ({ dados: { ...dados, cpf: '' }, enderecos, endereco, rascunho, cep, recado, guardar, pedido }),
}));
/** O endereço que vale agora: o que está sendo escrito ou o escolhido. */
export const enderecoAtual = (c: Pick<Compra, 'rascunho' | 'enderecos' | 'endereco'>) => c.rascunho ?? c.enderecos.find((e) => e.id === c.endereco);
