import type { ReactNode } from 'react';

/** Chave de ligar e desligar, com o estado escrito ao lado. */
export const Liga = ({ ligado, nome, trocar, children }: { ligado: boolean; nome: string; trocar: (v: boolean) => void; children: ReactNode }) => (
  <label className="liga"><input type="checkbox" role="switch" aria-label={nome} checked={ligado} onChange={(e) => trocar(e.target.checked)} /><i aria-hidden /><span>{children}</span></label>
);
