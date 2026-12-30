import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TAMANHOS, adaptar, cheios, colocar, completar, encher, quantos, redimensionar, subtotal, tirar, vazia } from './caixa-regras.ts';
import { diasDeEntrega, metodoAberto } from './entrega.ts';
import { porcentoVD, proteinaPorDia } from './proteina.ts';
import dados from './sabores.json' with { type: 'json' };

test('as caixas vão de 4 a 16 e fecham fileiras de 2 no celular e de até 4 no computador', () => {
  assert.equal(TAMANHOS[0], 4); assert.equal(TAMANHOS.at(-1), 16);
  for (const t of TAMANHOS) { assert.equal(t % 2, 0); assert.equal(t % Math.min(4, t / 2), 0); }
});
test('coloca nos espaços vazios e respeita os que já estão ocupados', () => {
  const r = colocar(['a', null, 'a', null, null, null], 'b', 2);
  assert.deepEqual(r.espacos, ['a', 'b', 'a', 'b', null, null]);
  assert.equal(r.cresceu, false);
});
test('passa para a caixa seguinte quando não cabe', () => {
  const r = colocar(['a', 'a', 'a', 'a', 'a', null], 'b', 3);
  assert.equal(r.espacos.length, 8); assert.equal(quantos(r.espacos, 'b'), 3); assert.equal(r.cresceu, true);
  assert.equal(colocar(encher(vazia(4), 'a'), 'b', 1).espacos.length, 6);
});
test('para em 16 e conta o que sobrou', () => {
  const r = colocar(encher(vazia(16), 'a').with(0, null), 'b', 4);
  assert.equal(cheios(r.espacos), 16); assert.equal(r.entraram, 1); assert.equal(r.sobraram, 3);
});
test('diminuir a caixa junta as barras e conta as que saíram', () => {
  const doze = [null, 'a', null, 'b', 'c', 'd', null, 'e', 'f', 'g', null, null];
  const r = redimensionar(doze, 6);
  assert.deepEqual(r.espacos, ['a', 'b', 'c', 'd', 'e', 'f']); assert.equal(r.sairam, 1);
  assert.equal(redimensionar(['a', null, null, null, null, null], 12).espacos.length, 12);
});
test('a caixa toda de um sabor só troca o que já estava nela', () => {
  assert.deepEqual(encher(['a', null, 'b', null], 'c'), ['c', 'c', 'c', 'c']);
});
test('uma caixa guardada de 18 passa para 16, e as outras ficam como estão', () => {
  const velha = adaptar([...Array(9).fill('a'), ...Array(9).fill(null)]); assert.equal(velha.length, 16); assert.equal(cheios(velha), 9);
  assert.equal(cheios(adaptar(Array(18).fill('a'))), 16);
  assert.deepEqual(adaptar(['a', null, 'b', null, null, null]), ['a', null, 'b', null, null, null]);
});
test('tirar remove a última daquele sabor e ignora o que não existe', () => {
  assert.deepEqual(tirar(['a', 'b', 'a'], 'a'), ['a', 'b', null]); assert.deepEqual(tirar(['b'], 'a'), ['b']);
});
test('completar equilibra os sabores', () => {
  const e = completar(['a', 'a', null, null, null, null], ['a', 'b', 'c']);
  assert.deepEqual(['a', 'b', 'c'].map((s) => quantos(e, s)), [2, 2, 2]);
  assert.deepEqual(completar(vazia(6), []), vazia(6));
  assert.equal(new Set(completar(vazia(16), Array.from({ length: 15 }, (_, i) => `s${i}`))).size, 15);
});
test('subtotal não acumula erro de centavos', () => assert.equal(subtotal(['a', 'a', 'a', null], () => 12.9), 38.7));

test('às 13h59 a van de amanhã está aberta; às 14h, fechada', () => {
  const [antes] = diasDeEntrega(new Date('2026-12-29T16:59:00Z')), [depois, seguinte] = diasDeEntrega(new Date('2026-12-29T17:00:00Z'));
  assert.equal(antes!.vanAberta, true); assert.equal(depois!.vanAberta, false); assert.equal(seguinte!.vanAberta, true);
  assert.equal(metodoAberto(depois!, 'noite'), true); assert.equal(depois!.titulo, 'Amanhã'); assert.equal(depois!.iso, '2026-12-30');
});
test('pula o domingo', () => assert.deepEqual(diasDeEntrega(new Date('2027-01-02T12:00:00Z')).map((d) => [d.iso, d.titulo]), [['2027-01-04', 'Segunda'], ['2027-01-05', 'Terça'], ['2027-01-06', 'Quarta']]));
test('pula o Ano-Novo', () => assert.deepEqual(diasDeEntrega(new Date('2026-12-30T15:00:00Z')).map((d) => d.iso), ['2026-12-31', '2027-01-02', '2027-01-04']));
test('usa o dia de São Paulo, não o de Londres', () => assert.equal(diasDeEntrega(new Date('2026-12-30T01:30:00Z'))[0]!.iso, '2026-12-30'));

test('cada sabor tem todas as imagens, e o substituto existe', () => {
  const ids = dados.sabores.map((s) => s.id); assert.equal(new Set(ids).size, ids.length);
  for (const s of dados.sabores) {
    const soltos = 'soltos' in s ? s.soltos! : [1, 2, 3, 4, 5, 6].map((n) => `${s.foto}-${n}`); assert.equal(soltos.length, 6, s.id);
    for (const f of [...['esq', 'dir', 'splash', 'embalagem', 'deitada'].map((x) => `${s.foto}-${x}`), ...soltos.map((x) => x.replace('-', '-solto-'))]) assert.ok(existsSync(`public/img/${f}.webp`), f);
    for (const c of ['capa', 'massa', 'porCima', 'combina'] as const) assert.ok(s[c].length > 2 && s[c].length < 42, `${s.id} ${c}`);
    if ('substituto' in s) assert.ok(dados.sabores.find((x) => x.id === s.substituto)?.disponivel, s.id);
  }
});
test('a energia do rótulo bate com os nutrientes', () => {
  for (const s of dados.sabores) assert.ok(Math.abs(s.kcal - (4 * s.proteina + 4 * s.carbo + 9 * s.gordura + 2 * s.fibra)) <= 4, s.id);
});

test('a conta de proteína segue o peso e a rotina, dentro dos limites', () => {
  assert.deepEqual(proteinaPorDia(70, 'leve'), { de: 56, ate: 70, cobre: 32 });
  assert.deepEqual(proteinaPorDia(70, 'forte'), { de: 112, ate: 140, cobre: 16 });
  assert.deepEqual(proteinaPorDia(5, 'media'), proteinaPorDia(40, 'media'));
  assert.equal(porcentoVD('proteina', 20), 40);
});
