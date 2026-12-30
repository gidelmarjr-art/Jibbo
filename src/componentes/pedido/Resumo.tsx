import { type FormEvent, type ReactNode, useState } from 'react';
import { useCarrinho } from '../../lib/compra.ts';
import { CUPONS, type Item, type contas, cupomDe, quantasBarras, quantasCaixas } from '../../lib/pedido.ts';
import { real, saborPor } from '../../lib/sabores.ts';
import { Campo } from './Campo.tsx';

type Contas = ReturnType<typeof contas>;
export const caixasPorExtenso = (itens: Item[]) => { const n = quantasCaixas(itens); return `${n} ${n > 1 ? 'caixas' : 'caixa'}, ${quantasBarras(itens)} barras`; };

/** As barras em pé, uma ao lado da outra, como na miniatura da caixa. */
export const EmPe = ({ espacos }: { espacos: Item['espacos'] }) => <span aria-hidden className="em-pe">{espacos.map((id, i) => <img key={i} src={`/img/${saborPor(id)?.foto}-embalagem.webp`} width={272} height={1000} alt="" />)}</span>;

export function Linhas({ itens, c, cupom, entrega }: { itens: Item[]; c: Contas; cupom: string | null; entrega?: string }) {
  return (
    <dl className="contas numero">
      <div><dt>{caixasPorExtenso(itens)}</dt><dd>{real(c.sub)}</dd></div>
      {c.desconto > 0 && <div><dt>Cupom {cupom}</dt><dd>− {real(c.desconto)}</dd></div>}
      <div><dt>{entrega ?? 'Entrega'}</dt><dd>{c.entrega === null ? 'Depois do CEP' : c.entrega ? real(c.entrega) : 'Grátis'}</dd></div>
      <div className="contas-total"><dt>Total</dt><dd>{real(c.total)}</dd></div>
    </dl>
  );
}

function Cupom() {
  const { cupom, usarCupom } = useCarrinho(), [codigo, setCodigo] = useState(''), [erro, setErro] = useState('');
  const usado = cupomDe(cupom);
  if (usado) return <p className="flex flex-wrap items-center justify-between gap-x-4 leading-snug"><span><strong>{usado.codigo}</strong>: {usado.texto.toLowerCase()}</span><button type="button" className="texto-link min-h-11" onClick={() => usarCupom(null)}>Tirar cupom</button></p>;
  const usar = (e: FormEvent) => { e.preventDefault(); e.stopPropagation(); if (!codigo.trim()) return setErro('Escreva o código.'); if (usarCupom(codigo)) { setCodigo(''); setErro(''); } else setErro('Este cupom não existe ou já acabou.'); };
  return (
    <form onSubmit={usar} noValidate>
      <Campo nome="cupom" rotulo="Cupom" opcional valor={codigo} mudar={(v) => { setCodigo(v.toUpperCase()); setErro(''); }} erro={erro} dica={`Para testar: ${CUPONS.map((x) => x.codigo).join(' ou ')}.`} maxLength={20} autoComplete="off" autoCapitalize="characters" spellCheck={false}
        fim={<button type="submit" className="campo-botao">Usar</button>} />
    </form>
  );
}

/** O cartão que acompanha as três etapas. No celular o total e o botão descem para a barra presa embaixo. */
export function Resumo({ c, entrega, acao, mostraCaixas }: { c: Contas; entrega?: string; acao: ReactNode; mostraCaixas: boolean }) {
  const { itens, cupom } = useCarrinho();
  return (
    <aside className="resumo" aria-labelledby="t-resumo">
      <h2 id="t-resumo" className="font-titulo text-[1.75rem] leading-none font-extrabold">Resumo</h2>
      {mostraCaixas && <ul className="resumo-caixas">{itens.map((i) => <li key={i.id}><EmPe espacos={i.espacos} /><span className="numero">{i.q > 1 ? `${i.q} caixas` : 'Caixa'} de {i.espacos.length}</span></li>)}</ul>}
      {itens.length ? <><Linhas itens={itens} c={c} cupom={cupom} entrega={entrega} /><Cupom /></> : <p className="leading-snug">O carrinho está vazio. Deixe o endereço pronto agora ou comece pela caixa.</p>}
      <div className="resumo-acao">{acao}<p className="text-center text-mini leading-snug">Loja de demonstração: nada é cobrado nem enviado.</p></div>
    </aside>
  );
}
