import { MAIOR } from '../lib/caixa-regras.ts';

type Props = { valor: number; mudar: (v: number) => void; min?: number; max?: number; rotulo: string; fundo?: string; podeSomar?: boolean };

export function SeletorQuantidade({ valor, mudar, min = 0, max = MAIOR, rotulo, fundo = 'bg-painel', podeSomar = true }: Props) {
  const b = 'grid size-10 max-[380px]:size-8 place-items-center rounded-full text-xl font-bold transition-colors hover:bg-tinta hover:text-fundo disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-tinta';
  return (
    <div role="group" aria-label={rotulo} className={`flex h-12 items-center rounded-full px-1 ${fundo}`}>
      <button type="button" className={b} disabled={valor <= min} onClick={() => mudar(valor - 1)} aria-label={`Menos uma. ${rotulo}`}>−</button>
      <output className="numero w-7 text-center font-bold" aria-live="polite">{valor}</output>
      <button type="button" className={b} disabled={valor >= max || !podeSomar} onClick={() => mudar(valor + 1)} aria-label={`Mais uma. ${rotulo}`}>+</button>
    </div>
  );
}
