import { useEffect, useRef, useState } from 'react';
import { cheios, subtotal } from '../lib/caixa-regras.ts';
import { CORTE, ENDERECOS, METODOS, type Metodo, diasDeEntrega, metodoAberto } from '../lib/entrega.ts';
import { useAviso, useCaixa } from '../lib/loja.ts';
import { link } from '../lib/rota.ts';
import { real } from '../lib/sabores.ts';
import { precoDe } from './BoxBuilder.tsx';
import { Entra, Titulo } from './Entra.tsx';

/** O relógio anda sozinho: às 14h a van do dia seguinte fecha com a página aberta. */
function useAgora() {
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => { const id = setInterval(() => setAgora(new Date()), 15_000); return () => clearInterval(id); }, []);
  return agora;
}
const CAMINHO = [
  ['Até as 14h', 'Você fecha a caixa', '#bcc8ee'],
  ['À tarde', 'A gente separa e embala', '#f3d683'],
  ['Às 9h', 'A van sai com o seu pedido', '#e2bd97'],
  ['Até as 13h', 'A caixa toca a sua campainha', '#c3d8bf'],
] as const;
const opcao = 'flex cursor-pointer items-center gap-4 rounded-[1.25rem] bg-painel px-5 py-4 leading-tight transition-colors has-checked:bg-tinta has-checked:text-fundo has-disabled:cursor-not-allowed has-disabled:bg-painel/50 has-disabled:text-suave has-focus-visible:outline-3 has-focus-visible:outline-offset-3 hover:not-has-checked:not-has-disabled:bg-[#dbe2ee]';

