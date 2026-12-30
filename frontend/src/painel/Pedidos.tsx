import { link } from '../lib/rota.ts';
import { quandoFoi } from '../lib/quando.ts';
import { nomeDe, saborPor } from '../lib/sabores.ts';
import type { Situacao } from '../lib/servidor.ts';
import { Campo } from '../componentes/pedido/Campo.tsx';
import { type Filtro, type Linha, NOMES, dinheiro, hora, usePainel, useListaEmDia } from './dados.ts';

const FILTROS: [Filtro, string][] = [['abertos', 'Em aberto'], ['aguardando_pagamento', NOMES.aguardando_pagamento], ['confirmado', NOMES.confirmado], ['em_separacao', NOMES.em_separacao], ['a_caminho', NOMES.a_caminho], ['entregue', 'Entregues'], ['cancelado', 'Cancelados'], ['todos', 'Todos']];
const nome = (id: string) => { const s = saborPor(id); return s ? nomeDe(s) : id; };
export const Selo = ({ s }: { s: Situacao }) => <span className="placa" data-situacao={s}>{NOMES[s]}</span>;
const pago = (l: Linha) => (l.pagamento_situacao === 'na_entrega' ? 'Cobrar na entrega' : l.pagamento_situacao === 'pago' ? 'Pago' : l.pagamento_situacao === 'devolvido' ? 'Devolvido' : '');

function Vazia({ filtro, busca }: { filtro: Filtro; busca: string }) {
  return <p className="rounded-(--rm) bg-painel p-6 text-lead leading-snug">{busca ? `Nada com “${busca}”. Procure pelo número, pelo nome ou pelo e-mail.` : filtro === 'abertos' ? 'Nenhum pedido em aberto. Quando chegar um, ele aparece aqui sozinho.' : 'Nenhum pedido nesta situação.'}</p>;
}

export function Pedidos() {
  useListaEmDia();
  const { resumo: r, lista, filtro, busca, pagina } = usePainel(), n = (f: Filtro) => (f === 'abertos' ? Object.values(r?.situacoes ?? {}).reduce((a, b) => a + b, 0) : r?.situacoes[f as Situacao]);
  const paginas = lista ? Math.max(1, Math.ceil(lista.quantos / lista.por_pagina)) : 1, ir = (p: number) => { usePainel.setState({ pagina: p }); scrollTo({ top: 0 }); };
  return (
    <div className="mesa-corpo">
      <section aria-labelledby="t-pedidos" className="grid min-w-0 content-start gap-4">
        <div className="mesa-cabeca"><h1 id="t-pedidos" className="titulo text-[clamp(2.5rem,3.4vw,3.5rem)]">Pedidos</h1>
          <Campo nome="busca" rotulo="Procurar" valor={busca} mudar={(v) => usePainel.setState({ busca: v, pagina: 1 })} type="search" placeholder="Número, nome ou e-mail" autoComplete="off" maxLength={90} className="mesa-busca" /></div>
        <ul className="filtros" aria-label="Situação" data-parado={!!busca || undefined}>{FILTROS.map(([id, t]) => { const q = n(id); return <li key={id}><button type="button" aria-pressed={!busca && filtro === id} onClick={() => usePainel.setState({ filtro: id, busca: '', pagina: 1 })}>{t}{q !== undefined && <span className="numero">{q}</span>}</button></li>; })}</ul>
        {!lista ? <p role="status">Buscando os pedidos.</p> : !lista.pedidos.length ? <Vazia filtro={filtro} busca={busca.trim()} /> : (
          <ul className="linhas">{lista.pedidos.map((l) => (
            <li key={l.id}><a {...link(`/painel/pedidos/${l.id}`)} className="linha">
              <span className="linha-quem"><strong className="numero font-titulo text-[1.5rem] leading-none font-extrabold">{l.id}</strong><span className="truncate">{l.nome}</span></span>
              <Selo s={l.situacao} />
              <span className="linha-entrega"><strong>{l.entrega_chega}</strong><span>{l.entrega_nome}, {l.cidade} {l.uf}</span></span>
              <span className="linha-total numero"><strong>{dinheiro(l.total_centavos)}</strong><span>{l.barras} barras{pago(l) && `, ${pago(l).toLowerCase()}`}</span></span>
              <span className="linha-hora numero">{quandoFoi(hora(l.criado_em))}</span>
            </a></li>))}</ul>
        )}
        {paginas > 1 && <nav aria-label="Páginas" className="flex items-center justify-center gap-4"><button type="button" className="botao botao-claro" disabled={pagina <= 1} onClick={() => ir(pagina - 1)}>Anteriores</button><span className="numero">{pagina} de {paginas}</span><button type="button" className="botao botao-claro" disabled={pagina >= paginas} onClick={() => ir(pagina + 1)}>Próximos</button></nav>}
      </section>
      <aside className="mesa-lado" aria-label="Hoje na loja">
        <section className="quadro bg-tinta! text-fundo"><h2>Vendas de hoje</h2><p className="numero font-titulo text-[3rem] leading-none font-extrabold">{r ? dinheiro(r.hoje.total_centavos) : ''}</p><p className="numero">{r && (r.hoje.pedidos === 1 ? '1 pedido pago ou a pagar na entrega' : `${r.hoje.pedidos} pedidos pagos ou a pagar na entrega`)}</p></section>
        <section className="quadro"><h2>Barras para separar</h2>{r?.separar.length ? <ul className="quadro-lista numero">{r.separar.map((x) => <li key={x.sabor_id}><span>{nome(x.sabor_id)}</span><strong>{x.barras}</strong></li>)}</ul> : <p>Nada na fila.</p>}</section>
        <section className="quadro"><h2>Acabando</h2>{r?.acabando.length ? <><ul className="quadro-lista numero">{r.acabando.map((x) => <li key={x.sabor_id}><span>{nome(x.sabor_id)}</span><strong>{x.estoque || 'Acabou'}</strong></li>)}</ul><a {...link('/painel/sabores')} className="texto-link justify-self-start py-2">Repor estoque</a></> : <p>Todos os sabores têm mais de 48 barras.</p>}</section>
      </aside>
    </div>
  );
}
