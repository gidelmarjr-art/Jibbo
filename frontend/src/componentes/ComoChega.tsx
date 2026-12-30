import { CORTE, METODOS } from '../lib/entrega.ts';
import { real } from '../lib/sabores.ts';
import { Entra, Titulo } from './Entra.tsx';

const CAMINHO = [
  ['Até as 14h', 'Você fecha o pedido', '#bcc8ee'],
  ['À tarde', 'A gente separa e embala', '#f3d683'],
  ['Às 9h', 'A van sai com a sua caixa', '#e2bd97'],
  ['Até as 13h', 'A caixa toca a sua campainha', '#c3d8bf'],
] as const;

/** Como a caixa viaja: os horários da nossa van e o que muda fora da Grande São Paulo. */
export function ComoChega({ agora }: { agora: Date }) {
  const hora = agora.toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' });
  return (
    <section id="como-chega" tabIndex={-1} aria-labelledby="t-chega" className="grid bg-fundo lg:min-h-svh lg:grid-cols-12">
      <div className="mx-(--borda) my-(--borda) overflow-hidden rounded-(--rg) max-lg:aspect-[4/3] lg:relative lg:col-span-5 lg:mr-0">
        <img className="size-full object-cover object-[60%_70%] lg:absolute lg:inset-0" src="/img/entrega.webp" width={900} height={1124} loading="lazy" alt="Entregador com uma caixa azul nas mãos em frente a uma casa, com a van parada na rua" />
      </div>
      <div className="margem flex flex-col justify-center py-(--folga) max-lg:pt-8 lg:col-span-7 lg:pl-[3.5vw]">
        <Titulo id="t-chega" linhas={['Da nossa bancada', 'para a sua porta']} className="text-[clamp(2.75rem,min(1.4rem+2.6vw,7.8svh),4.5rem)]!" />
        <Entra i={2}><p className="mt-4 max-w-[50ch] text-lead leading-snug">Na Grande São Paulo quem leva é a nossa van. Ela sai de manhã com tudo que foi pedido até as {CORTE}h da véspera. <span className="numero">Agora são {hora}.</span></p></Entra>
        <ol className="caminho mt-[clamp(1.25rem,3svh,2rem)]!">
          {CAMINHO.map(([quando, oque, cor], i) => <li key={quando} style={{ background: cor }}><Entra i={i} y={14}><p className="font-titulo text-[1.875rem] leading-none font-extrabold">{quando}</p><p className="mt-2 max-w-[20ch] leading-snug font-medium">{oque}</p></Entra></li>)}
        </ol>
        <ul className="mt-3 grid gap-3 sm:grid-cols-3">
          {[...METODOS.map((m) => [m.nome, `${m.horario[0]!.toUpperCase()}${m.horario.slice(1)}, ${real(m.preco)}`] as const), ['Resto do Brasil', 'De 2 a 9 dias úteis, com transportadora'] as const].map(([nome, d], i) => <li key={nome}><Entra i={i} y={14} className="h-full rounded-(--rm) bg-painel p-5"><strong className="block">{nome}</strong><span className="numero leading-snug">{d}</span></Entra></li>)}
        </ul>
      </div>
    </section>
  );
}
