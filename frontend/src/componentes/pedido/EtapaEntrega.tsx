import { type FormEvent, useEffect, useRef, useState } from 'react';
import { buscarCep } from '../../lib/cep.ts';
import { type Consulta, useCompra } from '../../lib/compra.ts';
import { type Dados, EXEMPLO, type Endereco, type Erros, UFS, linhasDoEndereco, mascaraCep, mascaraCpf, mascaraTelefone, semEndereco, so, validarDados, validarEndereco } from '../../lib/formulario.ts';
import { CORTE, type Entrega } from '../../lib/pedido.ts';
import { ir } from '../../lib/rota.ts';
import { real } from '../../lib/sabores.ts';
import { Campo, Lista, focarErro } from './Campo.tsx';
import { SemLoja } from './PaginaCompra.tsx';

const h = 'font-titulo text-[1.625rem] leading-none font-extrabold';
type Busca = '' | 'buscando' | 'falhou' | 'sem-rua';

function FormEndereco({ e, erros, mudar, errar }: { e: Endereco; erros: Erros<Endereco>; mudar: (p: Partial<Endereco>) => void; errar: (x: Erros<Endereco>) => void }) {
  const [busca, setBusca] = useState<Busca>(''), pedido = useRef<AbortController>(null), doCep = useRef({ rua: e.rua, bairro: e.bairro, cidade: e.cidade, uf: e.uf });
  const cep = async (v: string) => {
    // mudou o CEP: a rua que veio do anterior sai, senão a caixa iria para o lugar errado. O que a pessoa escreveu à mão fica
    const velho = Object.fromEntries(Object.entries(doCep.current).filter(([k, x]) => x && e[k as 'rua'] === x).map(([k]) => [k, '']));
    mudar(so(v) === so(e.cep) ? { cep: v } : { cep: v, ...velho }); pedido.current?.abort(); setBusca('');
    if (so(v).length !== 8) return;
    const c = (pedido.current = new AbortController()); setBusca('buscando');
    try {
      const a = await buscarCep(v, c.signal);
      if (c.signal.aborted) return;
      if (!a) { setBusca(''); errar({ cep: 'Este CEP não existe. Confira os números.' }); return; }
      // cidade pequena tem um CEP só: a rua vem em branco e a pessoa escreve
      doCep.current = a;
      mudar(a.rua ? a : { cidade: a.cidade, uf: a.uf }); setBusca(a.rua ? '' : 'sem-rua');
      if (document.activeElement?.id === 'c-cep') document.getElementById(a.rua ? 'c-numero' : 'c-rua')?.focus();
    } catch { if (!c.signal.aborted) setBusca('falhou'); }
  };
  // quem já consultou o CEP no carrinho encontra a rua preenchida
  useEffect(() => {
    const { cep: consultado, enderecos } = useCompra.getState(), v = e.cep || (enderecos.length ? '' : consultado);
    if (so(v).length === 8 && !e.rua) void cep(v);
    return () => pedido.current?.abort();
    // só na chegada
  }, []);
  const campo = (nome: 'rua' | 'complemento' | 'bairro' | 'cidade' | 'referencia') => ({ nome, valor: e[nome], mudar: (v: string) => mudar({ [nome]: v }), erro: erros[nome] });
  return (
    <div className="campos">
      <Campo className="col-span-7 sm:col-span-5" nome="cep" rotulo="CEP" valor={e.cep} mudar={(v) => void cep(v)} mascara={mascaraCep} erro={erros.cep} inputMode="numeric" autoComplete="postal-code"
        dica={busca === 'buscando' ? 'Buscando a rua.' : busca === 'falhou' ? 'A busca não respondeu. Escreva o endereço à mão.' : busca === 'sem-rua' ? 'Este CEP vale para a cidade toda. Escreva a rua.' : undefined} />
      <p className="col-span-5 grid items-center sm:col-span-7"><a className="texto-link w-fit leading-tight" href="https://buscacepinter.correios.com.br/" target="_blank" rel="noreferrer">Não sei o CEP</a></p>
      <Campo className="col-span-12 sm:col-span-8" {...campo('rua')} rotulo="Rua ou avenida" autoComplete="address-line1" maxLength={90} />
      <Campo className="col-span-12 sm:col-span-4" nome="numero" rotulo="Número" valor={e.semNumero ? 'Sem número' : e.numero} mudar={(v) => mudar({ numero: v })} erro={erros.numero} disabled={e.semNumero} maxLength={8} autoComplete="off"
        fim={<button type="button" className="campo-botao" aria-pressed={e.semNumero} aria-label="Meu endereço não tem número" onClick={() => mudar({ semNumero: !e.semNumero, numero: '' })}>s/n</button>} />
      <Campo className="col-span-12 sm:col-span-5" {...campo('complemento')} rotulo="Complemento" opcional autoComplete="address-line2" maxLength={40} />
      <Campo className="col-span-12 sm:col-span-7" {...campo('referencia')} rotulo="Referência" opcional autoComplete="off" maxLength={60} />
      <Campo className="col-span-12 sm:col-span-5" {...campo('bairro')} rotulo="Bairro" autoComplete="address-level3" maxLength={60} />
      <Campo className="col-span-8 sm:col-span-4" {...campo('cidade')} rotulo="Cidade" autoComplete="address-level2" maxLength={60} />
      <Lista className="col-span-4 sm:col-span-3" nome="uf" rotulo="Estado" valor={e.uf} mudar={(uf) => mudar({ uf })} erro={erros.uf} autoComplete="address-level1"><option value="" disabled hidden />{UFS.map((u) => <option key={u}>{u}</option>)}</Lista>
      <fieldset className="col-span-12"><legend className="sr-only">Nome deste endereço</legend><div className="escolha">{['Casa', 'Trabalho', 'Outro'].map((a) => <label key={a} className="font-bold"><input type="radio" name="apelido" className="sr-only" checked={e.apelido === a} onChange={() => mudar({ apelido: a })} />{a}</label>)}</div></fieldset>
    </div>
  );
}

