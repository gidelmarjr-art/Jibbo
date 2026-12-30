import { type FormEvent, useEffect, useState } from 'react';
import { api, fraseDe } from '../lib/api.ts';
import { ir, link } from '../lib/rota.ts';
import { Marca } from '../componentes/Marca.tsx';
import { Campo } from '../componentes/pedido/Campo.tsx';
import { SemLoja } from '../componentes/pedido/PaginaCompra.tsx';
import { Cupons } from './Cupons.tsx';
import { Pedidos } from './Pedidos.tsx';
import { UmPedido } from './UmPedido.tsx';
import { Sabores } from './Sabores.tsx';
import { atualizar, chamar, tentar, usePainel } from './dados.ts';
import './painel.css';

const ABAS = [['pedidos', 'Pedidos', '/painel'], ['sabores', 'Sabores', '/painel/sabores'], ['cupons', 'Cupons', '/painel/cupons']] as const;

function Entrar() {
  const [senha, setSenha] = useState(''), [erro, setErro] = useState(''), [indo, setIndo] = useState(false);
  const entrar = async (e: FormEvent) => {
    e.preventDefault();
    if (!senha) return setErro('Escreva a senha.');
    setIndo(true);
    try { await api('/painel/entrar', { corpo: { senha } }); usePainel.setState({ dentro: true }); await atualizar(); }
    catch (x) { setErro(fraseDe(x)); setIndo(false); }
  };
  return (
    <main className="senha-loja">
      <form onSubmit={(e) => void entrar(e)} noValidate className="resumo static!">
        <a {...link('/')} className="text-[2.75rem] leading-none" aria-label="Jibbo, início"><Marca /></a>
        <h1 className="font-titulo text-[2.25rem] leading-none font-extrabold">Painel da loja</h1>
        <Campo nome="senha" rotulo="Senha" valor={senha} mudar={(v) => { setSenha(v); setErro(''); }} erro={erro} type="password" autoComplete="current-password" autoFocus maxLength={200} />
        <button type="submit" className="botao" disabled={indo}>{indo ? 'Entrando' : 'Entrar'}</button>
      </form>
    </main>
  );
}

/** O lado da loja: o que separar, o que mandar, preços, estoque e cupons. */
export default function Painel({ caminho }: { caminho: string }) {
  const dentro = usePainel((s) => s.dentro), fora = usePainel((s) => s.fora), [, , aba = 'pedidos', numero] = caminho.split('/');
  useEffect(() => { void atualizar(); }, []);
  if (dentro === false) return <Entrar />;
  if (dentro === null) return <main className="senha-loja">{fora && <SemLoja tentar={() => void atualizar()} />}</main>;
  const sair = async () => { await tentar(chamar('/sair', { metodo: 'POST' })); usePainel.setState({ dentro: false, resumo: null, lista: null }); ir('/painel'); };
  return (
    <div className="mesa">
      <header className="mesa-topo">
        <a {...link('/painel')} className="text-[2.375rem] leading-none" aria-label="Painel da Jibbo"><Marca /></a>
        <nav aria-label="Partes do painel"><ul className="etapas">{ABAS.map(([id, nome, para]) => <li key={id}><a {...link(para)} aria-current={id === aba ? 'page' : undefined}>{nome}</a></li>)}</ul></nav>
        <p className="mesa-fora"><a {...link('/')} className="texto-link py-2.5">Ver a loja</a><button type="button" className="texto-link min-h-11" onClick={() => void sair()}>Sair</button></p>
      </header>
      <main id="painel" tabIndex={-1} className="outline-none">
        {fora && <div className="mb-4"><SemLoja tentar={() => void atualizar()} /></div>}
        {aba === 'sabores' ? <Sabores /> : aba === 'cupons' ? <Cupons /> : numero ? <UmPedido key={numero} numero={decodeURIComponent(numero)} /> : <Pedidos />}
      </main>
    </div>
  );
}
