import { useCallback, useEffect, useState } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { type Espacos, TAMANHOS } from './caixa-regras.ts';
import { type Dados, type Endereco, semDados, semEndereco, so } from './formulario.ts';
import { type Cotacao, type Cupom, type Item, MAX_CAIXAS, juntar, quantasCaixas } from './pedido.ts';
import { saborPor } from './sabores.ts';
import { type Acesso, cotar } from './servidor.ts';

const novoId = () => Math.random().toString(36).slice(2, 9);

/* ---------- o carrinho: caixas fechadas, prontas para ir ---------- */
type Carrinho = { itens: Item[]; cupom: Cupom | null; /** Falso quando já são caixas iguais demais. */ por: (e: Espacos) => boolean; quantidade: (id: string, q: number) => void; tirar: (id: string) => void; usarCupom: (c: Cupom | null) => void; limpar: () => void };
export const useCarrinho = create<Carrinho>()(persist((set, get) => ({
  itens: [], cupom: null,
  por: (e) => { const antes = get().itens, itens = juntar(antes, e, novoId()); set({ itens }); return quantasCaixas(itens) > quantasCaixas(antes); },
  quantidade: (id, q) => set({ itens: get().itens.map((i) => (i.id === id ? { ...i, q: Math.max(1, Math.min(MAX_CAIXAS, q)) } : i)) }),
  tirar: (id) => set({ itens: get().itens.filter((i) => i.id !== id) }),
  usarCupom: (cupom) => set({ cupom }),
  limpar: () => set({ itens: [], cupom: null }),
}), {
  name: 'jibbo-carrinho',
  partialize: ({ itens, cupom }) => ({ itens, cupom }),
  // o que veio do navegador pode ser antigo: só fica caixa cheia, de um tamanho e com sabores que existem. Se ainda há estoque, quem diz é a API
  merge: (salvo, atual) => {
    const s = salvo as Partial<Carrinho> | undefined, itens = Array.isArray(s?.itens) ? s.itens : [], c = s?.cupom;
    return { ...atual, cupom: c && typeof c === 'object' && c.codigo && typeof c.porcento === 'number' ? c : null, itens: itens.filter((i) => Array.isArray(i?.espacos) && (TAMANHOS as readonly number[]).includes(i.espacos.length) && i.espacos.every((x) => saborPor(x)) && i.q >= 1 && i.q <= MAX_CAIXAS) };
  },
}));

/* ---------- quem compra, para onde vai e os pedidos feitos aqui ---------- */
type Compra = {
  dados: Dados; enderecos: Endereco[]; /** O endereço escolhido, entre os guardados. */ endereco: string; /** O que está sendo escrito agora. Nulo quando a pessoa só escolhe. */ rascunho: Endereco | null;
  /** O último CEP que a pessoa escreveu, aqui ou na consulta do carrinho. */ cep: string;
  dia: string; metodo: string; recado: string; guardar: boolean; /** Do mais novo para o mais velho. O pedido em si fica no servidor. */ pedidos: Acesso[];
  mudar: (p: Partial<Compra>) => void; fecharRascunho: () => void; tirarEndereco: (id: string) => void; lembrar: (a: Acesso) => void; esquecer: (numero: string) => void;
};
/* Sem o "guardar", tudo some quando a aba fecha. O CPF não é gravado em nenhum dos dois casos, e o cartão nem passa por aqui. */
const cofre = {
  getItem: (n: string) => localStorage.getItem(n) ?? sessionStorage.getItem(n),
  setItem: (n: string, v: string) => { const fica = (JSON.parse(v) as { state: { guardar: boolean } }).state.guardar; (fica ? localStorage : sessionStorage).setItem(n, v); (fica ? sessionStorage : localStorage).removeItem(n); },
  removeItem: (n: string) => { localStorage.removeItem(n); sessionStorage.removeItem(n); },
};
export const useCompra = create<Compra>()(persist((set, get) => ({
  dados: semDados, enderecos: [], endereco: '', rascunho: semEndereco, cep: '', dia: '', metodo: 'van', recado: '', guardar: false, pedidos: [],
  mudar: (p) => set(p),
  fecharRascunho: () => {
    const { rascunho: r, enderecos } = get(); if (!r) return;
    const pronto = { ...r, id: r.id || novoId() };
    set({ rascunho: null, endereco: pronto.id, cep: pronto.cep, enderecos: enderecos.some((e) => e.id === pronto.id) ? enderecos.map((e) => (e.id === pronto.id ? pronto : e)) : [...enderecos, pronto] });
  },
  tirarEndereco: (id) => { const enderecos = get().enderecos.filter((e) => e.id !== id); set({ enderecos, endereco: get().endereco === id ? enderecos[0]?.id ?? '' : get().endereco, rascunho: enderecos.length ? null : semEndereco }); },
  lembrar: ({ numero, chave }) => { const p = get().pedidos; if (!p.some((x) => x.numero === numero && x.chave === chave)) set({ pedidos: [{ numero, chave }, ...p.filter((x) => x.numero !== numero)].slice(0, 12) }); },
  esquecer: (numero) => set({ pedidos: get().pedidos.filter((x) => x.numero !== numero) }),
}), {
  name: 'jibbo-compra', version: 2, storage: createJSONStorage(() => cofre),
  // a versão 1 guardava o pedido inteiro, de quando ainda não havia servidor
  migrate: (velho) => { const { pedido: _, ...resto } = velho as Record<string, unknown>; return { ...resto, pedidos: [] } as never; },
  partialize: ({ dados, enderecos, endereco, rascunho, cep, recado, guardar, pedidos }) => ({ dados: { ...dados, cpf: '' }, enderecos, endereco, rascunho, cep, recado, guardar, pedidos }),
}));
/** O endereço que vale agora: o que está sendo escrito ou o escolhido. */
export const enderecoAtual = (c: Pick<Compra, 'rascunho' | 'enderecos' | 'endereco'>) => c.rascunho ?? c.enderecos.find((e) => e.id === c.endereco);

/* ---------- quanto custa e quando chega ---------- */
export type Consulta = { cotacao: Cotacao | null; /** A API não respondeu para este CEP. */ fora: boolean; refazer: () => void };
/** A cotação do CEP, refeita a cada minuto: às 14h a van do dia seguinte fecha com a página aberta. */
export function useCotacao(cep: string, agora: Date): Consulta {
  const d = so(cep), minuto = Math.floor(agora.getTime() / 60_000), [volta, setVolta] = useState(0), [r, setR] = useState<{ cep: string; cotacao: Cotacao | null; fora: boolean }>({ cep: '', cotacao: null, fora: false });
  useEffect(() => {
    if (d.length !== 8) return;
    const c = new AbortController();
    cotar(d, c.signal).then((cotacao) => setR({ cep: d, cotacao, fora: false }), () => { if (!c.signal.aborted) setR((x) => ({ cep: d, cotacao: x.cep === d ? x.cotacao : null, fora: true })); });
    return () => c.abort();
  }, [d, minuto, volta]);
  const refazer = useCallback(() => setVolta((v) => v + 1), []);
  return r.cep === d && d.length === 8 ? { cotacao: r.cotacao, fora: r.fora && !r.cotacao, refazer } : { cotacao: null, fora: false, refazer };
}
