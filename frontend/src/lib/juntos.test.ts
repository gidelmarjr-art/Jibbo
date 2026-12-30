/* O site repete alguns números que quem decide é o servidor. Se um lado mudar e o outro não, falha aqui. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CORTE, METODOS } from './entrega.ts';
import { PIX_MINUTOS } from './pagamento.ts';

const ler = (f: string) => readFileSync(new URL(`../../../backend/app/${f}`, import.meta.url), 'utf8');
test('sabores, nomes e preços são os mesmos dos dois lados', () => {
  const banco = (JSON.parse(ler('dados/loja.json')) as { sabores: { id: string; nome: string; preco_centavos: number; estoque: number }[] }).sabores;
  const site = JSON.parse(readFileSync(new URL('./sabores.json', import.meta.url), 'utf8')).sabores as { id: string; nome: string | string[]; preco: number; disponivel: boolean }[];
  assert.deepEqual(site.map((s) => [s.id, [s.nome].flat().join(' '), Math.round(s.preco * 100), s.disponivel]), banco.map((s) => [s.id, s.nome, s.preco_centavos, s.estoque > 0]));
});
test('o que o site conta da entrega é o que a API cobra', () => {
  const py = ler('servicos/entrega.py');
  for (const m of METODOS) assert.ok(py.includes(`Metodo("${m.id}", "${m.nome}", "${m.horario}", ${Math.round(m.preco * 100)})`), m.id);
  assert.ok(py.includes(`CORTE = ${CORTE}\n`) || py.includes(`CORTE = ${CORTE}\r\n`)); assert.match(ler('config.py'), new RegExp(`pix_minutos[^\\n]*= ${PIX_MINUTOS}\\b`, 'i'));
});
