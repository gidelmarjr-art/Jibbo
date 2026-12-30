/*
 * Barras feitas a partir das fotos de estúdio que já existem: a capa, a massa e a calda trocam de cor, o resto da foto fica.
 * Cada tom é uma escala de sombra a brilho: o claro e o escuro da foto escolhem a cor dentro dela, e o volume continua o mesmo.
 */
import sharp from 'sharp';

const TOM = {
  menta: ['#2f7566', '#78bda8', '#b2dfce', '#f1fbf7'],
  chocolate: ['#170a05', '#371a0f', '#60341f', '#d3a888'],
  cacau: ['#160a06', '#331a11', '#54301f', '#a67c62'],
  doce: ['#6e3a17', '#b0692f', '#d3924f', '#f7dcb0'],
  frutas: ['#4a0c24', '#93213f', '#bd3d5c', '#f3b3bd'],
  creme: ['#a78f73', '#e2d2b8', '#f6ecdb', '#fffdf8'],
  cafe: ['#4a2a14', '#94602f', '#c18e57', '#f6dfb9'],
  mel: ['#5b2608', '#a9540f', '#d9851c', '#ffe3a0'],
  uva: ['#1d0f38', '#46307e', '#6f58ad', '#d9cef4'],
  especiaria: ['#2a1409', '#6d3f20', '#a56d3f', '#e9c698'],
  dourada: ['#5d3a1a', '#b0824c', '#d9b47d', '#f8e6c4'],
  matcha: ['#3c4a14', '#7d9334', '#b1c363', '#eff4d0'],
  caramelo: ['#43180a', '#94431a', '#c66d2c', '#f8c98f'],
  negro: ['#0b0504', '#22110c', '#41241a', '#b48f79'],
};

/** Onde está o recheio em cada foto (quadro de 720 x 420). Fora daqui é capa. */
const RECHEIO = {
  cookie: { esq: '448,415 455,360 478,310 488,262 468,215 478,180 505,150 560,135 585,105 640,95 720,90 720,420', dir: '0,85 150,80 200,90 205,130 260,145 300,180 315,215 310,270 330,330 315,412 315,420 0,420' },
  morango: { esq: '505,420 512,340 495,280 495,200 512,150 530,118 560,92 610,75 694,48 720,60 720,420', dir: '0,55 30,52 150,68 188,105 208,150 218,215 202,300 200,360 205,420 0,420' },
  baunilha: { esq: '446,420 440,330 440,245 458,190 488,150 530,125 600,112 690,98 720,90 720,420', dir: '0,85 35,95 160,110 255,128 285,165 308,230 312,310 325,380 330,420 0,420' },
  amendoa: { esq: '430,420 412,350 405,200 412,130 440,100 520,85 600,72 690,62 720,60 720,420', dir: '0,60 60,85 200,72 300,95 325,135 330,250 340,330 322,420 0,420' },
  mirtilo: { esq: '425,420 405,330 400,260 405,180 400,115 440,100 455,60 530,55 620,85 720,80 720,420', dir: '0,60 40,62 120,75 200,75 300,80 345,115 345,200 365,270 352,330 355,420 0,420' },
};

const sobe = (v, a, b) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const cor = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const luz = (r, g, b) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;

/** O que, na capa, não é capa: a fruta, as gotas e os grãos que estão em cima dela. Devolve de 0 (fica) a 1 (muda), pela cor e pelo lugar (x, y). */
const SO_CAPA = {
  cookie: (r, g, b) => sobe(luz(r, g, b), 0.24, 0.4),
  morango: (r, g, b) => 1 - sobe(r - g, 118, 150) * sobe(luz(r, g, b), 0.75, 0.6),
  baunilha: (r, g, b, y, x) => 1 - sobe(g - b, 100, 128) * Math.max(sobe(y, 128, 92), sobe(Math.hypot(x - 556, y - 160), 62, 46)),
  amendoa: (r, g, b) => 1 - sobe(r - b, 78, 112) * sobe(luz(r, g, b), 0.42, 0.56),
  mirtilo: (r, g, b, y) => 1 - sobe(r - b, 14, 40) * (y < 115 ? 1 : 0.15),
};

/** Pinta `d` (RGBA) com o tom, na medida de `peso(i, r, g, b)`. `resto` guarda um pouco da cor de cada grão. */
function pintar(d, tom, peso, resto = 0.12) {
  const T = TOM[tom].map(cor), P = [0, 0.38, 0.68, 1], hist = new Float64Array(256), w = new Float32Array(d.length / 4);
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 40) { const q = (w[i / 4] = peso(i / 4, d[i], d[i + 1], d[i + 2])); if (q > 0.5) hist[Math.round(luz(d[i], d[i + 1], d[i + 2]) * 255)]++; }
  const total = hist.reduce((a, b) => a + b, 0), corte = (f) => { let s = 0; for (let i = 0; i < 256; i++) if ((s += hist[i]) >= total * f) return i / 255; return 1; };
  const a = corte(0.015), b = corte(0.985), m = corte(0.5), gama = Math.log(0.55) / Math.log(Math.min(0.95, Math.max(0.05, (m - a) / (b - a)))); // o meio da foto cai no meio da escala
  for (let i = 0; i < d.length; i += 4) {
    const q = w[i / 4]; if (!q) continue;
    const l = luz(d[i], d[i + 1], d[i + 2]), t = Math.min(1, Math.max(0, (l - a) / (b - a))) ** gama, k = t < P[1] ? 0 : t < P[2] ? 1 : 2, u = (t - P[k]) / (P[k + 1] - P[k]);
    for (let c = 0; c < 3; c++) { const alvo = T[k][c] + (T[k + 1][c] - T[k][c]) * u + (d[i + c] - l * 255) * resto; d[i + c] = Math.max(0, Math.min(255, Math.round(d[i + c] * (1 - q) + alvo * q))); }
  }
}

const cru = async (img) => { const { data, info } = await sharp(img).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { d: data, w: info.width, h: info.height }; };
const pronta = ({ d, w, h }) => sharp(d, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();

/** Uma metade da barra com outra capa e, se pedir, outra massa. */
export async function trocarCapa(img, base, lado, { capa, massa, tudo }) {
  const f = await cru(img), { w, h } = f, svg = (p, fundo, cheio) => Buffer.from(`<svg width="${w}" height="${h}" viewBox="0 0 720 420" preserveAspectRatio="none"><rect width="720" height="420" fill="${fundo}"/><polygon points="${p}" fill="${cheio}"/></svg>`);
  const dentro = await sharp(svg(RECHEIO[base][lado], '#000', '#fff')).blur(2.2).greyscale().raw().toBuffer(), so = SO_CAPA[base];
  pintar(f.d, capa, (p, r, g, b) => (1 - dentro[p] / 255) * (tudo ? 1 : so(r, g, b, (p / w) | 0, p % w)));
  // na massa, o que já é escuro (gotas) ou bem vermelho (fruta) fica como está
  if (massa) pintar(f.d, massa, (p, r, g, b) => (dentro[p] / 255) * (1 - sobe(r - g, 70, 110)) * (base === 'cookie' ? sobe(luz(r, g, b), 0.2, 0.36) : 1), 0.2);
  return pronta(f);
}
/** A calda com outra cor. */
export async function trocarCalda(img, tom) { const f = await cru(img); pintar(f.d, tom, () => 1, 0.06); return pronta(f); }
