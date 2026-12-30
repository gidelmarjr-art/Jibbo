import { link } from '../lib/rota.ts';
import { nomeDe, saborPor } from '../lib/sabores.ts';
import { Entra, Titulo } from './Entra.tsx';
import { Seta } from './SeletorSabores.tsx';

const Ir = ({ id, claro }: { id: string; claro?: boolean }) => <a {...link(`/sabor/${id}`)} className={`botao mt-5 min-h-12! self-start px-5! ${claro ? 'botao-branco' : ''}`}>{nomeDe(saborPor(id)!)} <Seta para="dir" /></a>;

/** Três horas do dia, cada uma com o sabor que combina. */
export function Momentos() {
  const antes = saborPor('morango-cacau')!, rua = saborPor('amendoa-tostada')!;
  return (
    <section id="momentos" tabIndex={-1} aria-labelledby="t-momentos" className="margem bg-fundo pb-[clamp(5rem,10vw,9rem)]">
      <div className="grid items-end gap-6 pb-10 lg:grid-cols-12 lg:pb-14">
        <Titulo id="t-momentos" linhas={['Cabe em', 'qualquer hora']} className="lg:col-span-7" />
        <Entra i={2} className="lg:col-span-5 lg:pl-[2vw]"><p className="max-w-[34ch] text-lead leading-snug">Não precisa de geladeira, talher nem prato. Fechada, a barra dura três meses na gaveta.</p></Entra>
      </div>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-12">
        <Entra className="momento md:col-span-2 lg:col-span-6">
          <img src="/img/tarde.webp" width={1024} height={1280} loading="lazy" alt="Barra de mirtilo partida ao meio em um prato branco, ao lado de uma xícara de café e de um caderno aberto" className="absolute inset-0 size-full object-cover object-[50%_62%] transition-transform duration-1000 ease-corte" />
          <div className="relative mt-auto rounded-[calc(var(--rm)-0.35rem)] bg-fundo p-5 md:max-w-[25rem] md:p-6">
            <h3 className="titulo text-sub">No meio da tarde</h3>
            <p className="mt-2 leading-snug">Com café, no lugar do biscoito. Parte ao meio com a mão e dá para dividir com a mesa do lado.</p>
            <Ir id="mirtilo-aveia" />
          </div>
        </Entra>
        <Entra i={1} className="momento lg:col-span-3" ><Cor cor={antes.corFundo} />
          <div aria-hidden className="absolute inset-x-0 top-[7%] h-[52%]">
            <img src={`/img/${antes.foto}-esq.webp`} alt="" className="absolute top-[4%] left-[-8%] w-[64%] max-w-none lg:left-[-16%] lg:w-[84%] -rotate-12 transition-[translate] duration-700 ease-corte" data-solta="a" />
            <img src={`/img/${antes.foto}-dir.webp`} alt="" className="absolute right-[-7%] bottom-[2%] lg:max-xl:bottom-[15%] w-[64%] max-w-none lg:right-[-14%] lg:w-[84%] -rotate-12 transition-[translate] duration-700 ease-corte" data-solta="b" />
          </div>
          <div className="relative mt-auto flex flex-col p-5 md:p-6"><h3 className="titulo text-sub">Antes do treino</h3><p className="mt-2 leading-snug">Uma hora antes, com um copo de água. Aveia e tâmara seguram o ritmo.</p><Ir id={antes.id} /></div>
        </Entra>
        <Entra i={2} className="momento lg:col-span-3"><Cor cor={rua.corFundo} />
          <img aria-hidden src={`/img/${rua.foto}-embalagem.webp`} alt="" className="absolute top-[-9%] left-1/2 h-[70%] w-auto -translate-x-1/2 rotate-[24deg] transition-[translate] duration-700 ease-corte" data-solta="b" />
          <div className="relative mt-auto flex flex-col p-5 md:p-6"><h3 className="titulo text-sub">No caminho</h3><p className="mt-2 leading-snug">Vai no bolso da mochila, fechada. Aguenta o ônibus, a aula e a fila do banco.</p><Ir id={rua.id} /></div>
        </Entra>
      </div>
    </section>
  );
}
const Cor = ({ cor }: { cor: string }) => <span aria-hidden className="absolute inset-0" style={{ background: cor }} />;
