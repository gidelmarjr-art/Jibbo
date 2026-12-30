import { useEffect, useState } from 'react';
import { ORDEM, type Tamanho, cheios, completar, subtotal, vazia } from '../../lib/caixa-regras.ts';
import { enderecoAtual, useCarrinho, useCompra } from '../../lib/compra.ts';
import { validarDados, validarEndereco } from '../../lib/formulario.ts';
import { useAviso, useCaixa } from '../../lib/loja.ts';
import { PIX_MINUTOS, codigoPix } from '../../lib/pagamento.ts';
import { contas, cupomDe, entregaPara, novoNumero } from '../../lib/pedido.ts';
import { ir, link } from '../../lib/rota.ts';
import { precoDe, real, sabores } from '../../lib/sabores.ts';
import { ComoChega } from '../ComoChega.tsx';
import { Entra, Titulo } from '../Entra.tsx';
import { Seta } from '../SeletorSabores.tsx';
import { Fora } from '../Tampa.tsx';
import { EtapaCarrinho, NaBancada } from './EtapaCarrinho.tsx';
import { EtapaEntrega } from './EtapaEntrega.tsx';
import { EtapaPagamento, type Pagamento } from './EtapaPagamento.tsx';
import { PedidoFeito } from './PedidoFeito.tsx';
import { EmPe, Resumo } from './Resumo.tsx';

export type Etapa = 'carrinho' | 'entrega' | 'pagamento' | 'pedido';
const ETAPAS = [['carrinho', 'Carrinho'], ['entrega', 'Entrega'], ['pagamento', 'Pagamento']] as const;
const TITULO: Record<Etapa, string> = { carrinho: 'Seu carrinho', entrega: 'Para onde vai?', pagamento: 'Como quer pagar?', pedido: 'Pedido feito' };

/** O relógio anda sozinho: às 14h a van do dia seguinte fecha com a página aberta. */
function useAgora() {
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => { const id = setInterval(() => setAgora(new Date()), 15_000); return () => clearInterval(id); }, []);
  return agora;
}

const PRONTAS = ([[4, 'Para conhecer', 0], [8, 'Para dividir', 5], [16, 'Quase todos os sabores', 10]] as const).map(([t, nome, pular]) => ({ nome, espacos: completar(vazia(t as Tamanho), [...ORDEM.slice(pular), ...ORDEM.slice(0, pular)].map((i) => sabores[i]).filter((s) => s?.disponivel).map((s) => s!.id)) }));
/** Carrinho vazio: a caixa que ficou na bancada, ou três prontas para quem não quer escolher. */
function Vazio() {
  const por = useCarrinho((s) => s.por), pedido = useCompra((s) => s.pedido), bancada = useCaixa((s) => cheios(s.espacos) > 0);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
        <p className="max-w-[36ch] text-lead leading-snug">Ainda não tem caixa aqui. Faça a sua do zero ou leve uma destas, prontas.</p>
        {!bancada && <a {...link('/minha-caixa')} className="botao">Fazer a minha caixa <Seta para="dir" /></a>}
        {pedido && <a {...link('/pedido')} className="texto-link">Ver o último pedido</a>}
      </div>
      {bancada && <NaBancada />}
      <ul className="prontas">
        {PRONTAS.map(({ nome, espacos }, i) => (
          <li key={nome}><Entra i={i} className="pronta">
            <div className="pronta-caixa" aria-hidden><Fora espacos={espacos} /></div>
            <div className="p-5"><h2 className="font-titulo text-[1.75rem] leading-none font-extrabold">{nome}</h2><EmPe espacos={espacos} />
              <div className="flex items-center justify-between gap-4"><p className="numero leading-tight"><strong className="block font-titulo text-[1.75rem] leading-none font-extrabold">{real(subtotal(espacos, precoDe))}</strong>{espacos.length} barras</p><button type="button" className="botao" onClick={() => { por(espacos); document.getElementById('carrinho')?.focus({ preventScroll: true }); }}>Levar esta</button></div></div>
          </Entra></li>
        ))}
      </ul>
    </div>
  );
}

