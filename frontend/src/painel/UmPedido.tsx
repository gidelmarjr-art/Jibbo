import { useCallback, useEffect, useRef, useState } from 'react';
import { Falha, fraseDe } from '../lib/api.ts';
import { linhasDoEndereco, mascaraCpf, mascaraTelefone } from '../lib/formulario.ts';
import { conteudo } from '../lib/pedido.ts';
import { quandoFoi } from '../lib/quando.ts';
import { link } from '../lib/rota.ts';
import { nomeDe, saborPor } from '../lib/sabores.ts';
import type { PedidoApi, Situacao } from '../lib/servidor.ts';
import { Campo } from '../componentes/pedido/Campo.tsx';
import { EmPe, Linhas } from '../componentes/pedido/Resumo.tsx';
import { Selo } from './Pedidos.tsx';
import { type Email, NOMES, type PedidoDaLoja, chamar, hora, lerPedidoDaLoja, tentar } from './dados.ts';

const PASSO: Partial<Record<Situacao, [string, string]>> = { em_separacao: ['Começar a separar', 'O cliente vê que a caixa está na bancada e não pode mais cancelar.'], a_caminho: ['Saiu para entrega', 'O cliente recebe um e-mail avisando que a caixa está a caminho.'], entregue: ['Foi entregue', 'Fecha o pedido e avisa o cliente.'] };
const ENVIO: Record<Email['situacao'], string> = { na_fila: 'Na fila', enviado: 'Enviado', simulado: 'Não saiu: falta o servidor de e-mail', falhou: 'Não chegou' };
const PAGO = { pendente: 'Ainda não pagou', pago: 'Pago', na_entrega: 'Cobrar na entrega', devolvido: 'Dinheiro devolvido', cancelado: 'Nada foi cobrado' };
type Resposta = PedidoApi & Pick<PedidoDaLoja, 'telefone' | 'cpf' | 'proximas' | 'emails'>;

function Passo({ p, mudar, indo }: { p: PedidoDaLoja; mudar: (para: Situacao, rastreio?: string) => void; indo: boolean }) {
  const [rastreio, setRastreio] = useState(''), [erro, setErro] = useState(''), [certeza, setCerteza] = useState(false), para = p.proximas.find((x) => PASSO[x]), passo = para && PASSO[para], pede = para === 'a_caminho' && !p.entrega.local;
  if (!p.proximas.length) return null;
  const andar = () => { const r = rastreio.trim(); if (pede && r && !/^[A-Za-z0-9-]{4,40}$/.test(r)) return setErro('Use só letras e números, sem espaço.'); mudar(para!, pede && r ? r : undefined); };
  return (
    <section className="passo nao-imprime" aria-label="Próximo passo">
      {certeza ? <>
        <p className="leading-snug"><strong className="block">Cancelar o pedido {p.numero}?</strong>{p.pagamento.situacao === 'pago' ? 'O dinheiro volta para o cliente, e as barras voltam para o estoque.' : 'As barras voltam para o estoque. Nada foi cobrado.'}</p>
        <div className="passo-botoes"><button type="button" className="botao" disabled={indo} onClick={() => mudar('cancelado')}>Cancelar o pedido</button><button type="button" className="botao botao-branco" onClick={() => setCerteza(false)}>Voltar</button></div>
      </> : <>
        <p className="leading-snug">{passo ? passo[1] : 'Esperando o Pix cair. O pedido anda sozinho quando o pagamento chegar.'}</p>
        <div className="passo-botoes">
          {pede && <Campo nome="rastreio" rotulo="Código de rastreio" opcional valor={rastreio} mudar={(v) => { setRastreio(v.toUpperCase()); setErro(''); }} erro={erro} maxLength={40} autoComplete="off" spellCheck={false} />}
          {passo && <button type="button" className="botao" disabled={indo} onClick={andar}>{passo[0]}</button>}
          {p.proximas.includes('cancelado') && <button type="button" className="texto-link min-h-11" onClick={() => setCerteza(true)}>Cancelar o pedido</button>}
        </div>
      </>}
    </section>
  );
}

function Emails({ lista }: { lista: Email[] }) {
  const [aberto, setAberto] = useState<{ assunto: string; para: string; html: string } | null>(null), janela = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (aberto) janela.current?.showModal(); }, [aberto]);
  const abrir = async (id: number) => { const e = await tentar(chamar<{ assunto: string; para: string; html: string }>(`/emails/${id}`)); if (e) setAberto(e); };
  return (
    <section className="quadro nao-imprime"><h2>E-mails</h2>
      {lista.length ? <ul className="grid gap-2">{lista.map((e) => <li key={e.id} className="leading-snug"><button type="button" className="texto-link text-left" onClick={() => void abrir(e.id)}>{e.assunto}</button><span className="block">{ENVIO[e.situacao]}, {quandoFoi(hora(e.criado_em)).toLowerCase()}</span></li>)}</ul> : <p>Nenhum ainda.</p>}
      <dialog ref={janela} className="carta" aria-labelledby="t-carta" onClose={() => setAberto(null)} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        {aberto && <><div className="carta-topo"><p id="t-carta" className="min-w-0 leading-snug"><strong className="block">{aberto.assunto}</strong>Para {aberto.para}</p><button type="button" className="botao botao-claro" onClick={() => janela.current?.close()}>Fechar</button></div>
          <iframe title={aberto.assunto} srcDoc={aberto.html} sandbox="" /></>}
      </dialog>
    </section>
  );
}

