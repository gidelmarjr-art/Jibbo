import { type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Falha, SEM_RESPOSTA, fraseDe } from '../../lib/api.ts';
import { useCarrinho, useCompra } from '../../lib/compra.ts';
import { linhasDoEndereco } from '../../lib/formulario.ts';
import { useAviso } from '../../lib/loja.ts';
import { qrSvg } from '../../lib/qr.ts';
import { quandoFoi } from '../../lib/quando.ts';
import { ir, link } from '../../lib/rota.ts';
import { real } from '../../lib/sabores.ts';
import { type Acesso, type Pedido, type Situacao, acharPedido, cancelarPedido, outroPix, simularPix, verPedido } from '../../lib/servidor.ts';
import { Entra, Titulo } from '../Entra.tsx';
import { Campo } from './Campo.tsx';
import { SemLoja } from './PaginaCompra.tsx';
import { EmPe, Linhas } from './Resumo.tsx';

const TITULO: Record<Situacao, string> = { aguardando_pagamento: 'Falta só o Pix', confirmado: 'Pedido confirmado', em_separacao: 'Sua caixa está na bancada', a_caminho: 'Sua caixa está a caminho', entregue: 'A caixa chegou', cancelado: 'Pedido cancelado' };
const apoio = (p: Pedido): string => ({
  aguardando_pagamento: p.pagamento.tipo === 'pix' ? 'O seu pedido está guardado. Assim que o Pix cair, ele vai para a bancada.' : 'Estamos esperando a resposta do banco. Esta página se atualiza sozinha.',
  confirmado: `Obrigado, ${p.nome.split(' ')[0]}. Mandamos os detalhes para ${p.email}.`,
  em_separacao: 'A gente está separando as barras e fechando a sua caixa.',
  a_caminho: p.entrega.local ? 'Deixe o celular por perto: quem entrega toca a campainha.' : 'A transportadora já está com ela.',
  entregue: 'Esperamos que você goste. Guarde as barras em lugar fresco e seco.',
  cancelado: { pix_vencido: 'O Pix não caiu a tempo, e as barras voltaram para a prateleira.', cliente: 'Cancelamos, como você pediu.', loja: 'Não conseguimos atender este pedido, e pedimos desculpas.' }[p.motivo ?? ''] ?? 'Este pedido foi cancelado.',
})[p.situacao];
const PAGAMENTO: Record<Pedido['pagamento']['situacao'], string> = { pendente: 'Esperando o pagamento', pago: 'Pago', na_entrega: 'A pagar na entrega', devolvido: 'Devolvido para você', cancelado: 'Nada foi cobrado' };

const CORES = ['#bcc8ee', '#f3d683', '#e2bd97', '#c3d8bf'], PASSOS: Situacao[] = ['confirmado', 'em_separacao', 'a_caminho', 'entregue'];
/** Quando cada passo deve acontecer e o que ele é. O que já aconteceu troca a previsão pela hora de verdade. */
function planoDe({ entrega: e }: Pedido): [string, string][] {
  if (!e.local) return [['Agora', 'Recebemos o seu pedido'], ['Em 1 dia útil', 'A gente separa e embala'], ['No caminho', `${e.nome} leva a sua caixa`], [e.chega, 'A caixa toca a sua campainha']];
  const van = e.metodo === 'van', dia = e.chega.split(',')[0]!;
  return [['Agora', 'Recebemos o seu pedido'], ['Na véspera', 'A gente separa e embala'], [`${dia}, ${van ? '9h' : '18h'}`, van ? 'A van sai com o seu pedido' : 'O entregador sai com o seu pedido'], [`Até as ${van ? '13h' : '21h'}`, 'A caixa toca a sua campainha']];
}

function Caminho({ pedido: p }: { pedido: Pedido }) {
  const plano = planoDe(p), agora = PASSOS.indexOf(p.situacao);
  return (
    <section aria-labelledby="t-caminho">
      <h2 id="t-caminho" className="font-titulo text-[1.625rem] leading-none font-extrabold">{agora < 0 ? 'Depois do pagamento' : 'O caminho da sua caixa'}</h2>
      <ol className="caminho">{plano.map(([previsao, oque], i) => { const foi = p.historico.find((h) => h.situacao === PASSOS[i]); return (
        <li key={i} data-passo={i === agora ? 'agora' : foi ? 'feito' : 'depois'} aria-current={i === agora ? 'step' : undefined} style={{ background: foi ? CORES[i] : undefined }}>
          <p className="numero font-titulo text-[1.5rem] leading-none font-extrabold">{foi ? quandoFoi(foi.em) : previsao}</p><p className="mt-2 leading-snug font-medium">{oque}</p>
        </li>); })}</ol>
      {p.entrega.rastreio && <p className="mt-3 leading-snug">Código de rastreio: <strong className="numero">{p.entrega.rastreio}</strong></p>}
    </section>
  );
}

