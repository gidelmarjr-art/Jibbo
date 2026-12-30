import { type FormEvent, useRef, useState } from 'react';
import { enderecoAtual, useCompra } from '../../lib/compra.ts';
import { dinheiroDe, linhasDoEndereco, mascaraDinheiro, mascaraValidade, so } from '../../lib/formulario.ts';
import { type Cartao, PIX_MINUTOS, TESTE, bandeiraDe, mascaraCartao, parcelas, semCartao, tokenDeTeste, validarCartao } from '../../lib/pagamento.ts';
import type { Entrega } from '../../lib/pedido.ts';
import { link, semMovimento } from '../../lib/rota.ts';
import { real } from '../../lib/sabores.ts';
import type { Pagamento } from '../../lib/servidor.ts';
import { Marca } from '../Marca.tsx';
import { Campo, Lista, focarErro } from './Campo.tsx';

/** Por que o pedido não entrou. O motivo diz qual saída oferecer. */
export type Recusa = { motivo: string; texto: string };

/** O cartão que se preenche junto com a pessoa e vira quando ela chega no código de trás. */
function CartaoVisual({ c, virado }: { c: Cartao; virado: boolean }) {
  const b = bandeiraDe(c.numero), modelo = b?.id === 'amex' ? '•••• •••••• •••••' : '•••• •••• •••• ••••';
  return (
    <div aria-hidden className="cartao-visual" data-virado={virado || undefined}>
      <div className="cartao-frente">
        <p className="flex items-start justify-between"><Marca className="text-[2rem]" /><strong>{b?.nome}</strong></p>
        <p className="numero cartao-numero">{c.numero + modelo.slice(c.numero.length)}</p>
        <p className="flex justify-between gap-4 leading-tight"><span className="truncate">{c.nome || 'Nome no cartão'}</span><span className="numero">{c.validade || 'mm/aa'}</span></p>
      </div>
      <div className="cartao-verso"><i /><p className="numero">{c.cvv || '•'.repeat(b?.cvv ?? 3)}</p></div>
    </div>
  );
}

