import { cheios, subtotal } from '../../lib/caixa-regras.ts';
import { type Consulta, useCarrinho } from '../../lib/compra.ts';
import { useAviso, useCaixa } from '../../lib/loja.ts';
import { type Entrega, type Item, MAX_CAIXAS, conteudo } from '../../lib/pedido.ts';
import { ir, link } from '../../lib/rota.ts';
import { nomeDe, precoDe, real, saborPor } from '../../lib/sabores.ts';
import { Fora } from '../Tampa.tsx';
import { ConsultaCep } from './ConsultaCep.tsx';
import { EmPe } from './Resumo.tsx';

/** O que falta na prateleira, dito na caixa que tem aquele sabor. */
const frase = (id: string, tem: number) => { const n = nomeDe(saborPor(id)!); return tem ? `Só temos ${tem} de ${n}.` : `${n} acabou.`; };

function Caixa({ item: i, falta }: { item: Item; falta: Map<string, number> }) {
  const { quantidade, tirar } = useCarrinho(), avisar = useAviso((s) => s.avisar), preco = subtotal(i.espacos, precoDe), semBarra = [...falta].filter(([id]) => i.espacos.includes(id));
  const tirarCaixa = () => { const itens = useCarrinho.getState().itens; tirar(i.id); avisar('Caixa fora do carrinho.', { nome: 'Desfazer', fazer: () => useCarrinho.setState({ itens }) }); document.getElementById('carrinho')?.focus({ preventScroll: true }); };
  // a caixa volta para a bancada; se havia outra começada lá, dá para desfazer
  const editar = () => {
    const itens = useCarrinho.getState().itens, espacos = useCaixa.getState().espacos;
    useCaixa.setState({ espacos: i.espacos }); if (i.q > 1) quantidade(i.id, i.q - 1); else tirar(i.id);
    ir('/minha-caixa');
    if (cheios(espacos)) avisar('Esta caixa entrou no lugar da que você estava montando.', { nome: 'Desfazer', fazer: () => { useCaixa.setState({ espacos }); useCarrinho.setState({ itens }); } });
  };
  return (
    <li className="item">
      <div className="item-caixa" aria-hidden><Fora espacos={i.espacos} /></div>
      <div className="item-texto">
        <h2 className="font-titulo text-[1.75rem] leading-none font-extrabold">Caixa de {i.espacos.length}</h2>
        <EmPe espacos={i.espacos} />
        <p className="leading-snug">{conteudo(i.espacos).map(({ id, n }) => `${n} ${nomeDe(saborPor(id)!)}`.replaceAll(' ', '\u00a0')).join(', ')}</p>
        {semBarra.length > 0 && <p className="falta" role="status">{semBarra.map(([id, tem]) => frase(id, tem)).join(' ')} Troque as barras para continuar.</p>}
        <p className="flex gap-x-6"><button type="button" className="texto-link min-h-11" onClick={editar}>Trocar as barras</button><button type="button" className="texto-link min-h-11" onClick={tirarCaixa}>Tirar</button></p>
      </div>
      <div className="item-preco">
        <div role="group" aria-label={`Quantas caixas de ${i.espacos.length}`} className="conta-q">
          <button type="button" disabled={i.q === 1} onClick={() => quantidade(i.id, i.q - 1)} aria-label="Menos uma caixa">−</button><output className="numero">{i.q}</output><button type="button" disabled={i.q === MAX_CAIXAS} onClick={() => quantidade(i.id, i.q + 1)} aria-label="Mais uma caixa">+</button>
        </div>
        <p className="numero text-right"><strong className="block font-titulo text-[2rem] leading-none font-extrabold">{real(preco * i.q)}</strong>{i.q > 1 && `${real(preco)} cada`}</p>
      </div>
    </li>
  );
}

/** A caixa que ficou na bancada: pronta, entra com um toque; pela metade, volta para completar. */
export function NaBancada() {
  const { espacos, esvaziar } = useCaixa(), por = useCarrinho((s) => s.por), n = cheios(espacos), pronta = n === espacos.length;
  if (!n) return null;
  return (
    <div className="na-bancada">
      <p className="leading-snug"><strong className="block font-titulo text-[1.5rem] leading-tight font-extrabold">{pronta ? 'Tem uma caixa pronta na bancada' : 'Tem uma caixa começada na bancada'}</strong><span className="numero">{pronta ? `${n} barras, ${real(subtotal(espacos, precoDe))}` : `${n} de ${espacos.length} barras`}</span></p>
      {pronta ? <button type="button" className="botao" onClick={() => { por(espacos); esvaziar(); }}>Pôr no carrinho</button> : <a {...link('/minha-caixa')} className="botao">Completar a caixa</a>}
    </div>
  );
}

export function EtapaCarrinho({ cep, entrega, consulta, falta }: { cep: string; entrega: Entrega | null; consulta: Consulta; falta: Map<string, number> }) {
  const itens = useCarrinho((s) => s.itens), vazia = useCaixa((s) => !cheios(s.espacos));
  return (
    <div className="space-y-3">
      <ul className="space-y-3">{itens.map((i) => <Caixa key={i.id} item={i} falta={falta} />)}</ul>
      <NaBancada />
      <div className="grid gap-3 xl:grid-cols-[1fr_auto]">
        <ConsultaCep cep={cep} entrega={entrega} consulta={consulta} />
        {vazia && <a {...link('/minha-caixa')} className="outra-caixa"><span aria-hidden>+</span>Montar outra caixa</a>}
      </div>
    </div>
  );
}
