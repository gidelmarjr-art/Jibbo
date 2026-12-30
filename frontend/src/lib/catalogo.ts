import { useEffect } from 'react';
import { create } from 'zustand';
import { useAviso, useCaixa } from './loja.ts';
import { nomeDe, sabores } from './sabores.ts';
import { buscarSabores } from './servidor.ts';

/** Muda quando a API traz preço ou estoque diferente do que está na tela. */
export const useCatalogo = create<{ versao: number }>()(() => ({ versao: 0 }));
const VALE_MS = 60_000;
let ultima = 0, correndo: Promise<void> | null = null;

/** Traz preço e estoque de agora. Se a API não responder, o site segue com o que veio junto com ele: quem decide é o servidor, na hora de fechar. */
export function atualizarSabores(ja = false): Promise<void> {
  if (correndo || (!ja && Date.now() - ultima < VALE_MS)) return correndo ?? Promise.resolve();
  correndo = buscarSabores().then((lista) => {
    ultima = Date.now();
    let mudou = false;
    for (const s of sabores) {
      const n = lista.find((x) => x.id === s.id), novo = { preco: n?.preco ?? s.preco, disponivel: !!n?.disponivel, restam: n?.restam ?? null };
      if (s.preco !== novo.preco || s.disponivel !== novo.disponivel || (s.restam ?? null) !== novo.restam) { Object.assign(s, novo); mudou = true; }
    }
    if (mudou) useCatalogo.setState((x) => ({ versao: x.versao + 1 }));
    // a barra que acabou sai da caixa que está na bancada
    const { espacos } = useCaixa.getState(), fora = sabores.filter((s) => !s.disponivel && espacos.includes(s.id));
    if (!fora.length) return;
    useCaixa.setState({ espacos: espacos.map((id) => (fora.some((s) => s.id === id) ? null : id)) });
    useAviso.getState().avisar(`${fora.map(nomeDe).join(' e ')} ${fora.length > 1 ? 'acabaram e saíram' : 'acabou e saiu'} da sua caixa.`);
  }).catch(() => {}).finally(() => { correndo = null; });
  return correndo;
}

/** Confere a prateleira ao chegar, ao trocar de página e ao voltar para a aba. Quem usa redesenha quando algo muda. */
export function useSaboresDeAgora(pagina: string) {
  useCatalogo((s) => s.versao);
  useEffect(() => { void atualizarSabores(); }, [pagina]);
  useEffect(() => {
    const voltou = () => { if (!document.hidden) void atualizarSabores(); };
    document.addEventListener('visibilitychange', voltou);
    return () => document.removeEventListener('visibilitychange', voltou);
  }, []);
}
