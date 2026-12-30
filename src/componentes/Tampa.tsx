import { type Espacos, quantos } from '../lib/caixa-regras.ts';
import { type Sabor, nomeDe, sabores } from '../lib/sabores.ts';
import { Marca } from './Marca.tsx';

/** A barra partida que vai impressa na tampa. Com dois sabores, uma metade de cada. */
export const Partida = ({ a, b }: { a: Sabor; b: Sabor }) => <div className="tampa-foto" aria-hidden><img src={`/img/${a.foto}-splash.webp`} alt="" /><img src={`/img/${a.foto}-esq.webp`} alt="" /><img src={`/img/${b.foto}-dir.webp`} alt="" /></div>;

/** O lado de fora da tampa: da cor do sabor quando a caixa é toda dele, azul quando é um mix. */
export function Fora({ espacos }: { espacos: Espacos }) {
  const tipos = sabores.filter((s) => espacos.includes(s.id)).sort((a, b) => quantos(espacos, b.id) - quantos(espacos, a.id)), s = tipos[0], unico = tipos.length === 1;
  return s && (
    <div className="tampa" style={{ background: unico ? s.corFundo : 'var(--color-azul)', color: unico ? 'var(--color-tinta)' : 'var(--color-fundo)' }}>
      <Partida a={s} b={tipos[1] ?? s} />
      <div className="tampa-texto"><Marca className="tampa-marca" /><p className="leading-tight font-bold">{espacos.length} barras<br />{unico ? nomeDe(s) : `${tipos.length} sabores`}</p></div>
    </div>
  );
}
