/* Cada pergunta que o site faz para a API, já no formato que as telas usam: reais em vez de centavos. */
import { api, horaDaqui } from './api.ts';
import type { Dia } from './entrega.ts';
import { type Dados, type Endereco, mascaraCep, semEndereco, so } from './formulario.ts';
import type { Contas, Cotacao, Cupom, Entrega, Item } from './pedido.ts';

const centavos = (v: number) => Math.round(v * 100);

/* ---------- a loja ---------- */
export type NaPrateleira = { id: string; preco: number; disponivel: boolean; restam: number | null };
export const buscarSabores = async (): Promise<NaPrateleira[]> => (await api<{ id: string; preco_centavos: number; disponivel: boolean; restam: number | null }[]>('/sabores')).map(({ preco_centavos, ...s }) => ({ ...s, preco: preco_centavos / 100 }));

type CotacaoApi = { local: boolean; regiao: string; dias: (Omit<Dia, 'vanAberta'> & { van_aberta: boolean })[]; opcoes: { id: string; nome: string; quando: string; preco_centavos: number }[] };
export const cotar = async (cep: string, sinal?: AbortSignal): Promise<Cotacao> => {
  const c = await api<CotacaoApi>('/entrega', { corpo: { cep: so(cep) }, sinal });
  return { ...c, dias: c.dias.map(({ van_aberta, ...d }) => ({ ...d, vanAberta: van_aberta })), opcoes: c.opcoes.map(({ preco_centavos, ...o }) => ({ ...o, preco: preco_centavos / 100 })) };
};
export const buscarCupom = async (codigo: string): Promise<Cupom> => {
  const c = await api<{ codigo: string; texto: string; porcento: number; frete_gratis: boolean; minimo_centavos: number }>('/cupons', { corpo: { codigo } });
  return { codigo: c.codigo, texto: c.texto, porcento: c.porcento, freteGratis: c.frete_gratis, minimo: c.minimo_centavos / 100 };
};

/* ---------- o pedido ---------- */
export type Situacao = 'aguardando_pagamento' | 'confirmado' | 'em_separacao' | 'a_caminho' | 'entregue' | 'cancelado';
export type Pedido = {
  numero: string; /** Abre este pedido de novo. */ chave: string; situacao: Situacao; motivo: string | null; criadoEm: number;
  nome: string; email: string; endereco: Endereco; recado: string; itens: Item[]; contas: Contas; cupom: string | null;
  entrega: { local: boolean; metodo: string; nome: string; chega: string; rastreio: string | null };
  pagamento: { tipo: 'pix' | 'cartao' | 'entrega'; texto: string; situacao: 'pendente' | 'pago' | 'na_entrega' | 'devolvido' | 'cancelado'; pix: { codigo: string; ate: number } | null };
  historico: { situacao: Situacao; em: number }[]; podeCancelar: boolean; teste: boolean;
};
export type PedidoApi = {
  numero: string; chave: string; situacao: Situacao; motivo: string | null; criado_em: string; nome: string; email: string; recado: string; cupom: string | null;
  endereco: Pick<Endereco, 'cep' | 'rua' | 'numero' | 'complemento' | 'bairro' | 'cidade' | 'uf' | 'referencia'>;
  entrega: Pedido['entrega']; pagamento: Omit<Pedido['pagamento'], 'pix'> & { pix: { codigo: string; vence_em: string } | null };
  contas: { sub_centavos: number; desconto_centavos: number; frete_centavos: number; total_centavos: number };
  caixas: { espacos: string[]; quantidade: number }[]; historico: { situacao: Situacao; em: string }[]; pode_cancelar: boolean; teste: boolean;
};
export const lerPedido = (p: PedidoApi): Pedido => ({
  numero: p.numero, chave: p.chave, situacao: p.situacao, motivo: p.motivo, criadoEm: horaDaqui(p.criado_em), nome: p.nome, email: p.email, recado: p.recado, cupom: p.cupom, entrega: p.entrega,
  endereco: { ...semEndereco, ...p.endereco, cep: mascaraCep(p.endereco.cep), semNumero: !p.endereco.numero },
  pagamento: { ...p.pagamento, pix: p.pagamento.pix && { codigo: p.pagamento.pix.codigo, ate: horaDaqui(p.pagamento.pix.vence_em) } },
  contas: { sub: p.contas.sub_centavos / 100, desconto: p.contas.desconto_centavos / 100, entrega: p.contas.frete_centavos / 100, total: p.contas.total_centavos / 100, cupom: p.cupom },
  itens: p.caixas.map((c, i) => ({ id: String(i), espacos: c.espacos, q: c.quantidade })), historico: p.historico.map((h) => ({ situacao: h.situacao, em: horaDaqui(h.em) })),
  podeCancelar: p.pode_cancelar, teste: p.teste,
});

export type Pagamento = { tipo: 'pix' } | { tipo: 'cartao'; token: string; parcelas: number } | { tipo: 'entrega'; modo: 'maquininha' | 'dinheiro'; troco: number };
type Compra = { chave: string; dados: Dados; endereco: Endereco; recado: string; itens: Item[]; contas: Contas; entrega: Entrega; pagamento: Pagamento };
export const criarPedido = async ({ chave, dados, endereco: e, recado, itens, contas, entrega, pagamento: p }: Compra) => lerPedido(await api<PedidoApi>('/pedidos', { corpo: {
  chave, cliente: dados, recado, cupom: contas.cupom, total_visto_centavos: centavos(contas.total),
  endereco: { cep: e.cep, rua: e.rua, numero: e.semNumero ? '' : e.numero, complemento: e.complemento, bairro: e.bairro, cidade: e.cidade, uf: e.uf, referencia: e.referencia },
  caixas: itens.map((i) => ({ espacos: i.espacos, quantidade: i.q })), entrega: { metodo: entrega.opcao.id, dia: entrega.dia?.iso ?? null },
  pagamento: p.tipo === 'entrega' ? { tipo: p.tipo, modo: p.modo, troco_centavos: centavos(p.troco) } : p,
} }));

export type Acesso = { numero: string; chave: string };
const rota = (a: Acesso, fim = '') => `/pedidos/${encodeURIComponent(a.numero)}${fim}`;
export const verPedido = async (a: Acesso, sinal?: AbortSignal) => lerPedido(await api<PedidoApi>(rota(a), { chave: a.chave, sinal }));
export const acharPedido = async (numero: string, email: string) => lerPedido(await api<PedidoApi>('/pedidos/consulta', { corpo: { numero, email } }));
const mexer = (fim: string) => async (a: Acesso) => lerPedido(await api<PedidoApi>(rota(a, fim), { chave: a.chave, metodo: 'POST' }));
export const outroPix = mexer('/pix'), simularPix = mexer('/pix/simular'), cancelarPedido = mexer('/cancelar');

/** A chave de uma tentativa de compra. `crypto.randomUUID` não existe quando se abre o site pelo endereço da rede, no celular. */
export function novaChave() {
  const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6]! & 15) | 64; b[8] = (b[8]! & 63) | 128;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
