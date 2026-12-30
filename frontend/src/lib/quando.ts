/* Datas curtas, sempre no horário de São Paulo. */
const SP = { timeZone: 'America/Sao_Paulo' } as const;
export const diaCurto = (ms: number) => new Date(ms).toLocaleDateString('pt-BR', { ...SP, day: 'numeric', month: 'short' }).replace('.', '');
export const quandoFoi = (ms: number) => `${diaCurto(ms) === diaCurto(Date.now()) ? 'Hoje' : diaCurto(ms)}, ${new Date(ms).toLocaleTimeString('pt-BR', { ...SP, hour: '2-digit', minute: '2-digit' })}`;
