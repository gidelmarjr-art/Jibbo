/* A conversa com a nossa API. Tudo passa por /api, no mesmo endereço do site. */

/** Uma recusa da loja, com a frase pronta para a tela. Status 0: a resposta não chegou. */
export class Falha extends Error {
  status: number;
  /** O que o site precisa atualizar: preco, estoque, entrega, cupom, cartao ou dados. */
  motivo: string;
  constructor(status: number, mensagem: string, motivo = '') { super(mensagem); this.status = status; this.motivo = motivo; }
}
export const SEM_RESPOSTA = 'A loja não respondeu. Confira a sua internet e tente de novo.';
export const fraseDe = (e: unknown) => (e instanceof Falha ? e.message : SEM_RESPOSTA);

/** Quanto o relógio deste aparelho está adiantado, em ms. Sem isto, um relógio errado venceria o Pix antes da hora. */
let adianto = 0;
export const horaDaqui = (iso: string) => Date.parse(iso) + adianto;

type Opcoes = { corpo?: unknown; metodo?: 'GET' | 'POST' | 'PATCH'; chave?: string; sinal?: AbortSignal };
export async function api<T>(caminho: string, { corpo, metodo = corpo === undefined ? 'GET' : 'POST', chave, sinal }: Opcoes = {}): Promise<T> {
  const prazo = AbortSignal.timeout(20_000);
  let r: Response;
  try {
    r = await fetch(`/api${caminho}`, {
      method: metodo, signal: sinal ? AbortSignal.any([sinal, prazo]) : prazo, cache: 'no-store',
      headers: { ...(corpo !== undefined && { 'content-type': 'application/json' }), ...(chave && { authorization: `Bearer ${chave}` }) },
      ...(corpo !== undefined && { body: JSON.stringify(corpo) }),
    });
  } catch (e) { if (sinal?.aborted) throw e; throw new Falha(0, SEM_RESPOSTA); }
  const hora = Date.parse(r.headers.get('date') ?? '');
  if (hora && Math.abs(Date.now() - hora) > 5000) adianto = Date.now() - hora; else if (hora) adianto = 0;
  if (r.status === 204) return undefined as T;
  // com a API desligada, quem responde é o servidor do site, e não vem JSON
  const d = (await r.json().catch(() => null)) as { detail?: unknown; motivo?: string } | null;
  if (!d) throw new Falha(0, SEM_RESPOSTA);
  if (!r.ok) throw new Falha(r.status, typeof d.detail === 'string' ? d.detail : SEM_RESPOSTA, d.motivo);
  return d as T;
}
