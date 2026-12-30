import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/* O site chama a API pelo próprio endereço, em /api. Na sua máquina quem repassa é o Vite; publicado, é a regra de `vercel.ts`. */
const proxy = { '/api': { target: process.env.API_URL ?? 'http://127.0.0.1:8010', rewrite: (c: string) => c.replace(/^\/api/, '') } };

/* A foto que aparece quando alguém manda o link do site. Precisa do endereço completo, que a Vercel informa na hora de publicar. */
const casa = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const cartao: Plugin = {
  name: 'cartao-do-link',
  transformIndexHtml: () => (casa ? [
    ...Object.entries({ 'og:image': `https://${casa}/img/cartao.jpg`, 'og:image:width': '1200', 'og:image:height': '630', 'og:image:alt': 'O nome Jibbo, com uma barra de mirtilo partida no lugar do i' }).map(([property, content]) => ({ tag: 'meta', attrs: { property, content }, injectTo: 'head' as const })),
    { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' }, injectTo: 'head' as const },
  ] : []),
};

export default defineConfig({ plugins: [react(), tailwindcss(), cartao], server: { proxy }, preview: { proxy } });