function Quando({ entrega: x, consulta }: { entrega: Entrega | null; consulta: Consulta }) {
  const mudar = useCompra((s) => s.mudar);
  if (consulta.fora) return <SemLoja tentar={consulta.refazer} />;
  if (!x) return <p className="rounded-(--rm) bg-painel p-5 leading-snug">Escreva o CEP para ver os dias, os horários e o preço.</p>;
  const outro = x.local ? x.dias.find((d) => d.vanAberta && d !== x.dia) : undefined;
  return (
    <>
      <p className="mb-3 leading-snug">{x.local ? `Pedido feito até as ${CORTE}h sai na van da manhã seguinte.` : `Entrega para ${x.regiao}. As barras viajam bem: duram três meses fechadas.`}</p>
      {x.local && <fieldset><legend className="sr-only">Dia da entrega</legend><div className="grid grid-cols-3 gap-2">
        {x.dias.map((d) => <label key={d.iso} className="opcao opcao-dia"><input type="radio" name="dia" className="sr-only" checked={d === x.dia} onChange={() => mudar({ dia: d.iso })} /><span className="font-titulo text-[1.5rem] leading-none font-extrabold">{d.titulo}</span><span className="numero">{d.data}</span></label>)}
      </div></fieldset>}
      <fieldset className="mt-2"><legend className="sr-only">Tipo de entrega</legend><div className="grid gap-2">
        {x.opcoes.map((o) => <label key={o.id} className="opcao"><input type="radio" name="metodo" className="sr-only" disabled={!o.pode} checked={o === x.opcao} onChange={() => mudar({ metodo: o.id })} /><span className="flex-1"><strong className="block">{o.nome}</strong>{o.quando}</span><span className="numero font-bold">{o.pode ? real(o.preco) : `Fechou às ${CORTE}h`}</span></label>)}
      </div></fieldset>
      {x.dia && !x.dia.vanAberta && <p className="mt-3 leading-snug" role="status">A van de amanhã já fechou. Fique com o entregador da noite{outro && <> ou <button type="button" className="texto-link" onClick={() => mudar({ dia: outro.iso, metodo: 'van' })}>vá na van de {outro.titulo.toLowerCase()}</button></>}.</p>}
    </>
  );
}