type Fazer = (acao: (a: Acesso) => Promise<Pedido>, depois?: string) => Promise<void>;
/** O código e o QR do Pix, com o tempo que falta. */
function Pix({ pedido, pix, fazer, ocupado }: { pedido: Pedido; pix: { codigo: string; ate: number }; fazer: Fazer; ocupado: boolean }) {
  const avisar = useAviso((s) => s.avisar), [agora, setAgora] = useState(Date.now);
  useEffect(() => { const id = setInterval(() => setAgora(Date.now()), 1000); return () => clearInterval(id); }, []);
  const figura = useMemo(() => qrSvg(pix.codigo), [pix.codigo]), falta = Math.max(0, Math.ceil((pix.ate - agora) / 1000));
  const copiar = async () => {
    try { await navigator.clipboard.writeText(pix.codigo); avisar('Código copiado.'); }
    catch { const el = document.getElementById('c-pix') as HTMLInputElement | null; el?.focus(); el?.select(); avisar('Não deu para copiar sozinho. O código já está marcado: copie por ele.'); }
  };
  if (falta === 0) return (
    <div className="pix pix-vencido"><p className="max-w-[40ch] leading-snug"><strong className="block font-titulo text-[1.625rem] leading-tight font-extrabold">O código venceu</strong>Nada foi cobrado, e as suas barras ainda estão separadas.</p><button type="button" className="botao" disabled={ocupado} onClick={() => void fazer(outroPix, 'Código novo na tela.')}>Gerar outro código</button></div>
  );
  return (
    <div className="pix">
      <svg className="pix-qr" viewBox={`0 0 ${figura.lado} ${figura.lado}`} role="img" aria-label="QR code do Pix" shapeRendering="crispEdges"><path d={figura.d} fill="currentColor" /></svg>
      <div className="min-w-0 space-y-4">
        <p className="leading-snug"><strong className="numero block font-titulo text-[2.5rem] leading-none font-extrabold">{real(pedido.contas.total)}</strong>Leia o QR code no app do seu banco ou copie o código. <span className="numero whitespace-nowrap">Vale por {Math.floor(falta / 60)}:{String(falta % 60).padStart(2, '0')}.</span></p>
        <div className="campo"><div className="campo-caixa"><label htmlFor="c-pix">Pix copia e cola</label><input id="c-pix" readOnly value={pix.codigo} onFocus={(e) => e.currentTarget.select()} /><button type="button" className="campo-botao" onClick={() => void copiar()}>Copiar</button></div></div>
        {pedido.teste && <p className="aviso-teste"><span>Este código é de demonstração e não cobra nada.</span><button type="button" className="texto-link min-h-11" disabled={ocupado} onClick={() => void fazer(simularPix)}>Simular o pagamento</button></p>}
      </div>
    </div>
  );
}

/** Cancelar pede confirmação ali mesmo, sem janela por cima. */
function Cancelar({ pedido, fazer, ocupado }: { pedido: Pedido; fazer: Fazer; ocupado: boolean }) {
  const [certeza, setCerteza] = useState(false);
  if (!certeza) return <button type="button" className="texto-link min-h-11 justify-self-center" onClick={() => setCerteza(true)}>Cancelar o pedido</button>;
  return (
    <div className="grid gap-2 rounded-(--rm) bg-fundo p-4" role="group" aria-labelledby="t-certeza">
      <p id="t-certeza" className="text-center leading-snug"><strong className="block">Cancelar mesmo?</strong>{pedido.pagamento.situacao === 'pago' ? 'O dinheiro volta pela mesma forma de pagamento.' : 'Nada será cobrado.'}</p>
      <button type="button" className="botao" autoFocus disabled={ocupado} onClick={() => void fazer(cancelarPedido)}>Cancelar o pedido</button>
      <button type="button" className="botao botao-claro" onClick={() => setCerteza(false)}>Ficar com ele</button>
    </div>
  );
}

