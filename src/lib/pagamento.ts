/* Pagamento, sem tela: cartão, parcelas e o código do Pix.
   A loja é de demonstração: nenhum dado de cartão é enviado nem guardado, e só os cartões de teste passam.
   Para cobrar de verdade, o cartão precisa ir direto do navegador para um meio de pagamento (Mercado Pago, Pagar.me, Stripe), nunca para o nosso código. */
import { so } from './formulario.ts';

/* ---------- cartão ---------- */
export type Bandeira = { id: string; nome: string; cvv: number; tamanhos: number[] };
const BANDEIRAS: [RegExp, Bandeira][] = [
  [/^(4011|4312|4389|4514|4576|5041|5066|5067|509|6277|6362|6363|650|651|655)/, { id: 'elo', nome: 'Elo', cvv: 3, tamanhos: [16] }],
  [/^(606282|3841)/, { id: 'hipercard', nome: 'Hipercard', cvv: 3, tamanhos: [16] }],
  [/^3[47]/, { id: 'amex', nome: 'American Express', cvv: 4, tamanhos: [15] }],
  [/^4/, { id: 'visa', nome: 'Visa', cvv: 3, tamanhos: [16] }],
  [/^(5[1-5]|222[1-9]|22[3-9]|2[3-6]|27[01]|2720)/, { id: 'mastercard', nome: 'Mastercard', cvv: 3, tamanhos: [16] }],
];
export const bandeiraDe = (numero: string) => BANDEIRAS.find(([r]) => r.test(so(numero)))?.[1];
export function mascaraCartao(v: string) {
  const d = so(v);
  return bandeiraDe(d)?.id === 'amex' ? [d.slice(0, 4), d.slice(4, 10), d.slice(10, 15)].filter(Boolean).join(' ') : d.slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ');
}
/** A conta que pega número de cartão digitado errado. */
export function luhn(v: string) {
  const s = [...so(v)].reverse().reduce((t, c, i) => { const n = +c * (i % 2 ? 2 : 1); return t + (n > 9 ? n - 9 : n); }, 0);
  return so(v).length > 0 && s % 10 === 0;
}
/** Números públicos que os meios de pagamento dão para testar. Nenhum deles compra nada. */
export const TESTE = { aprova: '4242 4242 4242 4242', recusa: '4000 0000 0000 0002' };
const DE_TESTE = new Set(['4242424242424242', '5555555555554444', '378282246310005', '6362970000457013', '6062825624254001', so(TESTE.recusa)]);
export const recusado = (numero: string) => so(numero) === so(TESTE.recusa);

export type Cartao = { numero: string; nome: string; validade: string; cvv: string };
export const semCartao: Cartao = { numero: '', nome: '', validade: '', cvv: '' };
export function validarCartao(c: Cartao, hoje: Date): Partial<Cartao> {
  const e: Partial<Cartao> = {}, n = so(c.numero), b = bandeiraDe(n), [mes = 0, ano = 0] = c.validade.split('/').map(Number);
  if (!n) e.numero = 'Escreva o número do cartão.';
  else if (!luhn(n) || !(b?.tamanhos ?? [16]).includes(n.length)) e.numero = 'Confira o número, algum dígito está trocado.';
  else if (!DE_TESTE.has(n)) e.numero = 'Aqui só entram cartões de teste. Não use o seu.';
  if (c.nome.trim().length < 3) e.nome = 'Escreva o nome como está no cartão.';
  if (so(c.validade).length < 4 || mes < 1 || mes > 12) e.validade = 'Use mês e ano, como 08/29.';
  else if (new Date(2000 + ano, mes, 1) <= hoje) e.validade = 'Este cartão já venceu.';
  if (so(c.cvv).length !== (b?.cvv ?? 3)) e.cvv = `São ${b?.cvv ?? 3} números.`;
  return e;
}

/** Até 3 vezes sem juros, com parcela de pelo menos R$ 40. */
export const PARCELAS = { ate: 3, minima: 40 };
export const parcelas = (total: number) => Array.from({ length: PARCELAS.ate }, (_, i) => i + 1).filter((n) => n === 1 || total / n >= PARCELAS.minima).map((n) => ({ n, valor: Math.round((total / n) * 100) / 100 }));

/* ---------- Pix ---------- */
/** Com a chave da loja aqui, o código e o QR passam a valer de verdade. Sem ela, os dois só dizem que é demonstração. */
export const PIX = { chave: '', nome: 'JIBBO', cidade: 'SAO PAULO' };
export const PIX_MINUTOS = 30;

const campo = (id: string, v: string) => `${id}${String(v.length).padStart(2, '0')}${v}`;
export function crc16(t: string) {
  let c = 0xffff;
  for (const x of t) { c ^= x.charCodeAt(0) << 8; for (let i = 0; i < 8; i++) c = c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1; }
  return (c & 0xffff).toString(16).toUpperCase().padStart(4, '0');
}
/** O "copia e cola", no formato do Banco Central. */
export function codigoPix(valor: number, pedido: string, loja = PIX) {
  if (!loja.chave) return `Jibbo, pedido ${pedido}. Loja de demonstracao: este codigo nao cobra nada.`;
  const corpo = campo('00', '01') + campo('26', campo('00', 'br.gov.bcb.pix') + campo('01', loja.chave)) + campo('52', '0000') + campo('53', '986') + campo('54', valor.toFixed(2)) + campo('58', 'BR')
    + campo('59', loja.nome.slice(0, 25)) + campo('60', loja.cidade.slice(0, 15)) + campo('62', campo('05', so(pedido) === '' ? '***' : pedido.replace(/[^A-Za-z0-9]/g, '').slice(0, 25))) + '6304';
  return corpo + crc16(corpo);
}
