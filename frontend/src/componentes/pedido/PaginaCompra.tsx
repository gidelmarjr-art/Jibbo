import { useEffect, useRef, useState } from 'react';
import { Falha, fraseDe } from '../../lib/api.ts';
import { ORDEM, type Tamanho, cheios, completar, subtotal, vazia } from '../../lib/caixa-regras.ts';
import { atualizarSabores } from '../../lib/catalogo.ts';
import { enderecoAtual, useCarrinho, useCompra, useCotacao } from '../../lib/compra.ts';
import { validarDados, validarEndereco } from '../../lib/formulario.ts';
import { useAviso, useCaixa } from '../../lib/loja.ts';
import { contas, entregaPara, faltas } from '../../lib/pedido.ts';
import { ir, link } from '../../lib/rota.ts';
import { precoDe, real, sabores, temDe } from '../../lib/sabores.ts';
import { type Pagamento, criarPedido, novaChave } from '../../lib/servidor.ts';
import { ComoChega } from '../ComoChega.tsx';
import { Entra, Titulo } from '../Entra.tsx';
import { Seta } from '../SeletorSabores.tsx';
import { Fora } from '../Tampa.tsx';
import { EtapaCarrinho, NaBancada } from './EtapaCarrinho.tsx';
import { EtapaEntrega } from './EtapaEntrega.tsx';
import { EtapaPagamento, type Recusa } from './EtapaPagamento.tsx';
import { EmPe, Resumo } from './Resumo.tsx';

export type Etapa = 'carrinho' | 'entrega' | 'pagamento';
const ETAPAS = [['carrinho', 'Carrinho'], ['entrega', 'Entrega'], ['pagamento', 'Pagamento']] as const;
const TITULO: Record<Etapa, string> = { carrinho: 'Seu carrinho', entrega: 'Para onde vai?', pagamento: 'Como quer pagar?' };

/** O relógio anda sozinho: às 14h a van do dia seguinte fecha com a página aberta. */
function useAgora() {
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => { const id = setInterval(() => setAgora(new Date()), 15_000); return () => clearInterval(id); }, []);
  return agora;
}

const PRONTAS = [[4, 'Para conhecer', 0], [8, 'Para dividir', 5], [16, 'Quase todos os sabores', 10]] as const;
const encherPronta = (t: number, pular: number) => completar(vazia(t as Tamanho), [...ORDEM.slice(pular), ...ORDEM.slice(0, pular)].map((i) => sabores[i]).filter((s) => s?.disponivel).map((s) => s!.id));
/** Carrinho vazio: a caixa que ficou na bancada, ou três prontas para quem não quer escolher. */
function Vazio() {
  const por = useCarrinho((s) => s.por), ultimo = useCompra((s) => s.pedidos[0]), bancada = useCaixa((s) => cheios(s.espacos) > 0);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
        <p className="max-w-[36ch] text-lead leading-snug">Ainda não tem caixa aqui. Faça a sua do zero ou leve uma destas, prontas.</p>
        {!bancada && <a {...link('/minha-caixa')} className="botao">Fazer a minha caixa <Seta para="dir" /></a>}
        {ultimo && <a {...link(`/pedido/${ultimo.numero}`)} className="texto-link">Ver o último pedido</a>}
      </div>
      {bancada && <NaBancada />}
      <ul className="prontas">
        {PRONTAS.map(([t, nome, pular], i) => { const espacos = encherPronta(t, pular); return (
          <li key={nome}><Entra i={i} className="pronta">
            <div className="pronta-caixa" aria-hidden><Fora espacos={espacos} /></div>
            <div className="p-5"><h2 className="font-titulo text-[1.75rem] leading-none font-extrabold">{nome}</h2><EmPe espacos={espacos} />
              <div className="flex items-center justify-between gap-4"><p className="numero leading-tight"><strong className="block font-titulo text-[1.75rem] leading-none font-extrabold">{real(subtotal(espacos, precoDe))}</strong>{espacos.length} barras</p><button type="button" className="botao" onClick={() => { por(espacos); document.getElementById('carrinho')?.focus({ preventScroll: true }); }}>Levar esta</button></div></div>
          </Entra></li>
        ); })}
      </ul>
    </div>
  );
}