export function EtapaEntrega({ entrega, consulta }: { entrega: Entrega | null; consulta: Consulta }) {
  const c = useCompra(), { dados, rascunho, enderecos, mudar } = c, form = useRef<HTMLFormElement>(null);
  const [eDados, setEDados] = useState<Erros<Dados>>({}), [eEnd, setEEnd] = useState<Erros<Endereco>>({});
  const mudarDado = (k: keyof Dados) => (v: string) => { mudar({ dados: { ...useCompra.getState().dados, [k]: v } }); if (eDados[k]) setEDados({ ...eDados, [k]: undefined }); };
  const mudarEnd = (p: Partial<Endereco>) => { const r = useCompra.getState().rascunho; if (r) mudar({ rascunho: { ...r, ...p }, ...(p.cep !== undefined && { cep: p.cep }) }); setEEnd((e) => ({ ...e, ...Object.fromEntries(Object.keys(p).map((k) => [k === 'semNumero' ? 'numero' : k, undefined])) })); };
  const campo = (nome: keyof Dados) => ({ nome, valor: dados[nome], mudar: mudarDado(nome), erro: eDados[nome] });
  const novo = () => { setEEnd({}); mudar({ rascunho: { ...semEndereco, apelido: 'Trabalho' } }); };
  const seguir = (ev: FormEvent) => {
    ev.preventDefault();
    const d = validarDados(dados), e = rascunho ? validarEndereco(rascunho) : {};
    // o aviso de que o CEP não existe vem da busca e vale até a pessoa mudar o CEP
    if (rascunho && eEnd.cep && !e.cep) e.cep = eEnd.cep;
    setEDados(d); setEEnd(e);
    if (Object.keys(d).length || Object.keys(e).length) return focarErro(form.current);
    c.fecharRascunho(); ir('/pagamento');
  };
  return (
    <form id="etapa" ref={form} onSubmit={seguir} noValidate className="grid gap-x-[3vw] gap-y-9 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <div className="space-y-7">
        <section aria-labelledby="t-dados">
          <h2 id="t-dados" className={`${h} mb-3`}>Quem recebe</h2>
          <p className="aviso-teste mb-3"><span>Esta loja é de demonstração. <strong>Não use os seus dados de verdade.</strong></span><button type="button" className="texto-link min-h-11" onClick={() => { mudar({ dados: EXEMPLO.dados, rascunho: { ...EXEMPLO.endereco, id: rascunho?.id ?? '' }, cep: EXEMPLO.endereco.cep }); setEDados({}); setEEnd({}); }}>Preencher com um exemplo</button></p>
          <div className="campos">
            <Campo className="col-span-12 sm:col-span-7" {...campo('nome')} rotulo="Nome e sobrenome" autoComplete="name" maxLength={80} />
            <Campo className="col-span-12 sm:col-span-5" {...campo('cpf')} rotulo="CPF, para a nota" mascara={mascaraCpf} inputMode="numeric" autoComplete="off" />
            <Campo className="col-span-12 sm:col-span-7" {...campo('email')} rotulo="E-mail" type="email" inputMode="email" autoComplete="email" maxLength={90} />
            <Campo className="col-span-12 sm:col-span-5" {...campo('telefone')} rotulo="Celular com DDD" mascara={mascaraTelefone} type="tel" inputMode="tel" autoComplete="tel-national" />
          </div>
        </section>
        <section aria-labelledby="t-onde">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6"><h2 id="t-onde" className={h}>Para onde vai</h2>{enderecos.length > 0 && <button type="button" className="texto-link -my-2 py-2" onClick={rascunho ? () => { mudar({ rascunho: null }); setEEnd({}); } : novo}>{rascunho ? 'Usar um endereço guardado' : 'Outro endereço'}</button>}</div>
          {rascunho ? <FormEndereco e={rascunho} erros={eEnd} mudar={mudarEnd} errar={setEEnd} /> : (
            <ul className="grid gap-2 sm:grid-cols-2">
              {enderecos.map((e) => (
                <li key={e.id} className="relative">
                  <label className="opcao h-full items-start! pb-14!"><input type="radio" name="endereco" className="sr-only" checked={c.endereco === e.id} onChange={() => mudar({ endereco: e.id, cep: e.cep })} /><span className="leading-snug"><strong className="block font-titulo text-[1.375rem] leading-tight font-extrabold">{e.apelido}</strong>{linhasDoEndereco(e).map((l) => <span key={l} className="block">{l}</span>)}</span></label>
                  <p className={`absolute bottom-2 left-5 flex gap-5 ${c.endereco === e.id ? 'text-fundo' : ''}`}><button type="button" className="texto-link min-h-11" onClick={() => mudar({ endereco: e.id, rascunho: e })} aria-label={`Mudar o endereço ${e.apelido}`}>Mudar</button><button type="button" className="texto-link min-h-11" onClick={() => c.tirarEndereco(e.id)} aria-label={`Apagar o endereço ${e.apelido}`}>Apagar</button></p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <div className="space-y-7">
        <section aria-labelledby="t-quando"><h2 id="t-quando" className={`${h} mb-3`}>Quando chega</h2><Quando entrega={entrega} consulta={consulta} /></section>
        <section aria-labelledby="t-recado">
          <h2 id="t-recado" className={`${h} mb-3`}>Recado para quem entrega</h2>
          <Campo nome="recado" rotulo="Portaria, campainha, melhor entrada" opcional valor={c.recado} mudar={(recado) => mudar({ recado })} maxLength={120} autoComplete="off" />
          <label className="marcar mt-3"><input type="checkbox" checked={c.guardar} onChange={(e) => mudar({ guardar: e.target.checked })} /><span><strong className="block">Guardar os meus dados neste aparelho</strong>O CPF e o cartão nunca ficam guardados.</span></label>
        </section>
      </div>
    </form>
  );
}
