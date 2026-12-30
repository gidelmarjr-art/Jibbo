/* As regras da caixa, sem tela: o que a loja (loja.ts) e os testes usam. */
/** De 4 a 16 barras. Todos fecham fileiras completas, no computador e no celular. */
export const TAMANHOS = [4, 6, 8, 12, 16] as const;
export const MAIOR = TAMANHOS.at(-1)!;
export type Tamanho = (typeof TAMANHOS)[number];
/** Um espaço por barra: o id do sabor, ou null quando está vazio. */
export type Espacos = (string | null)[];

export const vazia = (t: Tamanho): Espacos => Array<string | null>(t).fill(null);
export const cheios = (e: Espacos) => e.filter(Boolean).length;
export const quantos = (e: Espacos, id: string) => e.filter((x) => x === id).length;

/** Coloca `n` barras nos primeiros espaços vazios. Se não couber, a caixa passa para o tamanho seguinte. */
export function colocar(e: Espacos, id: string, n: number) {
  const total = cheios(e) + n;
  const tamanho = TAMANHOS.find((t) => t >= e.length && t >= total) ?? MAIOR;
  const novo = [...e, ...Array<null>(tamanho - e.length).fill(null)];
  let falta = n;
  for (let i = 0; i < novo.length && falta > 0; i++) if (!novo[i]) { novo[i] = id; falta--; }
  return { espacos: novo, entraram: n - falta, sobraram: falta, cresceu: novo.length > e.length };
}

/** Tira a última barra daquele sabor. */
export function tirar(e: Espacos, id: string): Espacos {
  const i = e.lastIndexOf(id);
  return i < 0 ? e : e.with(i, null);
}

/** Troca o tamanho. Ao diminuir, as barras se juntam no começo e as que não cabem saem. */
export function redimensionar(e: Espacos, t: Tamanho) {
  if (t >= e.length) return { espacos: [...e, ...Array<null>(t - e.length).fill(null)], sairam: 0 };
  const barras = e.filter(Boolean);
  return { espacos: Array.from({ length: t }, (_, i) => barras[i] ?? null), sairam: Math.max(0, barras.length - t) };
}

/** A caixa toda de um sabor só. */
export const encher = (e: Espacos, id: string): Espacos => e.map(() => id);

/** Uma caixa guardada de outra época (já tivemos 18 lugares) passa para o tamanho de hoje mais perto. */
export const adaptar = (e: Espacos) => redimensionar(e, TAMANHOS.find((t) => t >= e.length) ?? MAIOR).espacos;

/** Preenche o que falta, sempre com o sabor que tem menos barras na caixa. */
export function completar(e: Espacos, disponiveis: string[]): Espacos {
  if (!disponiveis.length) return e;
  const novo = [...e];
  for (let i = 0; i < novo.length; i++) if (!novo[i]) novo[i] = disponiveis.reduce((a, b) => (quantos(novo, b) < quantos(novo, a) ? b : a));
  return novo;
}

/** Um sabor diferente em cada lugar, alternando as cores da lista. */
export const ORDEM = [0, 6, 3, 11, 14, 8, 1, 5, 9, 12, 2, 13, 7, 10, 15, 4];

export const subtotal = (e: Espacos, preco: (id: string) => number) => Math.round(e.reduce((s, id) => s + (id ? preco(id) : 0), 0) * 100) / 100;