/** Do carrinho ao pedido feito. As três etapas dividem o mesmo resumo, que acompanha a pessoa. */
export function PaginaCompra({ etapa }: { etapa: Etapa }) {
  const agora = useAgora(), { itens, cupom, usarCupom } = useCarrinho(), compra = useCompra(), avisar = useAviso((s) => s.avisar), para = enderecoAtual(compra);
  const [tipo, setTipo] = useState<Pagamento['tipo']>('pix'), [ocupado, setOcupado] = useState(false);
  const cep = etapa === 'carrinho' ? compra.cep : para?.cep ?? '', consulta = useCotacao(cep, agora), entrega = consulta.cotacao && entregaPara(consulta.cotacao, compra);
  const c = contas(itens, precoDe, entrega?.opcao.preco ?? null, cupom), vazio = !itens.length, falta = faltas(itens, temDe);
  // pagar na entrega só existe onde a nossa van chega
  const forma = tipo === 'entrega' && !entrega?.local ? 'pix' : tipo;
  // a mesma tentativa leva a mesma chave: se a resposta se perder no caminho, tentar de novo não faz dois pedidos
  const chave = useRef('');
  useEffect(() => { chave.current = ''; }, [itens]);

  // quem abre /pagamento direto, ou recarrega, volta para o que ficou faltando
  const volta = etapa !== 'pagamento' ? null : vazio || falta.size ? 'carrinho' : compra.rascunho || !para || Object.keys({ ...validarDados(compra.dados), ...validarEndereco(para) }).length ? 'entrega' : null;
  useEffect(() => {
    if (!volta || location.pathname !== '/pagamento') return;
    const id = setTimeout(() => {
      if (location.pathname !== '/pagamento') return;
      history.replaceState(null, '', `/${volta}`); ir(`/${volta}`);
      avisar(volta === 'entrega' ? 'Confira os seus dados antes de pagar.' : 'Confira o carrinho antes de pagar.');
    });
    return () => clearTimeout(id);
  }, [volta, avisar]);

  const fechar = async (pagamento: Pagamento): Promise<Recusa | null> => {
    if (!entrega || !para || ocupado) return null;
    setOcupado(true);
    chave.current ||= novaChave();
    try {
      const p = await criarPedido({ chave: chave.current, dados: compra.dados, endereco: para, recado: compra.recado.trim(), itens, contas: c, entrega, pagamento });
      chave.current = '';
      useCompra.getState().lembrar(p); useCompra.getState().mudar({ recado: '' });
      // quem saiu da página enquanto o banco respondia fica onde está, com o caminho até o pedido
      if (location.pathname === '/pagamento') ir(`/pedido/${p.numero}`); else avisar(`Pedido ${p.numero} feito.`, { nome: 'Ver', fazer: () => ir(`/pedido/${p.numero}`) });
      useCarrinho.getState().limpar(); void atualizarSabores(true);
      return null;
    } catch (e) {
      const motivo = e instanceof Falha ? e.motivo : '', chegou = e instanceof Falha && e.status > 0;
      if (chegou) chave.current = '';
      if (motivo === 'cupom') usarCupom(null);
      if (motivo === 'preco' || motivo === 'estoque') await atualizarSabores(true);
      consulta.refazer();
      return { motivo, texto: chegou ? fraseDe(e) : 'A resposta da loja se perdeu no caminho. Tente de novo: o pedido não vai ser feito duas vezes.' };
    } finally { setOcupado(false); }
  };

  const montar = <a {...link('/minha-caixa')} className="botao w-full">Fazer uma caixa</a>;
  const acao = vazio ? montar : etapa === 'carrinho' ? falta.size ? <button type="button" className="botao w-full" onClick={() => document.querySelector('.falta')?.scrollIntoView({ block: 'center', behavior: 'smooth' })}>Trocar o que acabou</button> : <a {...link('/entrega')} className="botao w-full">Ir para a entrega <Seta para="dir" /></a>
    : etapa === 'entrega' ? <button type="submit" form="etapa" className="botao w-full">Ir para o pagamento <Seta para="dir" /></button>
      : <button type="submit" form="etapa" className="botao w-full" disabled={!entrega} aria-disabled={ocupado} data-ocupado={ocupado || undefined}>{ocupado ? 'Confirmando' : forma === 'pix' ? 'Gerar o Pix' : forma === 'cartao' ? `Pagar ${real(c.total)}` : 'Fazer o pedido'}</button>;
  const atual = ETAPAS.findIndex(([id]) => id === etapa), soTitulo = etapa === 'carrinho' && vazio, titulo = soTitulo ? 'Seu carrinho está vazio' : TITULO[etapa];

  return (
    <>
      <section id={etapa} tabIndex={-1} aria-labelledby="t-compra" className="compra bg-fundo">
        <div className="compra-topo">
          <Titulo key={titulo} nivel={1} id="t-compra" linhas={[titulo]} className="text-[clamp(2.5rem,min(1.3rem+2.5vw,7.2svh),4rem)]!" />
          {!soTitulo && <nav aria-label="Etapas da compra"><ol className="etapas">
            {ETAPAS.map(([id, nome], i) => <li key={id}>{i < atual ? <a {...link(`/${id}`)}>{nome}</a> : <span aria-current={i === atual ? 'step' : undefined}>{nome}</span>}</li>)}
          </ol></nav>}
        </div>
        {soTitulo ? <Vazio /> : !volta && (
          <div className="compra-corpo">
            <div key={etapa} className="min-w-0">
              {etapa === 'carrinho' ? <EtapaCarrinho cep={cep} entrega={entrega} consulta={consulta} falta={falta} /> : etapa === 'entrega' ? <EtapaEntrega entrega={entrega} consulta={consulta} />
                : entrega ? <EtapaPagamento total={c.total} entrega={entrega} tipo={forma} escolher={setTipo} ocupado={ocupado} fechar={fechar} />
                  : consulta.fora ? <SemLoja tentar={consulta.refazer} /> : <p className="rounded-(--rm) bg-painel p-5" role="status">Calculando a entrega.</p>}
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

/** A API não respondeu: diz isso e deixa tentar de novo, sem perder o que a pessoa já escreveu. */
export const SemLoja = ({ tentar }: { tentar: () => void }) => (
  <p className="recusa" role="alert"><span><strong className="block">A loja não respondeu.</strong>Confira a sua internet e tente de novo. O que você escreveu continua aqui.</span><button type="button" className="texto-link min-h-11" onClick={tentar}>Tentar de novo</button></p>
);
