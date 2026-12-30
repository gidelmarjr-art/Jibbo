/* O carrinho e a entrega, sem tela: caixas, cupom, frete por CEP e total. Preços e prazos são de exemplo. */
import { type Espacos, quantos, subtotal } from './caixa-regras.ts';
import { CORTE, METODOS, type Metodo, diaUtilDepois, diasDeEntrega, metodoAberto } from './entrega.ts';
import { so } from './formulario.ts';

const centavos = (v: number) => Math.round(v * 100) / 100;

/* ---------- carrinho ---------- */
export type Item = { id: string; espacos: Espacos; q: number };
export const MAX_CAIXAS = 10;
const mesma = (a: Espacos, b: Espacos) => a.length === b.length && [...a].sort().join() === [...b].sort().join();
/** Duas caixas com as mesmas barras viram uma linha com quantidade 2. */
export function juntar(itens: Item[], espacos: Espacos, id: string): Item[] {
  const igual = itens.find((i) => mesma(i.espacos, espacos));
  return igual ? itens.map((i) => (i === igual ? { ...i, q: Math.min(MAX_CAIXAS, i.q + 1) } : i)) : [...itens, { id, espacos, q: 1 }];
}
export const quantasCaixas = (itens: Item[]) => itens.reduce((s, i) => s + i.q, 0);
export const quantasBarras = (itens: Item[]) => itens.reduce((s, i) => s + i.q * i.espacos.length, 0);
/** O que tem na caixa, do que mais aparece para o que menos aparece. */
export const conteudo = (e: Espacos) => [...new Set(e)].filter((x): x is string => !!x).map((id) => ({ id, n: quantos(e, id) })).sort((a, b) => b.n - a.n);

/* ---------- cupom ---------- */
export type Cupom = { codigo: string; texto: string; porcento?: number; freteGratis?: boolean };
export const CUPONS: Cupom[] = [
  { codigo: 'JIBBO10', texto: '10% nas barras', porcento: 10 },
  { codigo: 'ENTREGA0', texto: 'Entrega grátis', freteGratis: true },
];
export const cupomDe = (codigo: string | null | undefined) => CUPONS.find((c) => c.codigo === codigo?.trim().toUpperCase());

export function contas(itens: Item[], preco: (id: string) => number, frete: number | null, cupom?: Cupom) {
  const sub = centavos(itens.reduce((s, i) => s + i.q * subtotal(i.espacos, preco), 0));
  const desconto = centavos(sub * ((cupom?.porcento ?? 0) / 100)), entrega = frete === null ? null : cupom?.freteGratis ? 0 : frete;
  return { sub, desconto, entrega, total: centavos(sub - desconto + (entrega ?? 0)) };
}

/* ---------- frete ---------- */
/** O primeiro número do CEP diz a região. O 0 é a capital e a Grande São Paulo, onde a nossa van chega. */
const REGIOES: Record<string, { nome: string; preco: number; dias: number }> = {
  1: { nome: 'interior e litoral de São Paulo', preco: 18.9, dias: 3 }, 2: { nome: 'Rio de Janeiro e Espírito Santo', preco: 24.9, dias: 4 }, 3: { nome: 'Minas Gerais', preco: 24.9, dias: 4 },
  4: { nome: 'Bahia e Sergipe', preco: 34.9, dias: 7 }, 5: { nome: 'Pernambuco, Alagoas, Paraíba e Rio Grande do Norte', preco: 34.9, dias: 7 }, 6: { nome: 'Ceará, Piauí, Maranhão e Norte', preco: 39.9, dias: 9 },
  7: { nome: 'Centro-Oeste, Tocantins e Rondônia', preco: 29.9, dias: 6 }, 8: { nome: 'Paraná e Santa Catarina', preco: 27.9, dias: 5 }, 9: { nome: 'Rio Grande do Sul', preco: 27.9, dias: 5 },
};
export type Opcao = { id: string; nome: string; quando: string; preco: number; pode: boolean };
export type Escolha = { dia: string; metodo: string };

/** As entregas que existem para um CEP agora, com a escolhida já marcada. Nulo enquanto o CEP não está completo. */
export function entregaPara(cep: string, agora: Date, e: Escolha) {
  const d = so(cep);
  if (d.length !== 8) return null;
  if (d[0] === '0') {
    const dias = diasDeEntrega(agora), dia = dias.find((x) => x.iso === e.dia) ?? dias[0]!;
    const opcoes: Opcao[] = METODOS.map((m) => ({ id: m.id, nome: m.nome, quando: m.horario, preco: m.preco, pode: metodoAberto(dia, m.id as Metodo) }));
    const opcao = opcoes.find((o) => o.id === e.metodo && o.pode) ?? opcoes.find((o) => o.pode)!;
    return { local: true as const, regiao: 'São Paulo e Grande São Paulo', dias, dia, opcoes, opcao, chega: `${dia.titulo}, ${dia.data}, ${opcao.quando}` };
  }
  const r = REGIOES[d[0]!]!, util = (n: number) => diaUtilDepois(agora, n);
  const opcoes: Opcao[] = [
    { id: 'economica', nome: 'Transportadora', quando: `até ${util(r.dias)}`, preco: r.preco, pode: true },
    { id: 'expressa', nome: 'Transportadora expressa', quando: `até ${util(Math.ceil(r.dias / 2))}`, preco: centavos(r.preco * 1.6), pode: true },
  ];
  const opcao = opcoes.find((o) => o.id === e.metodo) ?? opcoes[0]!;
  return { local: false as const, regiao: r.nome, dias: [], dia: null, opcoes, opcao, chega: opcao.quando[0]!.toUpperCase() + opcao.quando.slice(1) };
}
export type Entrega = NonNullable<ReturnType<typeof entregaPara>>;
export { CORTE };

/** JB- e seis caracteres que não se confundem ao ditar: sem 0, O, 1, I e L. */
export const novoNumero = (sorte: () => number = Math.random) => `JB-${Array.from({ length: 6 }, () => '23456789ABCDEFGHJKMNPQRSTUVWXYZ'[Math.floor(sorte() * 31)]).join('')}`;
