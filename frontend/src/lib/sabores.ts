import dados from './sabores.json';

export type Sabor = {
  id: string;
  /** Começo do nome dos arquivos em public/img. */
  foto: string;
  nome: [string, string];
  /** Largura de cada palavra na fonte do título, em "em". Serve para o nome ocupar a tela de ponta a ponta. */
  em: [number, number];
  corFundo: string;
  migalhas: string[];
  /** Ingredientes que voam na quebra, como "morango-1" (arquivo morango-solto-1). Sem isto, valem os seis da própria foto. */
  soltos?: string[];
  descricao: string;
  resumo: string;
  /** Do que a barra é feita, de fora para dentro, e com o que ela vai bem. */
  capa: string;
  massa: string;
  porCima: string;
  combina: string;
  ingredientes: string;
  alergenos: string;
  preco: number;
  proteina: number;
  fibra: number;
  acucar: number;
  /** Carboidratos sem as fibras, em g. */
  carbo: number;
  gordura: number;
  /** Em mg. */
  sodio: number;
  kcal: number;
  disponivel: boolean;
  /** Quantas barras há, só quando está acabando. Vem da API, como o preço e o `disponivel`: os do arquivo valem até ela responder. */
  restam?: number | null;
  /** Sabor sugerido quando este está esgotado. */
  substituto?: string;
};

export const sabores = dados.sabores as unknown as Sabor[];
export const soltoDe = (s: Sabor, i: number) => `/img/${s.soltos?.[i]?.replace('-', '-solto-') ?? `${s.foto}-solto-${i + 1}`}.webp`;
/** Quantos sabores existem, por extenso: "dezesseis". */
export const quantosSabores = 'zero um dois três quatro cinco seis sete oito nove dez onze doze treze catorze quinze dezesseis dezessete dezoito dezenove vinte'.split(' ')[sabores.length] ?? String(sabores.length);
export const QuantosSabores = quantosSabores[0]!.toUpperCase() + quantosSabores.slice(1);
export const nomeDe = (s: Sabor) => s.nome.join(' ');
export const saborPor = (id: string | null | undefined) => sabores.find((s) => s.id === id);
export const precoDe = (id: string) => saborPor(id)?.preco ?? 0;
/** Quantas barras dá para pedir. Infinito quando há de sobra. */
export const temDe = (id: string) => { const s = saborPor(id); return !s?.disponivel ? 0 : s.restam ?? Infinity; };
export const real = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
