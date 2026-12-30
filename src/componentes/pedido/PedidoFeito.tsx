import { useEffect, useMemo, useState } from 'react';
import { type Pedido, useCarrinho, useCompra } from '../../lib/compra.ts';
import { linhasDoEndereco } from '../../lib/formulario.ts';
import { useAviso } from '../../lib/loja.ts';
import { PIX, PIX_MINUTOS } from '../../lib/pagamento.ts';
import { qrSvg } from '../../lib/qr.ts';
import { ir, link } from '../../lib/rota.ts';
import { real } from '../../lib/sabores.ts';
import { Entra } from '../Entra.tsx';
import { EmPe, Linhas } from './Resumo.tsx';

const CORES = ['#bcc8ee', '#f3d683', '#e2bd97', '#c3d8bf'];
/** O que acontece com a caixa daqui para a frente, no dia e no jeito que a pessoa escolheu. */
function caminhoDe({ entrega: e }: Pedido): [string, string][] {
  if (!e.local) return [['Agora', 'Recebemos o seu pedido'], ['Em 1 dia útil', 'A gente separa, embala e despacha'], ['No caminho', `${e.nome} leva a sua caixa`], [e.chega, 'A caixa toca a sua campainha']];
  const van = e.metodo === 'van', dia = e.chega.split(',')[0]!;
  return [['Agora', 'Recebemos o seu pedido'], ['Na véspera', 'A gente separa e embala'], [`${dia}, ${van ? '9h' : '18h'}`, van ? 'A van sai com o seu pedido' : 'O entregador sai com o seu pedido'], [`Até as ${van ? '13h' : '21h'}`, 'A caixa toca a sua campainha']];
}

/** O código e o QR do Pix, com o tempo que falta. */
function Pix({ pedido, pix }: { pedido: Pedido; pix: NonNullable<Pedido['pix']> }) {
  const mudar = useCompra((s) => s.mudar), avisar = useAviso((s) => s.avisar), [agora, setAgora] = useState(Date.now);
  useEffect(() => { const id = setInterval(() => setAgora(Date.now()), 1000); return () => clearInterval(id); }, []);
  const figura = useMemo(() => qrSvg(pix.codigo), [pix.codigo]), falta = Math.max(0, Math.ceil((pix.ate - agora) / 1000)), venceu = falta === 0;
  const copiar = async () => {
    try { await navigator.clipboard.writeText(pix.codigo); avisar('Código copiado.'); }
    catch { const el = document.getElementById('c-pix') as HTMLInputElement | null; el?.focus(); el?.select(); avisar('Não deu para copiar sozinho. O código já está marcado: copie por ele.'); }
  };
  if (venceu) return (
    <div className="pix pix-vencido"><p className="max-w-[40ch] leading-snug"><strong className="block font-titulo text-[1.625rem] leading-tight font-extrabold">O código venceu</strong>Nada foi cobrado, e o seu pedido continua aqui.</p><button type="button" className="botao" onClick={() => mudar({ pedido: { ...pedido, pix: { ...pix, ate: Date.now() + PIX_MINUTOS * 60_000 } } })}>Gerar outro código</button></div>
  );
  return (
    <div className="pix">
      <svg className="pix-qr" viewBox={`0 0 ${figura.lado} ${figura.lado}`} role="img" aria-label="QR code do Pix" shapeRendering="crispEdges"><path d={figura.d} fill="currentColor" /></svg>
      <div className="min-w-0 space-y-4">
        <p className="leading-snug"><strong className="numero block font-titulo text-[2.5rem] leading-none font-extrabold">{real(pedido.contas.total)}</strong>Leia o QR code no app do seu banco ou copie o código. <span className="numero whitespace-nowrap">Vale por {Math.floor(falta / 60)}:{String(falta % 60).padStart(2, '0')}.</span></p>
        <div className="campo"><div className="campo-caixa"><label htmlFor="c-pix">Pix copia e cola</label><input id="c-pix" readOnly value={pix.codigo} onFocus={(e) => e.currentTarget.select()} /><button type="button" className="campo-botao" onClick={() => void copiar()}>Copiar</button></div></div>
        {!PIX.chave && <p className="aviso-teste"><span>Este código é de demonstração e não cobra nada.</span><button type="button" className="texto-link min-h-11" onClick={() => { mudar({ pedido: { ...pedido, pago: true } }); requestAnimationFrame(() => document.getElementById('pedido')?.focus({ preventScroll: true })); }}>Simular o pagamento</button></p>}
      </div>
    </div>
  );
}

export function PedidoFeito({ pedido }: { pedido: Pedido }) {
  const { itens, contas: c, cupom, endereco, entrega, pagamento, recado } = pedido, espera = !!pedido.pix && !pedido.pago;
  const deNovo = () => { const { por } = useCarrinho.getState(); itens.forEach((i) => { for (let k = 0; k < i.q; k++) por(i.espacos); }); ir('/carrinho'); };
  return (
    <div className="compra-corpo">
      <div className="min-w-0 space-y-7">
        {espera && <Pix pedido={pedido} pix={pedido.pix!} />}
        <section aria-labelledby="t-caminho">
          <h2 id="t-caminho" className="font-titulo text-[1.625rem] leading-none font-extrabold">{espera ? 'Depois do pagamento' : 'O caminho da sua caixa'}</h2>
          <ol className="caminho">{caminhoDe(pedido).map(([quando, oque], i) => <li key={quando} data-agora={(!espera && i === 0) || undefined} style={{ background: espera ? undefined : CORES[i] }}><p className="font-titulo text-[1.625rem] leading-none font-extrabold">{quando}</p><p className="mt-2 leading-snug font-medium">{oque}</p></li>)}</ol>
        </section>
        <dl className="confere">
          <div><dt>Vai para</dt><dd>{pedido.nome}{linhasDoEndereco(endereco).map((l) => <span key={l} className="block">{l}</span>)}{endereco.referencia && <span className="block">Referência: {endereco.referencia}</span>}</dd></div>
          <div><dt>Chega</dt><dd>{entrega.nome}<br />{entrega.chega}{recado && <span className="mt-2 block">Recado: {recado}</span>}</dd></div>
          <div><dt>Pagamento</dt><dd>{pagamento.texto}<br />{pagamento.tipo === 'entrega' ? 'A pagar na entrega' : espera ? 'Esperando o Pix' : 'Aprovado'}</dd></div>
        </dl>
      </div>
      <aside className="resumo" aria-labelledby="t-numero">
        <h2 id="t-numero" className="leading-tight">Pedido<strong className="numero block font-titulo text-[2.25rem] leading-none font-extrabold">{pedido.numero}</strong></h2>
        <ul className="resumo-caixas">{itens.map((i) => <li key={i.id}><EmPe espacos={i.espacos} /><span className="numero">{i.q > 1 ? `${i.q} caixas` : 'Caixa'} de {i.espacos.length}</span></li>)}</ul>
        <Linhas itens={itens} c={c} cupom={cupom} entrega={entrega.nome} />
        <Entra y={12} className="grid gap-2"><button type="button" className="botao" onClick={deNovo}>Pedir de novo</button><a {...link('/')} className="botao botao-branco">Voltar ao início</a><p className="mt-1 text-center text-mini leading-snug">Loja de demonstração: nenhum e-mail foi enviado, nada foi cobrado.</p></Entra>
      </aside>
    </div>
  );
}
