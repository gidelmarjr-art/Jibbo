/* Lido pela Vercel na hora de publicar, no lugar de um `vercel.json`.
   API_URL é o endereço da API e fica nas variáveis do projeto do site. Sem ela o site abre, mas não calcula entrega nem vende. */
const api = process.env.API_URL?.trim().replace(/\/+$/, '');
if (api && !/^https:\/\/[^/]+$/.test(api)) throw new Error('API_URL precisa ser só o endereço da API, como https://minha-api.vercel.app');
if (!api) console.warn('Sem API_URL: o site vai ao ar, mas a loja fica fechada.');

const cabecalhos = (source: string, headers: Record<string, string>) => ({ source, headers: Object.entries(headers).map(([key, value]) => ({ key, value })) });

export const config = {
  framework: 'vite',
  rewrites: [
    // o navegador só conversa com o endereço do site: o cookie do painel é dele mesmo, e nenhum navegador o bloqueia
    ...(api ? [{ source: '/api/:caminho*', destination: `${api}/:caminho*` }] : []),
    // as páginas são todas do mesmo arquivo. Foto ou código que não existe responde 404, e não a página inicial
    { source: '/((?!img/|assets/|api/).*)', destination: '/index.html' },
  ],
  headers: [
    cabecalhos('/(.*)', { 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'strict-origin-when-cross-origin' }),
    // o nome desses arquivos muda a cada versão; o das fotos, não
    cabecalhos('/assets/(.*)', { 'Cache-Control': 'public, max-age=31536000, immutable' }),
    cabecalhos('/img/(.*)', { 'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800' }),
    cabecalhos('/(painel|pedido|acompanhar)(.*)', { 'X-Robots-Tag': 'noindex' }),
  ],
};