function Aberto({ pedido: p, fazer, ocupado }: { pedido: Pedido; fazer: Fazer; ocupado: boolean }) {
  const { itens, contas: c, endereco, entrega, pagamento, recado } = p, fim = p.situacao === 'cancelado';
  const deNovo = () => { const { por } = useCarrinho.getState(); itens.forEach((i) => { for (let k = 0; k < i.q; k++) por(i.espacos); }); ir('/carrinho'); };
  return (
    <div className="compra-corpo">
      <div className="min-w-0 space-y-7">
        {pagamento.pix && <Pix pedido={p} pix={pagamento.pix} fazer={fazer} ocupado={ocupado} />}
        {fim ? <p className="pix pix-vencido leading-snug"><span><strong className="block font-titulo text-[1.625rem] leading-tight font-extrabold">{pagamento.situacao === 'devolvido' ? `${real(c.total)} voltam para você` : 'Nada foi cobrado'}</strong>{pagamento.situacao === 'devolvido' ? 'Pela mesma forma de pagamento. No cartão, o estorno pode aparecer só na próxima fatura.' : 'Se ainda quiser as barras, é só pedir de novo.'}</span></p> : <Caminho pedido={p} />}
        <dl className="confere">
          <div><dt>{fim ? 'Iria para' : 'Vai para'}</dt><dd>{p.nome}{linhasDoEndereco(endereco).map((l) => <span key={l} className="block">{l}</span>)}{endereco.referencia && <span className="block">Referência: {endereco.referencia}</span>}</dd></div>
          <div><dt>Entrega</dt><dd>{entrega.nome}<br />{entrega.chega}{recado && <span className="mt-2 block">Recado: {recado}</span>}</dd></div>
          <div><dt>Pagamento</dt><dd>{pagamento.texto}<br />{PAGAMENTO[pagamento.situacao]}</dd></div>
        </dl>
      </div>
      <aside className="resumo" aria-labelledby="t-numero">
        <h2 id="t-numero" className="leading-tight">Pedido<strong className="numero block font-titulo text-[2.25rem] leading-none font-extrabold">{p.numero}</strong></h2>
        <ul className="resumo-caixas">{itens.map((i) => <li key={i.id}><EmPe espacos={i.espacos} /><span className="numero">{i.q > 1 ? `${i.q} caixas` : 'Caixa'} de {i.espacos.length}</span></li>)}</ul>
        <Linhas itens={itens} c={c} entrega={entrega.nome} />
        <Entra y={12} className="grid gap-2"><button type="button" className="botao" onClick={deNovo}>Pedir de novo</button><a {...link('/')} className="botao botao-branco">Voltar ao início</a>
          {p.podeCancelar && <Cancelar pedido={p} fazer={fazer} ocupado={ocupado} />}
          {p.teste && <p className="mt-1 text-center text-mini leading-snug">Loja de demonstração: nada é cobrado nem enviado.</p>}</Entra>
      </aside>
    </div>
  );
}

const ENCERRADO = new Set<Situacao>(['entregue', 'cancelado']);
/** O pedido no servidor, sempre atualizado: a cada 4 segundos enquanto espera o Pix, depois a cada 20. Com a aba escondida, para. */
function usePedido(acesso: Acesso | undefined) {
  const [pedido, setPedido] = useState<Pedido | null>(null), [erro, setErro] = useState<'fora' | 'chave' | null>(null), [volta, setVolta] = useState(0), { numero, chave } = acesso ?? {};
  const situacao = pedido?.numero === numero ? pedido?.situacao : undefined;
  useEffect(() => {
    if (!numero || !chave) return;
    const c = new AbortController();
    let id = 0;
    const olhar = async () => {
      if (!document.hidden) try { setPedido(await verPedido({ numero, chave }, c.signal)); setErro(null); }
      catch (e) { if (c.signal.aborted) return; setErro(e instanceof Falha && [401, 404].includes(e.status) ? 'chave' : 'fora'); }
      if (!c.signal.aborted && !(situacao && ENCERRADO.has(situacao))) id = window.setTimeout(olhar, situacao === 'aguardando_pagamento' ? 4000 : 20_000);
    };
    // quem acabou de receber o pedido espera uma volta; quem chega agora busca já
    if (situacao) id = window.setTimeout(olhar, situacao === 'aguardando_pagamento' ? 4000 : 20_000); else void olhar();
    const voltou = () => { if (!document.hidden) { clearTimeout(id); void olhar(); } };
    document.addEventListener('visibilitychange', voltou);
    return () => { c.abort(); clearTimeout(id); document.removeEventListener('visibilitychange', voltou); };
  }, [numero, chave, situacao, volta]);
  return { pedido: pedido?.numero === numero ? pedido : null, setPedido, erro, refazer: useCallback(() => { setErro(null); setVolta((v) => v + 1); }, []) };
}