/** Do carrinho ao pedido feito. As três etapas dividem o mesmo resumo, que acompanha a pessoa. */
export function PaginaCompra({ etapa }: { etapa: Etapa }) {
  const agora = useAgora(), { itens, cupom } = useCarrinho(), compra = useCompra(), avisar = useAviso((s) => s.avisar), para = enderecoAtual(compra), { pedido } = compra;
  const [tipo, setTipo] = useState<Pagamento['tipo']>('pix'), [ocupado, setOcupado] = useState(false);
  const cep = etapa === 'carrinho' ? compra.cep : para?.cep ?? '', entrega = entregaPara(cep, agora, compra), c = contas(itens, precoDe, entrega?.opcao.preco ?? null, cupomDe(cupom)), vazio = !itens.length;
  // pagar na entrega só existe onde a nossa van chega
  const forma = tipo === 'entrega' && !entrega?.local ? 'pix' : tipo;

  // quem abre /pagamento direto, ou recarrega, volta para o que ficou faltando
  const falta = etapa !== 'pagamento' ? null : vazio ? 'carrinho' : compra.rascunho || !para || Object.keys({ ...validarDados(compra.dados), ...validarEndereco(para) }).length ? 'entrega' : null;
  useEffect(() => {
    if (!falta || location.pathname !== '/pagamento') return;
    const id = setTimeout(() => {
      history.replaceState(null, '', `/${falta}`); ir(`/${falta}`);
      if (falta === 'entrega') avisar('Confira os seus dados antes de pagar.');
    });
    return () => clearTimeout(id);
  }, [falta, avisar]);

  const fechar = async (pagamento: Pagamento, recusar: boolean) => {
    if (!entrega || !para) return true;
    setOcupado(true);
    // o tempo que um banco levaria para responder; aqui ninguém é consultado
    await new Promise((ok) => setTimeout(ok, pagamento.tipo === 'cartao' ? 1600 : 700));
    setOcupado(false);
    if (location.pathname !== '/pagamento') return true;
    if (recusar) return false;
    const numero = novoNumero(), { dia, opcao, local } = entrega;
    useCompra.getState().mudar({ pedido: {
      numero, itens, contas: c, cupom, nome: compra.dados.nome.trim(), email: compra.dados.email.trim(), endereco: para, recado: compra.recado.trim(),
      entrega: { local, metodo: opcao.id, nome: opcao.nome, chega: dia ? `${dia.data}, ${opcao.quando}` : entrega.chega },
      pagamento, pago: pagamento.tipo === 'cartao', ...(pagamento.tipo === 'pix' && { pix: { codigo: codigoPix(c.total, numero), ate: Date.now() + PIX_MINUTOS * 60_000 } }),
    }, recado: '' });
    ir('/pedido');
    useCarrinho.getState().limpar();
    return true;
  };

  const montar = <a {...link('/minha-caixa')} className="botao w-full">Fazer uma caixa</a>;
  const acao = vazio ? montar : etapa === 'carrinho' ? <a {...link('/entrega')} className="botao w-full">Ir para a entrega <Seta para="dir" /></a>
    : etapa === 'entrega' ? <button type="submit" form="etapa" className="botao w-full">Ir para o pagamento <Seta para="dir" /></button>
      : <button type="submit" form="etapa" className="botao w-full" aria-disabled={ocupado} data-ocupado={ocupado || undefined}>{ocupado ? 'Confirmando' : forma === 'pix' ? 'Gerar o Pix' : forma === 'cartao' ? `Pagar ${real(c.total)}` : 'Fazer o pedido'}</button>;
  const atual = ETAPAS.findIndex(([id]) => id === etapa), semPedido = etapa === 'pedido' && !pedido, soTitulo = (etapa === 'carrinho' && vazio) || semPedido, espera = !!pedido?.pix && !pedido.pago;
  const titulo = etapa === 'carrinho' && vazio ? 'Seu carrinho está vazio' : semPedido ? 'Nenhum pedido ainda' : etapa === 'pedido' && espera ? 'Falta só o Pix' : TITULO[etapa];

  return (
    <>
      <section id={etapa} tabIndex={-1} aria-labelledby="t-compra" className="compra bg-fundo">
        <div className={etapa === 'pedido' ? 'space-y-2' : 'compra-topo'}>
          <Titulo key={titulo} nivel={1} id="t-compra" linhas={[titulo]} className="text-[clamp(2.5rem,min(1.3rem+2.5vw,7.2svh),4rem)]!" />
          {etapa !== 'pedido' && !soTitulo && <nav aria-label="Etapas da compra"><ol className="etapas">
            {ETAPAS.map(([id, nome], i) => <li key={id}>{i < atual ? <a {...link(`/${id}`)}>{nome}</a> : <span aria-current={i === atual ? 'step' : undefined}>{nome}</span>}</li>)}
          </ol></nav>}
          {etapa === 'pedido' && pedido && <p className="text-lead leading-snug">{espera ? 'O seu pedido está guardado. Assim que o Pix cair, ele vai para a bancada.' : `Obrigado, ${pedido.nome.split(' ')[0]}. A sua caixa já está na nossa lista.`}</p>}
        </div>
        {semPedido || (etapa === 'carrinho' && vazio) ? <Vazio /> : etapa === 'pedido' ? <PedidoFeito pedido={pedido!} /> : !falta && (
          <div className="compra-corpo">
            <div key={etapa} className="min-w-0">
              {etapa === 'carrinho' ? <EtapaCarrinho cep={cep} entrega={entrega} /> : etapa === 'entrega' ? <EtapaEntrega entrega={entrega} /> : entrega && <EtapaPagamento total={c.total} entrega={entrega} tipo={forma} escolher={setTipo} ocupado={ocupado} fechar={fechar} />}
            </div>
            <Resumo c={c} entrega={entrega?.opcao.nome} acao={acao} mostraCaixas={etapa !== 'carrinho'} />
            <div className="barra-compra"><p className="numero leading-tight">{vazio ? 'Carrinho vazio' : <>Total<strong className="block font-titulo text-[1.75rem] leading-none font-extrabold">{real(c.total)}</strong></>}</p>{acao}</div>
          </div>
        )}
      </section>
      {etapa === 'entrega' && <ComoChega agora={agora} />}
    </>
  );
}