export function DeliveryPicker() {
  const agora = useAgora(), dias = diasDeEntrega(agora), { espacos, esvaziar } = useCaixa(), avisar = useAviso((s) => s.avisar);
  const [iso, setIso] = useState(''), [querido, setMetodo] = useState<Metodo>('van'), [endereco, setEndereco] = useState<string>(ENDERECOS[0].id);
  const dia = dias.find((d) => d.iso === iso) ?? dias[0]!, metodo = METODOS.find((m) => m.id === (metodoAberto(dia, querido) ? querido : 'noite'))!;
  const n = cheios(espacos), falta = espacos.length - n, sub = subtotal(espacos, precoDe), outro = dias.find((d) => d.vanAberta && d !== dia);
  const hora = agora.toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' });
  const montar = useRef<HTMLAnchorElement>(null);
  const finalizar = () => {
    avisar(`Pedido de demonstração fechado: ${n} barras, ${dia.titulo.toLowerCase()}, ${metodo.horario}.`);
    esvaziar();
    requestAnimationFrame(() => montar.current?.focus({ preventScroll: true })); // o botão usado saiu da tela
  };
  return (
    <section id="entrega" tabIndex={-1} aria-labelledby="t-entrega" className="bg-fundo">
      <div className="grid pt-3 lg:grid-cols-12">
        <div className="mx-(--borda) max-lg:aspect-[4/3] max-lg:overflow-hidden max-lg:rounded-(--rg) lg:col-span-5 lg:mr-0">
          <img className="size-full object-cover object-[60%_70%] lg:sticky lg:top-3 lg:h-[calc(100svh-1.5rem)] lg:rounded-(--rg)" src="/img/entrega.webp" width={900} height={1124} loading="lazy" alt="Entregador com uma caixa azul nas mãos em frente a uma casa, com a van parada na rua" />
        </div>
        <div className="margem py-(--folga) lg:col-span-7 lg:pl-[3.5vw]">
          <Titulo id="t-entrega" linhas={['Da nossa bancada', 'para a sua porta']} className="text-[clamp(2.75rem,min(1.4rem+2.6vw,7.8svh),4.5rem)]!" />
          <Entra i={2}><p className="mt-4 max-w-[46ch] text-lead leading-snug">A van sai de manhã com tudo que foi pedido até as {CORTE}h da véspera. <span className="numero">Agora são {hora} em São Paulo.</span></p></Entra>

          <div className="mt-[clamp(1.75rem,3.4svh,2.5rem)] grid gap-x-5 gap-y-6 xl:grid-cols-2">
          <Entra>
            <fieldset>
              <legend className="font-titulo text-[1.5rem] leading-tight font-extrabold">Que dia?</legend>
              <div className="mt-2.5 grid grid-cols-3 gap-2">
                {dias.map((d) => (
                  <label key={d.iso} className={`${opcao} flex-col items-start! gap-1! max-sm:px-3.5! xl:min-h-[7.25rem] xl:justify-between xl:px-4! xl:max-2xl:px-3.5!`}>
                    <input type="radio" name="dia" className="sr-only" checked={d === dia} onChange={() => setIso(d.iso)} />
                    <span className="font-titulo text-[1.5rem] leading-none font-extrabold max-sm:text-[1.375rem] xl:max-2xl:text-[1.375rem]">{d.titulo}</span><span className="numero">{d.data}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </Entra>

          <Entra i={1}>
            <fieldset>
              <legend className="font-titulo text-[1.5rem] leading-tight font-extrabold">Em que horário?</legend>
              <div className="mt-2.5 space-y-2">
                {METODOS.map((m) => {
                  const pode = metodoAberto(dia, m.id);
                  return (
                    <label key={m.id} className={`${opcao} xl:min-h-[3.375rem] xl:py-2!`}>
                      <input type="radio" name="metodo" className="sr-only" disabled={!pode} checked={m === metodo} onChange={() => setMetodo(m.id)} />
                      <span className="flex-1"><strong className="block">{m.nome}</strong>{m.horario}</span>
                      <span className="numero font-bold">{pode ? real(m.preco) : `Fechou às ${CORTE}h`}</span>
                    </label>
                  );
                })}
              </div>
              {!dia.vanAberta && <p className="mt-3" role="status">A van de amanhã já fechou. Fique com o entregador da noite{outro && <> ou <button type="button" className="texto-link" onClick={() => { setIso(outro.iso); setMetodo('van'); }}>vá na van de {outro.titulo.toLowerCase()}</button></>}.</p>}
            </fieldset>
          </Entra>

          </div>

          <Entra className="mt-5">
            <fieldset>
              <legend className="font-titulo text-[1.5rem] leading-tight font-extrabold">Para onde?</legend>
              <p>Endereços inventados, para você testar sem digitar os seus dados.</p>
              <div className="mt-2.5 grid gap-2 md:grid-cols-3">
                {ENDERECOS.map((e) => (
                  <label key={e.id} className={`${opcao} items-start!`}>
                    <input type="radio" name="endereco" className="sr-only" checked={endereco === e.id} onChange={() => setEndereco(e.id)} />
                    <span><strong className="block">{e.lugar}</strong><span className="mt-1 block leading-snug">{e.quem}<br />{e.rua}</span></span>
                  </label>
                ))}
              </div>
            </fieldset>
          </Entra>

          <Entra className="mt-5">
            {n === 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-(--rm) bg-painel p-5 md:px-6">
                <p className="max-w-[36ch] leading-snug">A caixa está vazia. Escolha as barras e volte para fechar o pedido.</p>
                <a ref={montar} {...link('/minha-caixa')} className="botao">Montar a caixa</a>
              </div>
            ) : <>
            <dl className="numero grid grid-cols-[1fr_auto] items-baseline gap-y-1">
              <dt>Caixa com {n} {n > 1 ? 'barras' : 'barra'}</dt><dd className="text-right font-bold">{real(sub)}</dd>
              <dt>{metodo.nome}, {dia.titulo.toLowerCase()}</dt><dd className="text-right font-bold">{real(metodo.preco)}</dd>
              <dt className="mt-1 font-bold">Total</dt><dd className="mt-1 text-right font-titulo text-[2.25rem] leading-none font-extrabold">{real(sub + metodo.preco)}</dd>
            </dl>
            <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-3">
              <button type="button" className="botao max-sm:w-full" disabled={falta > 0} aria-describedby="falta" onClick={finalizar}>Finalizar pedido</button>
              <p id="falta" className="max-w-[34ch] leading-snug">{falta > 0 ? <>{falta > 1 ? `Faltam ${falta} barras` : 'Falta 1 barra'} para fechar a caixa. <a {...link('/minha-caixa')} className="texto-link">Completar</a></> : 'Loja de demonstração: nada é cobrado nem enviado.'}</p>
            </div>
            </>}
          </Entra>
        </div>
      </div>
      <div className="margem pt-10">
        <Entra><h3 className="titulo text-sub">O caminho da sua caixa na van da manhã</h3></Entra>
        <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {CAMINHO.map(([quando, oque, cor], i) => <li key={quando}><Entra i={i} className="relative isolate h-full p-5 md:p-6"><span aria-hidden className="absolute inset-0 -z-1 rounded-(--rm)" style={{ background: cor }} /><p className="font-titulo text-[2rem] leading-none font-extrabold">{quando}</p><p className="mt-2 max-w-[20ch] leading-snug font-medium">{oque}</p></Entra></li>)}
        </ol>
      </div>
    </section>
  );
}
