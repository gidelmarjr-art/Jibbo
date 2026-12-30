/* Monta as embalagens (cor, nome e foto de src/lib/sabores.json) no Chrome e grava em public/img. Uso: npm run embalagens */
import { execFile } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import sharp from 'sharp';

const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find(existsSync);
if (!chrome) throw new Error('Não achei o Chrome nem o Edge.');
const tipo = { html: 'text/html', json: 'application/json', webp: 'image/webp', png: 'image/png', woff2: 'font/woff2' };
const srv = createServer(async (q, r) => { try { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.includes('..')) throw 0; r.setHeader('content-type', tipo[p.split('.').pop()] ?? 'text/plain'); r.end(await readFile('.' + p)); } catch { r.statusCode = 404; r.end(); } }).listen(0, '127.0.0.1');
await new Promise((ok) => srv.once('listening', ok));
const url = `http://127.0.0.1:${srv.address().port}/scripts/embalagens.html`, rodar = promisify(execFile);
const pasta = mkdtempSync(join(tmpdir(), 'jibbo-')), foto = join(pasta, 'folha.png');
const { sabores } = JSON.parse(await readFile('src/lib/sabores.json', 'utf8'));
const base = ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--virtual-time-budget=4000'];
const [, dom] = await Promise.all([
  rodar(chrome, [...base, `--user-data-dir=${join(pasta, 'a')}`, `--window-size=${sabores.length * 388},1424`, '--default-background-color=00000000', `--screenshot=${foto}`, url]),
  rodar(chrome, [...base, `--user-data-dir=${join(pasta, 'b')}`, '--dump-dom', url], { maxBuffer: 1e7 }),
]);
srv.close();
console.log('larguras em em:', dom.stdout.match(/<title>(.*?)<\/title>/)?.[1]);
await Promise.all(sabores.map((s, i) => sharp(foto).extract({ left: i * 388, top: 0, width: 388, height: 1424 }).resize({ height: 1000 }).webp({ quality: 88, alphaQuality: 90, effort: 5 }).toFile(`public/img/${s.foto}-embalagem.webp`)));
// deitadas, para os espaços da caixa
await Promise.all(sabores.map(async (s, i) => sharp(await sharp(foto).extract({ left: i * 388, top: 0, width: 388, height: 1424 }).png().toBuffer()).rotate(90).resize({ width: 640 }).webp({ quality: 86, alphaQuality: 90, effort: 5 }).toFile(`public/img/${s.foto}-deitada.webp`)));
if (process.argv[2]) await sharp(foto).resize({ height: 900 }).flatten({ background: '#faf6f5' }).png().toFile(process.argv[2]);
try { rmSync(pasta, { recursive: true, force: true }); } catch {}
