/*
 * Regra da entrega, sempre no horário de São Paulo:
 *   - a van sai de manhã com o que foi pedido até as 14h da véspera;
 *   - o entregador da noite sai todo dia e aceita pedidos até o fim da véspera;
 *   - não há entrega aos domingos, no Natal e no Ano-Novo.
 */
export const CORTE = 14;
export const METODOS = [
  { id: 'van', nome: 'Van da manhã', horario: 'das 9h às 13h', preco: 9.9 },
  { id: 'noite', nome: 'Entregador da noite', horario: 'das 18h às 21h', preco: 16.9 },
] as const;
export type Metodo = (typeof METODOS)[number]['id'];

const FERIADOS = ['01-01', '12-25'];

export type Dia = { iso: string; titulo: string; data: string; vanAberta: boolean };

/** Dia e hora em São Paulo, qualquer que seja o relógio de quem visita. */
function emSaoPaulo(agora: Date) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(agora).map((x) => [x.type, x.value]));
  return { dia: Date.UTC(+p.year!, +p.month! - 1, +p.day!), hora: +p.hour! };
}
const escrever = (ms: number, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', ...o }).format(ms).replace('.', '');

/** Os próximos dias com entrega. */
export function diasDeEntrega(agora: Date, n = 3): Dia[] {
  const { dia, hora } = emSaoPaulo(agora), dias: Dia[] = [];
  for (let i = 1; dias.length < n; i++) {
    const ms = dia + i * 864e5;
    const iso = new Date(ms).toISOString().slice(0, 10);
    if (new Date(ms).getUTCDay() === 0 || FERIADOS.includes(iso.slice(5))) continue;
    const semana = escrever(ms, { weekday: 'long' }).replace('-feira', '');
    dias.push({ iso, titulo: i === 1 ? 'Amanhã' : semana[0]!.toUpperCase() + semana.slice(1), data: escrever(ms, { day: 'numeric', month: 'short' }), vanAberta: i > 1 || hora < CORTE });
  }
  return dias;
}

/** O dia útil que vem `n` dias úteis depois do despacho. Passou das 14h, o despacho fica para o dia seguinte. */
export function diaUtilDepois(agora: Date, n: number) {
  const { dia, hora } = emSaoPaulo(agora), util = (ms: number) => ![0, 6].includes(new Date(ms).getUTCDay()) && !FERIADOS.includes(new Date(ms).toISOString().slice(5, 10));
  let ms = dia + (hora < CORTE ? 0 : 864e5);
  while (!util(ms)) ms += 864e5;
  for (let i = 0; i < n;) { ms += 864e5; if (util(ms)) i++; }
  return escrever(ms, { weekday: 'long', day: 'numeric', month: 'short' }).replace('-feira', '');
}

export const metodoAberto = (d: Dia, m: Metodo) => m !== 'van' || d.vanAberta;
