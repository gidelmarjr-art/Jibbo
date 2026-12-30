import { type FormEvent, useEffect, useState } from 'react';
import { atualizarSabores } from '../lib/catalogo.ts';
import { so } from '../lib/formulario.ts';
import { saborPor } from '../lib/sabores.ts';
import { Campo } from '../componentes/pedido/Campo.tsx';
import { type SaborDaLoja, chamar, dinheiro, tentar } from './dados.ts';
import { Liga } from './Liga.tsx';

const emTexto = (centavos: number) => (centavos / 100).toFixed(2).replace('.', ',');
/** Os números entram pela direita, como em caixa de banco: 1290 vira 12,90. */
export const mascaraPreco = (v: string) => { const n = +so(v).slice(0, 6); return n ? emTexto(n) : ''; };

function Um({ s, trocar }: { s: SaborDaLoja; trocar: (p: Promise<SaborDaLoja[]>, feito: string) => Promise<boolean> }) {
  const [preco, setPreco] = useState(emTexto(s.preco_centavos)), [n, setN] = useState(''), foto = saborPor(s.id)?.foto, novo = +so(preco), mudou = novo !== s.preco_centavos;
  useEffect(() => setPreco(emTexto(s.preco_centavos)), [s.preco_centavos]);
  const salvar = (e: FormEvent) => { e.preventDefault(); if (mudou && novo >= 100) void trocar(chamar(`/sabores/${s.id}`, { metodo: 'PATCH', corpo: { preco_centavos: novo } }), `${s.nome}: agora custa ${dinheiro(novo)}.`); };
  const lancar = async (sinal: 1 | -1) => { const q = +so(n); if (q && (await trocar(chamar(`/sabores/${s.id}/estoque`, { corpo: { quantidade: sinal * q } }), `${s.nome}: ${sinal > 0 ? 'entraram' : 'saíram'} ${q}.`))) setN(''); };
  return (
    <li className="quadro um-sabor" data-desligado={!s.ativo || undefined}>
      {foto && <img src={`/img/${foto}-embalagem.webp`} width={272} height={1000} alt="" />}
      <div className="min-w-0"><h2>{s.nome}</h2><p className="numero leading-snug">{s.vendidas === 1 ? '1 vendida' : `${s.vendidas} vendidas`} em 30 dias</p></div>
      <p className="um-sabor-n numero" data-baixo={s.estoque <= 48 || undefined}><strong className="font-titulo text-[2.25rem] leading-none font-extrabold">{s.estoque}</strong>{s.estoque ? 'na prateleira' : 'acabou'}</p>
      <form className="um-sabor-lancar" onSubmit={(e) => { e.preventDefault(); void lancar(1); }}>
        <Campo nome={`q-${s.id}`} rotulo="Quantas" valor={n} mudar={(v) => setN(so(v).slice(0, 4))} inputMode="numeric" autoComplete="off" aria-label={`Quantas barras de ${s.nome}`} fim={<><button type="submit" className="campo-botao" disabled={!+n}>Entrou</button><button type="button" className="campo-botao" disabled={!+n} onClick={() => void lancar(-1)}>Saiu</button></>} />
      </form>
      <form className="um-sabor-preco" onSubmit={salvar}><Campo nome={`p-${s.id}`} rotulo="Preço, em R$" valor={preco} mudar={setPreco} mascara={mascaraPreco} inputMode="numeric" autoComplete="off" aria-label={`Preço de ${s.nome}`} fim={mudou && <button type="submit" className="campo-botao" disabled={novo < 100}>Salvar</button>} /></form>
      <Liga ligado={s.ativo} nome={`Vender ${s.nome}`} trocar={(ativo) => void trocar(chamar(`/sabores/${s.id}`, { metodo: 'PATCH', corpo: { ativo } }), ativo ? `${s.nome} voltou para a loja.` : `${s.nome} saiu da loja.`)}>{s.ativo ? 'Na loja' : 'Fora da loja'}</Liga>
    </li>
  );
}

export function Sabores() {
  const [lista, setLista] = useState<SaborDaLoja[] | null>(null);
  useEffect(() => { void tentar(chamar<SaborDaLoja[]>('/sabores')).then((l) => l && setLista(l)); }, []);
  const trocar = async (p: Promise<SaborDaLoja[]>, feito: string) => { const l = await tentar(p, feito); if (l) { setLista(l); void atualizarSabores(true); } return !!l; };
  return (
    <section aria-labelledby="t-sabores" className="grid gap-4">
      <div className="mesa-cabeca"><h1 id="t-sabores" className="titulo text-[clamp(2.5rem,3.4vw,3.5rem)]">Sabores</h1><p className="max-w-[62ch] leading-snug">Preço e estoque valem na loja na hora. Quem já está com a barra no carrinho vê o preço novo antes de pagar.</p></div>
      {lista ? <ul className="grid gap-2">{lista.map((s) => <Um key={s.id} s={s} trocar={trocar} />)}</ul> : <p role="status">Buscando os sabores.</p>}
    </section>
  );
}