/** Procurar pelo número e pelo e-mail, e os pedidos feitos neste aparelho. */
function Procurar({ numero: inicial }: { numero: string }) {
  const { pedidos, lembrar, dados } = useCompra(), form = useRef<HTMLFormElement>(null);
  const [numero, setNumero] = useState(inicial), [email, setEmail] = useState(dados.email), [erro, setErro] = useState(''), [indo, setIndo] = useState(false), outros = pedidos.filter((p) => p.numero !== inicial);
  const achar = async (e: FormEvent) => {
    e.preventDefault();
    if (!numero.trim() || !email.trim()) return setErro('Escreva o número do pedido e o e-mail da compra.');
    setIndo(true); setErro('');
    try { const p = await acharPedido(numero.trim(), email.trim()); lembrar(p); ir(`/pedido/${p.numero}`); } catch (x) { setErro(fraseDe(x)); } finally { setIndo(false); }
  };
  return (
    <div className="procurar">
      <form ref={form} onSubmit={(e) => void achar(e)} noValidate className="resumo static!">
        <h2 className="font-titulo text-[1.75rem] leading-none font-extrabold">Pelo número</h2>
        <Campo nome="numero-pedido" rotulo="Número do pedido" valor={numero} mudar={(v) => { setNumero(v.toUpperCase()); setErro(''); }} maxLength={9} autoComplete="off" autoCapitalize="characters" spellCheck={false} dica="Começa com JB e está no e-mail da compra." />
        <Campo nome="email-pedido" rotulo="E-mail da compra" valor={email} mudar={(v) => { setEmail(v); setErro(''); }} type="email" inputMode="email" autoComplete="email" maxLength={90} />
        {erro && <p className="recusa" role="alert"><span>{erro}</span></p>}
        <button type="submit" className="botao" disabled={indo}>{indo ? 'Procurando' : 'Ver o pedido'}</button>
      </form>
      <section aria-labelledby="t-daqui">
        <h2 id="t-daqui" className="font-titulo text-[1.75rem] leading-none font-extrabold">Feitos neste aparelho</h2>
        {outros.length ? <ul className="mt-4 grid gap-2 sm:grid-cols-2">{outros.map((p) => <li key={p.numero}><a {...link(`/pedido/${p.numero}`)} className="opcao numero justify-between font-titulo text-[1.5rem] font-extrabold">{p.numero}<span aria-hidden>→</span></a></li>)}</ul>
          : <p className="mt-3 max-w-[44ch] leading-snug">Nenhum por enquanto. Se você comprou em outro aparelho, procure pelo número ou abra o link que foi no seu e-mail.</p>}
      </section>
    </div>
  );
}

/** /pedido/JB-XXXXXX abre um pedido; /acompanhar procura. O link do e-mail traz a chave depois do #, que não vai para servidor nenhum. */
export function PaginaPedido({ caminho }: { caminho: string }) {
  const { pedidos, lembrar, esquecer } = useCompra(), avisar = useAviso((s) => s.avisar), [, pagina, n] = caminho.split('/'), numero = decodeURIComponent(n ?? '').toUpperCase();
  useEffect(() => {
    const ler = () => {
      const chave = new URLSearchParams(location.hash.slice(1)).get('chave');
      if (!numero || !chave) return;
      lembrar({ numero, chave }); history.replaceState(history.state, '', location.pathname);
    };
    ler();
    // o mesmo link, aberto de novo por cima desta página, só muda o que vem depois do #
    addEventListener('hashchange', ler);
    return () => removeEventListener('hashchange', ler);
  }, [numero, lembrar]);
  const acesso = numero ? pedidos.find((p) => p.numero === numero) : undefined, { pedido, setPedido, erro, refazer } = usePedido(acesso), [ocupado, setOcupado] = useState(false);
  useEffect(() => { if (erro === 'chave' && numero) esquecer(numero); }, [erro, numero, esquecer]);
  const fazer: Fazer = async (acao, depois) => {
    if (!acesso || ocupado) return;
    setOcupado(true);
    try { setPedido(await acao(acesso)); if (depois) avisar(depois); document.getElementById('pedido')?.focus({ preventScroll: true }); scrollTo({ top: 0 }); }
    catch (e) { avisar(fraseDe(e)); refazer(); } finally { setOcupado(false); }
  };
  const titulo = pedido ? TITULO[pedido.situacao] : acesso ? erro === 'fora' ? 'Sem resposta da loja' : 'Buscando o pedido' : 'Onde está a minha caixa?';
  return (
    <section id={pagina} tabIndex={-1} aria-labelledby="t-pedido" className="compra bg-fundo">
      <div className="space-y-2">
        <Titulo key={titulo} nivel={1} id="t-pedido" linhas={[titulo]} className="text-[clamp(2.5rem,min(1.3rem+2.5vw,7.2svh),4rem)]!" />
        <p className="text-lead leading-snug" aria-live="polite">{pedido ? apoio(pedido) : acesso ? erro === 'fora' ? SEM_RESPOSTA : 'Só um instante.' : 'Escreva o número do pedido e o e-mail que você usou na compra.'}</p>
      </div>
      {pedido ? <Aberto pedido={pedido} fazer={fazer} ocupado={ocupado} /> : !acesso ? <Procurar key={numero} numero={numero} /> : erro === 'fora' && <SemLoja tentar={refazer} />}
    </section>
  );
}
