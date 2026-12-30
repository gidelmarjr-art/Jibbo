import { type Consulta, useCompra } from '../../lib/compra.ts';
import { METODOS } from '../../lib/entrega.ts';
import { mascaraCep } from '../../lib/formulario.ts';
import type { Entrega } from '../../lib/pedido.ts';
import { real } from '../../lib/sabores.ts';
import { Campo } from './Campo.tsx';

/** Quanto custa e quando chega, só com o CEP. */
export function ConsultaCep({ cep, entrega, consulta }: { cep: string; entrega: Entrega | null; consulta: Consulta }) {
  const mudar = useCompra((s) => s.mudar);
  return (
    <div className="consulta">
      <Campo nome="consulta-cep" rotulo="Seu CEP" valor={cep} mudar={(v) => mudar({ cep: v })} mascara={mascaraCep} inputMode="numeric" autoComplete="postal-code" dica={entrega ? `Entrega para ${entrega.regiao}.` : 'Para ver o preço e o dia da entrega.'} />
      <ul aria-live="polite">
        {consulta.fora && <li className="block! leading-snug">A loja não respondeu. <button type="button" className="texto-link" onClick={consulta.refazer}>Tentar de novo</button></li>}
        {!entrega && !consulta.fora && <li className="block! max-w-[52ch] leading-snug">Na Grande São Paulo vai a nossa van, a partir de {real(METODOS[0].preco)}. No resto do Brasil vai a transportadora, em 2 a 9 dias úteis.</li>}
        {entrega?.opcoes.map((o) => <li key={o.id}><span><strong className="block">{o.nome}</strong>{entrega.dia && o.pode ? `${entrega.dia.titulo}, ` : ''}{o.pode ? o.quando : 'fechou por hoje'}</span><span className="numero font-bold">{real(o.preco)}</span></li>)}
      </ul>
    </div>
  );
}
