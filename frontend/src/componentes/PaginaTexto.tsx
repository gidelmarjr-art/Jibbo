import { link } from '../lib/rota.ts';
import { Entra, Titulo } from './Entra.tsx';

/** O e-mail é de exemplo (o fim .example não existe na internet): troque pelo da loja antes de abrir. */
export const CONTATO = 'oi@jibbo.example';
type Texto = { titulo: string; apoio: string; partes: [string, string[]][] };
/* O que está escrito aqui é o que o sistema faz: os prazos vêm de backend/app/servicos/limpeza.py e pedidos.py. */
const TEXTOS: Record<'privacidade' | 'trocas', Texto> = {
  trocas: {
    titulo: 'Trocas e devoluções', apoio: 'Comprou, mudou de ideia ou a caixa chegou errada: aqui está o que fazer.',
    partes: [
      ['Antes de a caixa ser separada', ['Você cancela sozinho, na página do pedido, sem falar com ninguém.', 'Se já tinha pago, o dinheiro volta na hora pela mesma forma de pagamento. No cartão, o estorno pode aparecer só na próxima fatura.']],
      ['Depois que a caixa chegou', ['Você tem 7 dias, contados da entrega, para desistir da compra, como diz o Código de Defesa do Consumidor. Não precisa explicar o motivo.', 'Escreva para a gente com o número do pedido. Buscamos a caixa, e o valor volta inteiro, com a entrega.']],
      ['Veio errado ou com defeito', ['Mande uma foto por e-mail. Você escolhe: outra caixa, sem pagar entrega, ou o dinheiro de volta.', 'Por ser alimento, o prazo para avisar é de 30 dias depois da entrega.']],
      ['Pix que não caiu', ['As barras ficam separadas por 2 horas. Depois disso, o pedido é cancelado e nada é cobrado. Se o Pix cair mais tarde, ele volta para você.']],
    ],
  },
  privacidade: {
    titulo: 'Privacidade', apoio: 'Quais dados a loja pede, para que servem e quando são apagados.',
    partes: [
      ['O que pedimos', ['Nome, e-mail, celular, CPF e endereço. Servem para entregar a caixa, avisar sobre o pedido e emitir a nota. Não pedimos mais nada, e não mandamos propaganda.']],
      ['O cartão', ['O número do cartão não chega até nós. O pedido guarda só a bandeira e os quatro últimos números.']],
      ['Com quem dividimos', ['Quem entrega recebe nome, endereço e celular. O meio de pagamento recebe o valor. O CEP que você escreve vai para o ViaCEP, que devolve o nome da rua. Não vendemos dado nenhum.']],
      ['Por quanto tempo', ['Pedido entregue: 5 anos, o prazo da nota fiscal. Pedido cancelado: 90 dias. Depois disso, o sistema apaga sozinho nome, contato, CPF e endereço.']],
      ['Neste aparelho', ['O carrinho fica guardado no navegador. Os seus dados também, só se você marcar a opção na compra, e nunca o CPF. Não usamos cookies de propaganda nem de medição.']],
      ['Os seus direitos', ['Você pode pedir para ver, corrigir ou apagar os seus dados, como garante a LGPD. Respondemos em até 15 dias.']],
    ],
  },
};

export function PaginaTexto({ qual }: { qual: 'privacidade' | 'trocas' }) {
  const t = TEXTOS[qual];
  return (
    <section id={qual} tabIndex={-1} aria-labelledby="t-texto" className="compra pagina-texto bg-fundo">
      <div className="pagina-texto-topo">
        <Titulo key={qual} nivel={1} id="t-texto" linhas={[t.titulo]} />
        <Entra i={1} y={16}><p className="mt-4 max-w-[34ch] text-lead leading-snug">{t.apoio}</p></Entra>
        <Entra i={2} y={16} className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3"><a href={`mailto:${CONTATO}`} className="botao">{CONTATO}</a>{qual === 'trocas' && <a {...link('/acompanhar')} className="texto-link">Achar o meu pedido</a>}</Entra>
        <p className="mt-6 max-w-[38ch] text-mini leading-snug">A Jibbo é uma loja de demonstração. Este texto mostra como ela trabalharia e precisa de revisão antes de valer para uma loja de verdade.</p>
      </div>
      <div className="grid gap-2">
        {t.partes.map(([h, ps], i) => <Entra key={h} i={i % 3} y={16} className="rounded-(--rm) bg-painel p-[clamp(1.25rem,1.8vw,1.75rem)]"><h2 className="font-titulo text-[1.625rem] leading-none font-extrabold">{h}</h2>{ps.map((p) => <p key={p} className="mt-3 max-w-[62ch] leading-snug">{p}</p>)}</Entra>)}
      </div>
    </section>
  );
}
