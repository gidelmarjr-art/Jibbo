/*
 * Das fotos de estúdio (materiais/fotos) para as imagens do site (public/img).
 * `npm run fotos` refaz tudo; `npm run fotos -- morango` refaz só o que tem "morango" no nome, e as barras feitas a partir dela.
 * Para trocar uma foto, salve por cima do PNG com o mesmo nome, em fundo azul (0,0,255) ou verde (0,255,0) liso.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { trocarCalda, trocarCapa } from './derivar.mjs';

const DE = 'materiais/fotos/', PARA = 'public/img/';
const so = process.argv[2];
const quero = (n) => !so || n.includes(so);
mkdirSync(PARA, { recursive: true });

/** Tira o fundo liso: calcula quanto de cada pixel é fundo e devolve a cor limpa, sem vazamento. */
async function recortar(nome) {
  const { data: d, info: { width: w, height: h } } = await sharp(`${DE}${nome}.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const verde = d[1] > d[2]; // cor do canto
  const F = verde ? 1 : 2, O = verde ? 2 : 1; // canal do fundo e o outro canal frio
  const cheio = d[F] - Math.max(d[0], d[O]);
  for (let i = 0; i < d.length; i += 4) {
    const k = d[i + F] - Math.max(d[i], d[i + O]); // o quanto o canal do fundo sobra
    if (k <= 12) continue;
    const a = 1 - Math.min(1, Math.max(0, (k - 12) / (cheio - 40)));
    if (a < 0.06) { d[i] = d[i + 1] = d[i + 2] = d[i + 3] = 0; continue; }
    for (const c of [0, O]) d[i + c] = Math.min(255, d[i + c] / a);
    d[i + F] = Math.min(255, Math.max(d[i], d[i + O]) * (verde ? 0.92 : 0.9));
    d[i + 3] = Math.round(a * 255);
  }
  // reflexo do azul que ficou por cima do objeto: nenhuma comida daqui é mais azul do que a média do resto
  if (!verde) for (let i = 0; i < d.length; i += 4) d[i + 2] = Math.min(d[i + 2], (d[i] + d[i + 1]) / 2 + 4);
  if (nome.startsWith('mirtilo')) nome === 'mirtilo-inteira' ? azular(d, 4, w, { alvo: 228, resto: 0.06, satura: 0.95, clareia: 0.08 }, capaDaInteira) : azular(d, 4, w, {}, capaDeMirtilo);
  return { d, w, h };
}

/** Junta os pixels visíveis em peças soltas. `perto` une o que está a poucos pixels de distância. */
function pecas({ d, w, h }, perto = 4) {
  const W = Math.ceil(w / perto), H = Math.ceil(h / perto), cel = new Uint8Array(W * H);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 60) cel[((y / perto) | 0) * W + ((x / perto) | 0)] = 1;
  const id = new Int32Array(W * H).fill(-1), lista = [];
  for (let s = 0; s < cel.length; s++) {
    if (!cel[s] || id[s] >= 0) continue;
    const n = lista.length, fila = [s], p = { n: 0, x0: W, y0: H, x1: 0, y1: 0 }; id[s] = n;
    while (fila.length) {
      const c = fila.pop(), x = c % W, y = (c / W) | 0;
      p.n++; p.x0 = Math.min(p.x0, x); p.x1 = Math.max(p.x1, x); p.y0 = Math.min(p.y0, y); p.y1 = Math.max(p.y1, y);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const X = x + a, Y = y + b, v = Y * W + X; if (X >= 0 && Y >= 0 && X < W && Y < H && cel[v] && id[v] < 0) { id[v] = n; fila.push(v); } }
    }
    lista.push({ n: p.n * perto * perto, left: p.x0 * perto, top: p.y0 * perto, width: Math.min(w, (p.x1 + 1) * perto) - p.x0 * perto, height: Math.min(h, (p.y1 + 1) * perto) - p.y0 * perto });
  }
  return lista.filter((p) => p.n > 1500).sort((a, b) => b.n - a.n);
}
/** Leva os lilases para o azul da marca, sem mexer em aveia, fruta aberta, pele ou fundo. `deQual(matiz, saturação, x, y)` diz quanto de cada pixel muda (0 a 1). */
function azular(d, canais, w, { alvo = 222, resto = 0.25, satura = 1.3, clareia = 0 }, deQual) {
  for (let i = 0; i < d.length; i += canais) {
    const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, M = Math.max(r, g, b), m = Math.min(r, g, b), c = M - m;
    if (c < 0.015) continue;
    const l = (M + m) / 2, s = c / (1 - Math.abs(2 * l - 1) || 1), h = 60 * (M === r ? ((g - b) / c + 6) % 6 : M === g ? (b - r) / c + 2 : (r - g) / c + 4);
    const p = (i / canais), q = deQual(h, s, p % w, (p / w) | 0);
    if (q <= 0) continue;
    const longe = ((h - alvo + 540) % 360) - 180, H = (alvo + longe * resto + 360) % 360, k = (n) => (n + H / 30) % 12, L = l + (1 - l) * clareia, a = Math.min(1, s * satura) * Math.min(L, 1 - L), f = (n) => L - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
    [f(0), f(8), f(4)].forEach((v, j) => { d[i + j] = Math.round(d[i + j] * (1 - q) + v * 255 * q); });
  }
}
const rampa = (v, a, b) => Math.min(1, Math.max(0, (v - a) / (b - a)));
/** A capa de iogurte de mirtilo: do azul ao lilás; o vinho da fruta esmagada fica como está. */
const capaDeMirtilo = (h) => rampa(h, 200, 215) * (1 - rampa(h, 292, 322));
/** A barra inteira saiu mais rosada que as metades: aqui a faixa vai mais longe. */
const capaDaInteira = (h, s) => rampa(h, 200, 215) * (1 - rampa(h, 344, 358)) + (h < 14 ? (1 - rampa(h, 2, 14)) * (1 - rampa(s, 0.2, 0.34)) * 0.6 : 0);
/** Só a caixa na foto da entrega: rosa frio, dentro da área dela. A mão e o piso são mais alaranjados. */
const caixaDaEntrega = (h, s, x, y) => (x > 286 && x < 768 && y > 664 && y < 940 ? (h > 180 ? rampa(h, 325, 335) : 1 - rampa(h, 5, 10)) * rampa(s, 0.08, 0.16) : 0);
const abrir = ({ d, w, h }) => sharp(d, { raw: { width: w, height: h, channels: 4 } });
const aparar = (r, area) => abrir(r).extract(area).png().toBuffer();
const gravar = (img, nome, quality = 86) => sharp(img).webp({ quality, alphaQuality: 90, effort: 5, smartSubsample: true }).toFile(`${PARA}${nome}.webp`);

/** Sabores com foto própria em materiais/fotos. */
const SABORES = ['mirtilo', 'morango', 'amendoa', 'baunilha', 'cookie'];
/** Sabores feitos das fotos acima: de qual barra saem, as cores da capa e da massa, e de qual calda. As cores estão em derivar.mjs. Com foto própria, é só passar para a lista de cima. */
const DERIVADOS = {
  menta: { de: 'cookie', capa: 'menta', massa: 'cacau', calda: ['morango', 'menta'] },
  frutas: { de: 'morango', capa: 'frutas', calda: ['morango', 'frutas'] },
  brigadeiro: { de: 'cookie', capa: 'chocolate', massa: 'cacau', tudo: true, calda: ['cookie'] },
  doce: { de: 'baunilha', capa: 'doce', calda: ['amendoa', 'doce'] },
  creme: { de: 'morango', capa: 'creme', massa: 'dourada', calda: ['morango', 'creme'] },
  paodemel: { de: 'baunilha', capa: 'chocolate', massa: 'especiaria', calda: ['baunilha', 'mel'] },
  violeta: { de: 'mirtilo', capa: 'chocolate', calda: ['mirtilo', 'uva'] },
  cafe: { de: 'amendoa', capa: 'cafe', calda: ['morango', 'cafe'] },
  matcha: { de: 'baunilha', capa: 'matcha', calda: ['morango', 'matcha'] },
  caramelo: { de: 'cookie', capa: 'caramelo', massa: 'dourada', calda: ['amendoa', 'caramelo'] },
  intenso: { de: 'amendoa', capa: 'negro', calda: ['cookie'] },
};
const medidas = {};
const tarefas = [];

for (const s of SABORES) {
  if (quero(`${s}-metades`)) tarefas.push((async () => {
    const r = await recortar(`${s}-metades`), [a, b] = pecas(r).slice(0, 2).sort((x, y) => x.left - y.left);
    // as duas no mesmo quadro de altura, para encaixarem em qualquer sabor
    const top = Math.min(a.top, b.top), height = Math.max(a.top + a.height, b.top + b.height) - top;
    for (const [lado, p] of [['esq', a], ['dir', b]]) await gravar(await sharp(await aparar(r, { ...p, n: undefined, top, height })).resize({ height: 420, width: 720, fit: 'fill' }).toBuffer(), `${s}-${lado}`);
    medidas[s] = { esq: [a.width, height], dir: [b.width, height] };
  })());
  if (quero(`${s}-pecas`)) tarefas.push((async () => {
    const r = await recortar(`${s}-pecas`), corte = { cookie: 895, baunilha: 950 }[s] ?? 985; // onde o splash acaba
    // o splash e as gotas dele ficam à esquerda; os ingredientes, à direita
    await gravar(await sharp(await aparar(r, { left: 0, top: 0, width: corte - 25, height: r.h })).trim({ threshold: 10 }).resize({ width: 900, height: 900, fit: 'inside' }).toBuffer(), `${s}-splash`);
    const soltos = pecas(r).filter((p) => p.left > corte - 60 && p.n > 2500), linha = (p) => Math.floor((p.top + p.height / 2) / (r.h / 3));
    soltos.sort((p, q) => linha(p) - linha(q) || p.left - q.left);
    let i = 0; for (const p of soltos.slice(0, 7)) await gravar(await aparar(r, { left: p.left, top: p.top, width: p.width, height: p.height }), `${s}-solto-${++i}`);
    console.log(s, 'ingredientes:', soltos.length);
  })());
}
if (quero('mirtilo-inteira')) tarefas.push((async () => { const r = await recortar('mirtilo-inteira'), [p] = pecas(r); await gravar(await aparar(r, { left: p.left, top: p.top, width: p.width, height: p.height }), 'barra-inteira'); console.log('inteira', p.width, p.height); })());
if (quero('embalagem')) tarefas.push((async () => { const r = await recortar('embalagem'), [p] = pecas(r); await sharp(await aparar(r, { left: p.left, top: p.top, width: p.width, height: p.height })).png().toFile('materiais/embalagem-recortada.png');
  // as dobras do plástico, com mais contraste, para somar por cima da cor
  await sharp('materiais/embalagem-recortada.png').removeAlpha().greyscale().linear(2.2, -297).png().toFile('materiais/embalagem-dobras.png'); console.log('embalagem', p.width, p.height); })());
for (const n of ['macro', 'cozinha', 'grade', 'entrega', 'tarde']) if (quero(n)) tarefas.push((async () => {
  const { data: d, info: { width, height, channels } } = await sharp(`${DE}${n}.png`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  if (n === 'macro') azular(d, channels, width, {}, capaDeMirtilo);
  if (n === 'entrega') azular(d, channels, width, { resto: 0.05, satura: 0.85 }, caixaDaEntrega);
  let img = sharp(d, { raw: { width, height, channels } });
  if (n === 'entrega') img = img.extract({ left: 14, top: 14, width: 900, height: 1124 });
  if (n === 'macro') img = sharp(await img.extract({ left: 0, top: 0, width: width - 50, height }).extend({ left: 50, extendWith: 'copy' }).png().toBuffer()); // respiro para o título, à esquerda
  await img.webp({ quality: 82, effort: 5, smartSubsample: true }).toFile(`${PARA}${n}.webp`);
})());

await Promise.all(tarefas);

await Promise.all(Object.entries(DERIVADOS).filter(([s, r]) => quero(`${s}-metades`) || quero(`${s}-pecas`) || quero(r.de)).map(async ([s, r]) => {
  const [de, tom] = r.calda, splash = `${PARA}${de}-splash.webp`;
  await Promise.all([
    ...['esq', 'dir'].map(async (lado) => gravar(await trocarCapa(`${PARA}${r.de}-${lado}.webp`, r.de, lado, r), `${s}-${lado}`)),
    gravar(tom ? await trocarCalda(splash, tom) : splash, `${s}-splash`),
  ]);
}));

/** Recortes menores das fotos já prontas, para a primeira tela e para os passos da receita: [arquivo, foto, área, largura final]. */
const RECORTES = [
  ['hero-mesa', 'tarde', { left: 230, top: 330, width: 760, height: 950 }, 480],
  ['hero-grade', 'grade', { left: 0, top: 0, width: 1536, height: 1024 }, 640],
  ['hero-porta', 'entrega', { left: 190, top: 330, width: 640, height: 794 }, 480],
  ['hero-dentro', 'macro', { left: 640, top: 0, width: 896, height: 600 }, 560],
  ['passo-tostar', 'cozinha', { left: 296, top: 0, width: 430, height: 430 }, 520],
  ['passo-misturar', 'macro', { left: 650, top: 60, width: 760, height: 760 }, 520],
  ['passo-cortar', 'cozinha', { left: 60, top: 600, width: 680, height: 680 }, 520],
  ['passo-cobrir', 'grade', { left: 800, top: 150, width: 640, height: 640 }, 520],
];
await Promise.all(RECORTES.filter(([n, de]) => quero(n) || quero(de)).map(([n, de, area, largura]) => sharp(`${PARA}${de}.webp`).extract(area).resize(largura).webp({ quality: 80, effort: 5, smartSubsample: true }).toFile(`${PARA}${n}.webp`)));
if (Object.keys(medidas).length) { writeFileSync('materiais/medidas.json', JSON.stringify(medidas, null, 1)); console.log(medidas); }
