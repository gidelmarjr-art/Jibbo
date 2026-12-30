/* O carrinho e a entrega escolhida, sem tela. Preço, frete e cupom vêm da API; aqui eles só se somam, e o servidor confere a soma. */
import { type Espacos, quantos, subtotal } from './caixa-regras.ts';
import { CORTE, type Dia } from './entrega.ts';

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

/** O que o carrinho pede e a prateleira não tem. `tem` diz quantas barras há de cada sabor (infinito: de sobra). */
export function faltas(itens: Item[], tem: (id: string) => number): Map<string, number> {
  const pede = new Map<string, number>();
  for (const i of itens) for (const { id, n } of conteudo(i.espacos)) pede.set(id, (pede.get(id) ?? 0) + n * i.q);
  return new Map([...pede].filter(([id, n]) => n > tem(id)).map(([id]) => [id, tem(id)]));
}

/* ---------- cupom ---------- */
export type Cupom = { codigo: string; texto: string; porcento: number; freteGratis: boolean; /** Quanto precisa ter em barras, em reais. */ minimo: number };
/** Os dois que já vêm no banco, para quem quer testar a loja. */
export const CUPONS_DE_TESTE = ['JIBBO10', 'ENTREGA0'];

const inteiro = (v: number) => Math.round(v * 100);
/** A conta é em centavos, como no servidor: o meio centavo do desconto arredonda para cima. */
export function contas(itens: Item[], preco: (id: string) => number, frete: number | null, cupom?: Cupom | null) {
  const sub = itens.reduce((s, i) => s + i.q * inteiro(subtotal(i.espacos, preco)), 0), vale = cupom && sub >= inteiro(cupom.minimo) ? cupom : null;
  const desconto = Math.floor((sub * (vale?.porcento ?? 0) + 50) / 100), entrega = frete === null ? null : vale?.freteGratis ? 0 : inteiro(frete);
  return { sub: sub / 100, desconto: desconto / 100, entrega: entrega === null ? null : entrega / 100, total: (sub - desconto + (entrega ?? 0)) / 100, cupom: vale?.codigo ?? null };
}
export type Contas = ReturnType<typeof contas>;

/* ---------- entrega ---------- */
/** O que a API oferece para um CEP, agora. */
export type Cotacao = { local: boolean; regiao: string; dias: Dia[]; opcoes: { id: string; nome: string; quando: string; preco: number }[] };
export type Opcao = Cotacao['opcoes'][number] & { pode: boolean };
export type Escolha = { dia: string; metodo: string };

/** As entregas de uma cotação, com a escolhida já marcada. Se a que a pessoa queria fechou, marca a primeira que ainda pode. */
export function entregaPara(c: Cotacao, e: Escolha) {
  const dia = c.dias.find((x) => x.iso === e.dia) ?? c.dias[0] ?? null;
  const opcoes: Opcao[] = c.opcoes.map((o) => ({ ...o, pode: o.id !== 'van' || !!dia?.vanAberta }));
  const opcao = opcoes.find((o) => o.id === e.metodo && o.pode) ?? opcoes.find((o) => o.pode)!;
  return { ...c, dia, opcoes, opcao, chega: dia ? `${dia.titulo}, ${dia.data}, ${opcao.quando}` : opcao.quando[0]!.toUpperCase() + opcao.quando.slice(1) };
}
export type Entrega = ReturnType<typeof entregaPara>;
export { CORTE };
