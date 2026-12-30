import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/* O site chama a API pelo próprio endereço, em /api. Na sua máquina quem repassa é o Vite; publicado, é a regra de `vercel.json`. */
const proxy = { '/api': { target: process.env.API_URL ?? 'http://127.0.0.1:8010', rewrite: (c: string) => c.replace(/^\/api/, '') } };

export default defineConfig({ plugins: [react(), tailwindcss()], server: { proxy }, preview: { proxy } });
