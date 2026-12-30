import { type FormEvent, useEffect, useRef, useState } from 'react';
import { so } from '../lib/formulario.ts';
import { diaCurto } from '../lib/quando.ts';
import { Campo, focarErro } from '../componentes/pedido/Campo.tsx';
import { Liga } from './Liga.tsx';
import { mascaraPreco } from './Sabores.tsx';
import { type CupomDaLoja, chamar, dinheiro, hora, tentar } from './dados.ts';

const VAZIO = { codigo: '', tipo: 'porcento' as 'porcento' | 'frete', porcento: '', minimo: '', limite: '', ate: '' };
const regras = (c: CupomDaLoja) => [c.minimo_centavos ? `a partir de ${dinheiro(c.minimo_centavos)}` : '', c.limite ? `até ${c.limite} usos` : '', c.vale_ate ? `até ${diaCurto(hora(c.vale_ate))}` : ''].filter(Boolean).join(', ') || 'Sem limite';

export function Cupons() {
  const [lista, setLista] = useState<CupomDaLoja[] | null>(null), [n, setN] = useState(VAZIO), [erros, setErros] = useState<Partial<typeof VAZIO>>({}), [indo, setIndo] = useState(false), form = useRef<HTMLFormElement>(null);
  const buscar = async () => { const l = await tentar(chamar<CupomDaLoja[]>('/cupons')); if (l) setLista(l); };
  useEffect(() => { void buscar(); }, []);
  const por = (k: keyof typeof VAZIO) => (v: string) => { setN((x) => ({ ...x, [k]: v })); setErros((e) => ({ ...e, [k]: undefined })); };
  const criar = async (e: FormEvent) => {
    e.preventDefault();
    const p = +n.porcento, er: Partial<Record<keyof typeof VAZIO, string>> = {};
    if (!/^[A-Z0-9]{3,20}$/.test(n.codigo)) er.codigo = 'De 3 a 20 letras e números, sem espaço.';
    if (n.tipo === 'porcento' && !(p >= 1 && p <= 90)) er.porcento = 'De 1 a 90.';
    // vale até o fim do dia escolhido, em São Paulo
    const ate = n.ate ? new Date(`${n.ate}T23:59:59-03:00`) : null;
    if (ate && ate.getTime() < Date.now()) er.ate = 'Esse dia já passou.';
    setErros(er as Partial<typeof VAZIO>);
    if (Object.keys(er).length) return focarErro(form.current);
    setIndo(true);
    const novo = await tentar(chamar<CupomDaLoja>('/cupons', { corpo: { codigo: n.codigo, texto: n.tipo === 'frete' ? 'Entrega grátis' : `${p}% nas barras`, porcento: n.tipo === 'porcento' ? p : 0, frete_gratis: n.tipo === 'frete', minimo_centavos: +so(n.minimo), limite: +n.limite || null, vale_ate: ate?.toISOString() ?? null } }), `Cupom ${n.codigo} criado.`);
    setIndo(false);
    if (novo) { setN(VAZIO); void buscar(); }
  };
  const ligar = async (c: CupomDaLoja, ativo: boolean) => { if (await tentar(chamar(`/cupons/${c.codigo}`, { metodo: 'PATCH', corpo: { ativo } }), ativo ? `${c.codigo} voltou a valer.` : `${c.codigo} parou de valer.`)) void buscar(); };
  return (
    <div className="mesa-corpo">
      <section aria-labelledby="t-cupons" className="grid min-w-0 content-start gap-4">
        <div className="mesa-cabeca"><h1 id="t-cupons" className="titulo text-[clamp(2.5rem,3.4vw,3.5rem)]">Cupons</h1></div>
        {!lista ? <p role="status">Buscando os cupons.</p> : !lista.length ? <p className="quadro text-lead">Nenhum cupom ainda.</p> : <ul className="grid gap-2">{lista.map((c) => (
          <li key={c.codigo} className="quadro um-cupom" data-desligado={!c.ativo || undefined}>
            <div className="min-w-0"><h2 className="truncate">{c.codigo}</h2><p className="leading-snug">{c.texto}</p></div>
            <p className="leading-snug">{regras(c)}</p>
            <p className="numero leading-snug"><strong>{c.usos}</strong> {c.usos === 1 ? 'uso' : 'usos'}</p>
            <Liga ligado={c.ativo} nome={`Cupom ${c.codigo}`} trocar={(v) => void ligar(c, v)}>{c.ativo ? 'Valendo' : 'Parado'}</Liga>
          </li>))}</ul>}
      </section>
      <aside className="mesa-lado"><form ref={form} onSubmit={(e) => void criar(e)} noValidate className="resumo static!">
        <h2 className="font-titulo text-[1.75rem] leading-none font-extrabold">Cupom novo</h2>
        <Campo nome="novo-codigo" rotulo="Código" valor={n.codigo} mudar={(v) => por('codigo')(v.toUpperCase())} erro={erros.codigo} maxLength={20} autoComplete="off" spellCheck={false} />
        <fieldset><legend className="sr-only">O que ele dá</legend><div className="escolha font-bold" style={{ '--fundo': 'var(--color-fundo)' } as React.CSSProperties}>{([['porcento', 'Desconto'], ['frete', 'Entrega grátis']] as const).map(([id, t]) => <label key={id}><input type="radio" name="tipo" className="sr-only" checked={n.tipo === id} onChange={() => por('tipo')(id)} />{t}</label>)}</div></fieldset>
        {n.tipo === 'porcento' && <Campo nome="porcento" rotulo="Desconto nas barras, em %" valor={n.porcento} mudar={(v) => por('porcento')(so(v).slice(0, 2))} erro={erros.porcento} inputMode="numeric" autoComplete="off" />}
        <Campo nome="minimo" rotulo="Mínimo em barras, em R$" opcional valor={n.minimo} mudar={por('minimo')} mascara={mascaraPreco} inputMode="numeric" autoComplete="off" />
        <Campo nome="limite" rotulo="Quantas vezes vale" opcional valor={n.limite} mudar={(v) => por('limite')(so(v).slice(0, 6))} inputMode="numeric" autoComplete="off" />
        <Campo nome="ate" rotulo="Último dia" opcional valor={n.ate} mudar={por('ate')} erro={erros.ate} type="date" />
        <button type="submit" className="botao" disabled={indo}>Criar cupom</button>
      </form></aside>
    </div>
  );
}
