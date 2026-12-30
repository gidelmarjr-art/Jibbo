/* O que o painel pergunta para a API. O crachá é um cookie que o JavaScript não lê: aqui só se sabe se ele vale. */
import { useEffect } from 'react';
import { create } from 'zustand';
import { Falha, api, fraseDe, horaDaqui } from '../lib/api.ts';
import { useAviso } from '../lib/loja.ts';
import { real } from '../lib/sabores.ts';
import { type Pedido, type PedidoApi, type Situacao, lerPedido } from '../lib/servidor.ts';

export const dinheiro = (centavos: number) => real(centavos / 100);
export const NOMES: Record<Situacao, string> = { aguardando_pagamento: 'Esperando pagamento', confirmado: 'Para separar', em_separacao: 'Na bancada', a_caminho: 'A caminho', entregue: 'Entregue', cancelado: 'Cancelado' };
export type Filtro = 'abertos' | 'todos' | Situacao;
export type Linha = { id: string; nome: string; situacao: Situacao; criado_em: string; entrega_nome: string; entrega_chega: string; cidade: string; uf: string; total_centavos: number; pagamento_tipo: string; pagamento_situacao: string; barras: number };
type Lista = { pedidos: Linha[]; quantos: number; por_pagina: number };
export type Resumo = { hoje: { pedidos: number; total_centavos: number }; situacoes: Partial<Record<Situacao, number>>; separar: { sabor_id: string; barras: number }[]; acabando: { sabor_id: string; estoque: number }[] };
export type Email = { id: number; assunto: string; situacao: 'na_fila' | 'enviado' | 'simulado' | 'falhou'; criado_em: string };
type Mais = { telefone: string; cpf: string; proximas: Situacao[]; emails: Email[] };
export type PedidoDaLoja = Pedido & Mais;
export type SaborDaLoja = { id: string; nome: string; preco_centavos: number; estoque: number; ativo: boolean; vendidas: number };
export type CupomDaLoja = { codigo: string; texto: string; porcento: number; frete_gratis: boolean; minimo_centavos: number; ativo: boolean; usos: number; limite: number | null; vale_ate: string | null };

/** Se quem está aqui entrou. Nulo: ainda não se sabe. */
export const usePainel = create<{ dentro: boolean | null; resumo: Resumo | null; lista: Lista | null; filtro: Filtro; busca: string; pagina: number; fora: boolean }>()(() => ({ dentro: null, resumo: null, lista: null, filtro: 'abertos', busca: '', pagina: 1, fora: false }));

/** Toda chamada do painel passa por aqui: se o crachá venceu, a tela volta para a senha. */
export async function chamar<T>(caminho: string, opcoes?: Parameters<typeof api>[1]): Promise<T> {
  try { const r = await api<T>(`/painel${caminho}`, opcoes); usePainel.setState({ dentro: true }); return r; }
  catch (e) { if (e instanceof Falha && e.status === 401) usePainel.setState({ dentro: false, resumo: null, lista: null }); throw e; }
}
/** Faz e avisa. Devolve nulo quando não deu, e o motivo já foi para a tela. */
export async function tentar<T>(p: Promise<T>, feito?: string): Promise<T | null> {
  const { avisar } = useAviso.getState();
  try { const r = await p; if (feito) avisar(feito); return r; } catch (e) { avisar(fraseDe(e)); return null; }
}
export const lerPedidoDaLoja = (p: PedidoApi & Mais): PedidoDaLoja => ({ ...lerPedido(p), telefone: p.telefone, cpf: p.cpf, proximas: p.proximas, emails: p.emails });
export const hora = horaDaqui;

let vez = 0;
/** O resumo e a lista de agora. Se duas buscas se cruzam, vale a última que saiu. */
export async function atualizar() {
  const minha = ++vez, { filtro, busca, pagina } = usePainel.getState();
  try {
    const [resumo, lista] = await Promise.all([chamar<Resumo>('/resumo'), chamar<Lista>('/pedidos', { corpo: { filtro, busca: busca.trim(), pagina } })]);
    if (minha === vez) usePainel.setState({ resumo, lista, fora: false });
  } catch (e) { if (minha === vez && !(e instanceof Falha && e.status === 401)) usePainel.setState({ fora: true }); }
}
/** Mantém a lista em dia: pedido novo aparece sozinho em até 20 segundos. Com a aba escondida, para. */
export function useListaEmDia() {
  const filtro = usePainel((s) => s.filtro), busca = usePainel((s) => s.busca), pagina = usePainel((s) => s.pagina);
  useEffect(() => { const id = setTimeout(() => void atualizar(), busca ? 300 : 0); return () => clearTimeout(id); }, [filtro, busca, pagina]);
  useEffect(() => {
    const olhar = () => { if (!document.hidden) void atualizar(); }, id = setInterval(olhar, 20_000);
    document.addEventListener('visibilitychange', olhar);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', olhar); };
  }, []);
}