type Props = { total: number; entrega: Entrega; tipo: Pagamento['tipo']; escolher: (t: Pagamento['tipo']) => void; ocupado: boolean; /** Fecha o pedido. Devolve o motivo quando a loja ou o banco recusa. */ fechar: (p: Pagamento) => Promise<Recusa | null> };
export function EtapaPagamento({ total, entrega, tipo, escolher, ocupado, fechar }: Props) {
  const compra = useCompra(), para = enderecoAtual(compra), form = useRef<HTMLFormElement>(null), aviso = useRef<HTMLDivElement>(null);
  // o cartão vive só aqui: não entra na memória do navegador nem sai desta tela
  const [c, setC] = useState(semCartao), [erros, setErros] = useState<Partial<Cartao>>({}), [virado, setVirado] = useState(false), [vezes, setVezes] = useState(1), [recusa, setRecusa] = useState<Recusa | null>(null);
  const [modo, setModo] = useState<'maquininha' | 'dinheiro'>('maquininha'), [troco, setTroco] = useState(''), [erroTroco, setErroTroco] = useState('');
  const opcoes = parcelas(total), parcela = opcoes.find((p) => p.n === vezes) ?? opcoes[0]!, cvv = bandeiraDe(c.numero)?.cvv ?? 3;
  const mudar = (k: keyof Cartao) => (v: string) => { setC((x) => ({ ...x, [k]: v })); setErros((e) => ({ ...e, [k]: undefined })); setRecusa(null); };
  const trocar = (t: Pagamento['tipo']) => { escolher(t); setRecusa(null); };
  const pagar = async (ev: FormEvent) => {
    ev.preventDefault();
    if (ocupado) return;
    let pagamento: Pagamento = { tipo: 'pix' };
    if (tipo === 'cartao') {
      const e = validarCartao(c, new Date()); setErros(e);
      if (Object.keys(e).length) return focarErro(form.current);
      pagamento = { tipo, token: tokenDeTeste(c.numero), parcelas: parcela.n };
    }
    if (tipo === 'entrega') {
      const nota = dinheiroDe(troco);
      if (modo === 'dinheiro' && troco && nota < total) { setErroTroco(`O pedido é de ${real(total)}. Escreva um valor maior.`); return focarErro(form.current); }
      pagamento = { tipo, modo, troco: modo === 'dinheiro' ? nota : 0 };
    }
    const nao = await fechar(pagamento);
    setRecusa(nao);
    if (nao) {
      requestAnimationFrame(() => aviso.current?.scrollIntoView({ block: 'center', behavior: semMovimento() ? 'instant' : 'smooth' }));
    }
  };
  const campo = (nome: keyof Cartao) => ({ nome, valor: c[nome], mudar: mudar(nome), erro: erros[nome], autoComplete: 'off', disabled: ocupado });
  const forma = (t: Pagamento['tipo'], nome: string, linha: string) => <label className="opcao"><input type="radio" name="forma" className="sr-only" checked={tipo === t} disabled={ocupado} onChange={() => trocar(t)} /><span><strong className="block font-titulo text-[1.375rem] leading-tight font-extrabold">{nome}</strong>{linha}</span></label>;

  return (
    <form id="etapa" ref={form} onSubmit={(e) => void pagar(e)} noValidate className="space-y-6">
      <fieldset><legend className="sr-only">Forma de pagamento</legend>
        <div className={`grid gap-2 ${entrega.local ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
          {forma('pix', 'Pix', 'Aprova na hora')}
          {forma('cartao', 'Cartão de crédito', opcoes.length > 1 ? `Até ${opcoes.length} vezes sem juros` : 'À vista')}
          {entrega.local && forma('entrega', 'Na entrega', 'Maquininha ou dinheiro')}
        </div>
      </fieldset>

      <div className="painel-pagar">
        {tipo === 'pix' && <>
          <h2 className="font-titulo text-[1.625rem] leading-none font-extrabold">O código aparece no próximo passo</h2>
          <ol className="mt-4 grid gap-x-8 gap-y-4 leading-snug sm:grid-cols-3">
            {[['Gere o Pix', `O código vale por ${PIX_MINUTOS} minutos, e as barras ficam separadas para você.`], ['Abra o app do banco', 'Leia o QR code ou copie o código e cole no Pix.'], ['Pronto', 'O pagamento cai na hora e a caixa vai para a bancada.']].map(([t, d]) => <li key={t}><strong className="block">{t}</strong>{d}</li>)}
          </ol>
        </>}

        {tipo === 'cartao' && <div className="com-cartao">
          <div className="space-y-3">
            <p className="aviso-teste"><span>Esta loja é de demonstração. <strong>Não digite o seu cartão:</strong> só os de teste funcionam.</span><button type="button" className="texto-link min-h-11" disabled={ocupado} onClick={() => { setC({ numero: TESTE.aprova, nome: compra.dados.nome.toUpperCase(), validade: `12/${(new Date().getFullYear() + 3) % 100}`, cvv: '123' }); setErros({}); setRecusa(null); }}>Usar um cartão de teste</button></p>
            <div className="campos">
              <Campo className="col-span-12" {...campo('numero')} rotulo="Número do cartão" mascara={mascaraCartao} inputMode="numeric" dica={`Para ver uma recusa, use ${TESTE.recusa}.`} />
              <Campo className="col-span-12" {...campo('nome')} mudar={(v) => mudar('nome')(v.toUpperCase())} rotulo="Nome no cartão" maxLength={26} autoCapitalize="characters" spellCheck={false} />
              <Campo className="col-span-6 sm:col-span-4" {...campo('validade')} rotulo="Validade" mascara={mascaraValidade} inputMode="numeric" />
              <Campo className="col-span-6 sm:col-span-3" {...campo('cvv')} rotulo="CVV" mascara={(v) => so(v).slice(0, cvv)} inputMode="numeric" onFocus={() => setVirado(true)} onBlur={() => setVirado(false)} />
              <Lista className="col-span-12 sm:col-span-5" nome="parcelas" rotulo="Parcelas" valor={String(parcela.n)} mudar={(v) => setVezes(Number(v))} disabled={ocupado || opcoes.length === 1}>{opcoes.map((p) => <option key={p.n} value={p.n}>{p.n > 1 ? `${p.n} vezes de ${real(p.valor)}` : `À vista, ${real(total)}`}</option>)}</Lista>
            </div>
          </div>
          <CartaoVisual c={c} virado={virado} />
        </div>}

        {tipo === 'entrega' && <div className="max-w-[34rem] space-y-4">
          <h2 className="font-titulo text-[1.625rem] leading-none font-extrabold">Você paga quando a caixa chegar</h2>
          <fieldset><legend className="sr-only">Como vai pagar na entrega</legend><div className="escolha [--fundo:var(--color-fundo)]">{([['maquininha', 'Maquininha'], ['dinheiro', 'Dinheiro']] as const).map(([id, nome]) => <label key={id} className="font-bold"><input type="radio" name="na-entrega" className="sr-only" checked={modo === id} disabled={ocupado} onChange={() => setModo(id)} />{nome}</label>)}</div></fieldset>
          {modo === 'maquininha' ? <p className="leading-snug">O entregador leva a maquininha. Ela aceita débito, crédito à vista e aproximação.</p>
            : <Campo nome="troco" rotulo="Troco para quanto?" opcional valor={troco} mudar={(v) => { setTroco(v); setErroTroco(''); }} mascara={mascaraDinheiro} erro={erroTroco} dica="Deixe em branco se tiver o valor certo." inputMode="numeric" autoComplete="off" disabled={ocupado} />}
        </div>}
      </div>

      <div ref={aviso} role="alert" className="empty:hidden">{recusa && <p className="recusa"><span><strong className="block">{recusa.texto}</strong>{recusa.motivo === 'cartao' ? 'Nada foi cobrado. Tente outro cartão ou troque a forma de pagar.' : recusa.motivo && 'Nada foi cobrado.'}</span>
        {recusa.motivo === 'cartao' ? <button type="button" className="texto-link min-h-11" onClick={() => trocar('pix')}>Pagar com Pix</button> : recusa.motivo === 'estoque' ? <a {...link('/carrinho')} className="texto-link py-2.5">Voltar ao carrinho</a> : (recusa.motivo === 'entrega' || recusa.motivo === 'dados') && <a {...link('/entrega')} className="texto-link py-2.5">Voltar à entrega</a>}</p>}</div>

      {para && <section aria-labelledby="t-confere" className="confere">
        <h2 id="t-confere" className="sr-only">Confira a entrega</h2>
        <div><h3>Vai para</h3><p>{compra.dados.nome}<br />{linhasDoEndereco(para).slice(0, 2).map((l) => <span key={l} className="block">{l}</span>)}</p></div>
        <div><h3>Chega</h3><p>{entrega.opcao.nome}<br />{entrega.chega}</p></div>
        <a {...link('/entrega')} className="texto-link -my-2 w-fit py-2">Mudar a entrega</a>
      </section>}
    </form>
  );
}
