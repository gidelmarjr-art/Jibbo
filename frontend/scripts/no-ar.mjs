/* Confere a loja publicada, sem comprar nada: npm run no-ar -- https://endereco-do-site */
const casa = process.argv[2]?.replace(/\/+$/, '');
if (!/^https?:\/\//.test(casa ?? '')) { console.error('Diga o endereço do site: npm run no-ar -- https://endereco-do-site'); process.exit(1); }

const pedir = async (caminho, corpo) => {
  const r = await fetch(casa + caminho, { redirect: 'manual', signal: AbortSignal.timeout(20_000), ...(corpo && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) }) });
  const texto = await r.text();
  return { s: r.status, c: (n) => r.headers.get(n) ?? '', texto, json: () => { try { return JSON.parse(texto); } catch { return null; } } };
};
const semApi = 'a API não respondeu: confira API_URL no projeto do site e publique de novo';

/* cada conferência devolve nada quando está certo, ou a frase do que está errado */
const conferir = {
  'As páginas abrem': async () => { for (const p of ['/', '/minha-caixa', '/pedido/1']) { const r = await pedir(p); if (r.s !== 200 || !r.texto.includes('id="raiz"')) return `${p} respondeu ${r.s}`; } },
  'Arquivo que não existe responde 404': async () => { const r = await pedir('/img/nao-existe.webp'); if (r.s !== 404) return `respondeu ${r.s}`; },
  'Painel e pedidos ficam fora do Google': async () => { for (const p of ['/painel', '/pedido/1', '/acompanhar']) if (!(await pedir(p)).c('x-robots-tag').includes('noindex')) return `${p} sem o aviso`; },
  'O site não abre dentro de outro': async () => { if ((await pedir('/')).c('x-frame-options') !== 'DENY') return 'falta o cabeçalho X-Frame-Options'; },
  'O link do site leva a foto': async () => {
    const foto = (await pedir('/')).texto.match(/property="og:image" content="([^"]+)"/)?.[1];
    if (!foto) return 'a página não diz qual é a foto';
    const r = await pedir(new URL(foto).pathname); if (r.s !== 200 || !r.c('content-type').startsWith('image/')) return `${foto} respondeu ${r.s}`;
  },
  'A API responde e fala com o banco': async () => { const d = (await pedir('/api/saude')).json(); if (d?.situacao !== 'ok') return d?.detail ?? semApi; },
  'Os sabores estão no banco': async () => { const d = (await pedir('/api/sabores')).json(); if (!Array.isArray(d)) return semApi; if (!d.some((s) => s.disponivel)) return 'nenhum sabor à venda: veja o estoque no painel'; },
  'A entrega é calculada': async () => { const r = await pedir('/api/entrega', { cep: '01001-000' }); if (r.s !== 200) return `respondeu ${r.s}`; },
  'Nada da API fica guardado no caminho': async () => { if (!(await pedir('/api/sabores')).c('cache-control').includes('no-store')) return 'falta cache-control: no-store'; },
  'A API está em modo de produção': async () => { const d = await pedir('/api/docs'); if (d.s !== 404) return 'a lista de rotas está aberta'; if (!d.json()?.detail) return semApi; },
  'O painel pede senha': async () => { const r = await pedir('/api/painel/resumo'); if (r.s !== 401) return `respondeu ${r.s}`; },
  'Só o agendador faz a varredura': async () => { const r = await pedir('/api/tarefas/varrer'); if (r.s !== 401) return `respondeu ${r.s}`; },
};

const saida = await Promise.all(Object.entries(conferir).map(async ([nome, f]) => [nome, await f().catch((e) => `não deu para abrir (${e.cause?.code ?? e.name})`)]));
for (const [nome, erro] of saida) console.log(erro ? `ERRO  ${nome}: ${erro}` : `ok    ${nome}`);
const ruins = saida.filter(([, e]) => e).length;
console.log(ruins ? `\n${ruins} de ${saida.length} precisam de atenção.` : `\nTudo certo: ${saida.length} de ${saida.length}.`);
process.exitCode = ruins ? 1 : 0;
