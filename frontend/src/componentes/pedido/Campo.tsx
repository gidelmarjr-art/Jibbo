import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';
import { posicao, so } from '../../lib/formulario.ts';

type Base = { nome: string; rotulo: string; erro?: string; dica?: ReactNode; opcional?: boolean; className?: string };
const Moldura = ({ nome, rotulo, erro, dica, opcional, className = '', fim, children }: Base & { fim?: ReactNode; children: ReactNode }) => (
  <div className={`campo ${className}`} data-erro={!!erro || undefined}>
    <div className="campo-caixa"><label htmlFor={`c-${nome}`}>{rotulo}{opcional && <span> (opcional)</span>}</label>{children}{fim}</div>
    {(erro || dica) && <p id={`c-${nome}-nota`} className="campo-nota">{erro ?? dica}</p>}
  </div>
);
const ligar = ({ nome, erro, dica }: Base) => ({ id: `c-${nome}`, name: nome, 'aria-invalid': !!erro || undefined, 'aria-describedby': erro || dica ? `c-${nome}-nota` : undefined });

type Props = Base & { valor: string; mudar: (v: string) => void; mascara?: (v: string) => string; fim?: ReactNode } & Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'>;
/** Um campo de texto com o nome dentro da caixa. Com máscara, o cursor fica depois do mesmo número em que estava. */
export function Campo({ valor, mudar, mascara, fim, nome, rotulo, erro, dica, opcional, className, ...resto }: Props) {
  const base = { nome, rotulo, erro, dica, opcional, className };
  return (
    <Moldura {...base} fim={fim}>
      <input type="text" required={!opcional} {...resto} {...ligar(base)} value={valor} onChange={(e) => {
        const el = e.currentTarget, v = el.value;
        if (!mascara) return mudar(v);
        const p = el.selectionStart ?? v.length, novo = mascara(v), onde = p === v.length ? novo.length : posicao(novo, so(v.slice(0, p)).length);
        mudar(novo); requestAnimationFrame(() => { if (document.activeElement === el) el.setSelectionRange(onde, onde); });
      }} />
    </Moldura>
  );
}

export function Lista({ valor, mudar, children, nome, rotulo, erro, dica, opcional, className, ...resto }: Base & { valor: string; mudar: (v: string) => void } & Omit<SelectHTMLAttributes<HTMLSelectElement>, 'onChange' | 'value'>) {
  const base = { nome, rotulo, erro, dica, opcional, className };
  return (
    <Moldura {...base} fim={<svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9.5l6 6 6-6" /></svg>}>
      <select required={!opcional} {...resto} {...ligar(base)} value={valor} onChange={(e) => mudar(e.target.value)}>{children}</select>
    </Moldura>
  );
}
/** Leva o foco ao primeiro campo com erro, depois que os avisos aparecem. */
export const focarErro = (form: HTMLElement | null) => requestAnimationFrame(() => form?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