export function UmPedido({ numero }: { numero: string }) {
  const [p, setP] = useState<PedidoDaLoja | null>(null), [erro, setErro] = useState(''), [indo, setIndo] = useState(false), cabeca = useRef<HTMLHeadingElement>(null);
  const buscar = useCallback(async () => {
    try { setP(lerPedidoDaLoja(await chamar<Resposta>(`/pedidos/${encodeURIComponent(numero)}`))); setErro(''); }
    catch (e) { setErro(e instanceof Falha && e.status === 404 ? 'Não há pedido com este número.' : fraseDe(e)); }
  }, [numero]);
  useEffect(() => { void buscar(); const id = setInterval(() => { if (!document.hidden) void buscar(); }, 20_000); return () => clearInterval(id); }, [buscar]);
  const mudar = async (para: Situacao, rastreio?: string) => {
    setIndo(true);
    const r = await tentar(chamar<Resposta>(`/pedidos/${encodeURIComponent(numero)}/situacao`, { corpo: { para, ...(rastreio && { rastreio }) } }), `${numero}: ${NOMES[para].toLowerCase()}.`);
    if (r) { setP(lerPedidoDaLoja(r)); cabeca.current?.focus({ preventScroll: true }); setTimeout(() => void buscar(), 1500); } else void buscar();
    setIndo(false);
  };
  const volta = <a {...link('/painel')} className="texto-link nao-imprime justify-self-start py-2">Todos os pedidos</a>;
  if (!p) return <div className="grid gap-4">{volta}<p className="text-lead" role="status">{erro || 'Buscando o pedido.'}</p></div>;
  const barras = p.itens.reduce((s, i) => s + i.q * i.espacos.length, 0);
  return (
    <div className="mesa-corpo">
      <div className="grid min-w-0 content-start gap-4">
        {volta}
        <div className="mesa-cabeca"><h1 ref={cabeca} tabIndex={-1} className="numero font-titulo text-[clamp(2.75rem,3.6vw,3.75rem)] leading-none font-extrabold outline-none">{p.numero}</h1><Selo s={p.situacao} /><button type="button" className="botao botao-claro nao-imprime ml-auto" onClick={() => print()}>Imprimir</button></div>
        <Passo key={p.situacao} p={p} mudar={(para, r) => void mudar(para, r)} indo={indo} />
        <section aria-labelledby="t-caixas" className="grid gap-2"><h2 id="t-caixas" className="mt-2 font-titulo text-[1.75rem] leading-none font-extrabold">{barras} barras para separar</h2>
          <ul className="grid gap-2">{p.itens.map((i) => (
            <li key={i.id} className="quadro caixa-separar"><div><strong className="numero font-titulo text-[1.5rem] leading-none font-extrabold">{i.q > 1 ? `${i.q} caixas` : '1 caixa'} de {i.espacos.length}</strong><EmPe espacos={i.espacos} /></div>
              <ul className="separar numero">{conteudo(i.espacos).map(({ id, n }) => { const s = saborPor(id); return <li key={id}><strong>{n}</strong>{s ? nomeDe(s) : id}</li>; })}</ul></li>
          ))}</ul></section>
        {p.recado && <section className="quadro bg-ceu!"><h2>Recado do cliente</h2><p className="text-lead leading-snug">{p.recado}</p></section>}
        <section className="quadro nao-imprime"><h2>O que já aconteceu</h2><ol className="quadro-lista numero">{p.historico.map((h, i) => <li key={i}><span>{NOMES[h.situacao]}</span><span>{quandoFoi(h.em)}</span></li>)}</ol></section>
      </div>
      <aside className="mesa-lado" aria-label="Cliente e pagamento">
        <section className="quadro"><h2>Entregar para</h2><p className="leading-snug"><strong className="block text-lead">{p.nome}</strong>{linhasDoEndereco(p.endereco).map((l) => <span key={l} className="block">{l}</span>)}{p.endereco.referencia && <span className="block">Referência: {p.endereco.referencia}</span>}</p>
          <p className="leading-snug"><strong className="block">{p.entrega.chega}</strong>{p.entrega.nome}{p.entrega.rastreio && <span className="numero block">Rastreio: {p.entrega.rastreio}</span>}</p>
          <p className="numero leading-snug">{mascaraTelefone(p.telefone)}<span className="block break-all">{p.email}</span><span className="nao-imprime block">CPF {mascaraCpf(p.cpf)}</span></p></section>
        <section className="quadro"><h2>Pagamento</h2><p className="leading-snug"><strong className="block">{PAGO[p.pagamento.situacao]}</strong>{p.pagamento.texto}</p><Linhas itens={p.itens} c={p.contas} entrega={p.entrega.nome} /></section>
        <Emails lista={p.emails} />
      </aside>
    </div>
  );
}
