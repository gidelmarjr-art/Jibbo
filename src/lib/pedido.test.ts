import assert from 'node:assert/strict';
import { test } from 'node:test';
import { encher, vazia } from './caixa-regras.ts';
import { diaUtilDepois } from './entrega.ts';
import { EXEMPLO, cpfValido, linhasDoEndereco, mascaraCep, mascaraCpf, mascaraTelefone, mascaraValidade, posicao, semDados, semEndereco, validarDados, validarEndereco } from './formulario.ts';
import { TESTE, bandeiraDe, codigoPix, crc16, luhn, mascaraCartao, parcelas, recusado, validarCartao } from './pagamento.ts';
import { MAX_CAIXAS, contas, conteudo, cupomDe, entregaPara, juntar, novoNumero, quantasBarras, quantasCaixas } from './pedido.ts';
import { MASCARAS, correcao, formato, qr } from './qr.ts';

const caixa = (id: string, t: 4 | 6 = 4) => encher(vazia(t), id), nada = { dia: '', metodo: '' };

test('as máscaras escrevem os separadores enquanto a pessoa digita', () => {
  assert.equal(mascaraCpf('11144477735'), '111.444.777-35'); assert.equal(mascaraCpf('1114'), '111.4'); assert.equal(mascaraCpf('111'), '111');
  assert.equal(mascaraCep('01001000999'), '01001-000');
  assert.equal(mascaraTelefone('11900000000'), '(11) 90000-0000'); assert.equal(mascaraTelefone('1133334444'), '(11) 3333-4444'); assert.equal(mascaraTelefone('+55 11 90000-0000'), '(11) 90000-0000'); assert.equal(mascaraTelefone(''), '');
  assert.equal(mascaraValidade('829'), '08/29'); assert.equal(mascaraValidade('1229'), '12/29');
  assert.equal(mascaraCartao('4242424242424242'), '4242 4242 4242 4242'); assert.equal(mascaraCartao('378282246310005'), '3782 822463 10005');
  assert.equal(posicao('111.4', 4), 5); assert.equal(posicao('(11) 9', 2), 3);
});
test('o CPF confere os dois dígitos do fim', () => {
  assert.equal(cpfValido('111.444.777-35'), true); assert.equal(cpfValido('111.444.777-36'), false); assert.equal(cpfValido('111.111.111-11'), false); assert.equal(cpfValido('111'), false);
});
test('quem compra: o exemplo passa, e cada campo vazio diz o que falta', () => {
  assert.deepEqual(validarDados(EXEMPLO.dados), {});
  assert.deepEqual(Object.keys(validarDados(semDados)).sort(), ['cpf', 'email', 'nome', 'telefone']);
  assert.ok(validarDados({ ...EXEMPLO.dados, telefone: '(20) 90000-0000' }).telefone?.includes('20')); assert.ok(validarDados({ ...EXEMPLO.dados, telefone: '(11) 80000-0000' }).telefone); assert.ok(validarDados({ ...EXEMPLO.dados, nome: 'Iara' }).nome);
});
test('endereço: número pode faltar só quando a pessoa marca que não tem', () => {
  assert.deepEqual(validarEndereco(EXEMPLO.endereco), {});
  assert.ok(validarEndereco({ ...EXEMPLO.endereco, numero: '' }).numero); assert.deepEqual(validarEndereco({ ...EXEMPLO.endereco, numero: '', semNumero: true }), {});
  assert.deepEqual(Object.keys(validarEndereco(semEndereco)).sort(), ['bairro', 'cep', 'cidade', 'numero', 'rua', 'uf']);
  assert.match(validarEndereco({ ...EXEMPLO.endereco, uf: 'RJ' }).cep!, /RJ/); assert.deepEqual(validarEndereco({ ...EXEMPLO.endereco, cep: '20040-002', uf: 'RJ' }), {});
  assert.equal(linhasDoEndereco({ ...EXEMPLO.endereco, semNumero: true })[0], 'Praça da Sé, s/n, Apto 52');
});

test('caixas iguais viram uma linha só, com limite', () => {
  let itens = juntar([], ['a', 'b', 'a', 'b'], '1'); itens = juntar(itens, ['b', 'b', 'a', 'a'], '2'); itens = juntar(itens, caixa('a'), '3');
  assert.deepEqual(itens.map((i) => i.q), [2, 1]); assert.equal(quantasCaixas(itens), 3); assert.equal(quantasBarras(itens), 12);
  for (let i = 0; i < 20; i++) itens = juntar(itens, caixa('a'), 'x'); assert.equal(itens[1]!.q, MAX_CAIXAS);
  assert.deepEqual(conteudo(['a', 'b', 'b', null]), [{ id: 'b', n: 2 }, { id: 'a', n: 1 }]);
});
test('o total soma caixas, cupom e entrega sem perder centavo', () => {
  const itens = [{ id: '1', espacos: caixa('a'), q: 2 }], p = () => 12.9;
  assert.deepEqual(contas(itens, p, 9.9), { sub: 103.2, desconto: 0, entrega: 9.9, total: 113.1 });
  assert.deepEqual(contas(itens, p, 9.9, cupomDe(' jibbo10 ')), { sub: 103.2, desconto: 10.32, entrega: 9.9, total: 102.78 });
  assert.deepEqual(contas(itens, p, 9.9, cupomDe('ENTREGA0')), { sub: 103.2, desconto: 0, entrega: 0, total: 103.2 });
  assert.equal(contas(itens, p, null).entrega, null); assert.equal(cupomDe('NADA'), undefined); assert.equal(cupomDe(null), undefined);
});
test('na Grande São Paulo vai a van, com dia e horário; fora dela, a transportadora', () => {
  const manha = new Date('2026-12-29T12:00:00Z'), tarde = new Date('2026-12-29T18:00:00Z');
  const sp = entregaPara('01001-000', manha, nada)!; assert.equal(sp.local, true); assert.equal(sp.opcao.id, 'van'); assert.equal(sp.opcao.preco, 9.9);
  assert.equal(entregaPara('01001-000', tarde, { dia: '', metodo: 'van' })!.opcao.id, 'noite', 'depois das 14h a van de amanhã fechou');
  const rio = entregaPara('20040-002', manha, nada)!; assert.equal(rio.local, false); assert.equal(rio.opcoes.length, 2); assert.ok(rio.opcoes[1]!.preco > rio.opcoes[0]!.preco);
  assert.equal(entregaPara('0100', manha, nada), null);
  for (let r = 0; r <= 9; r++) assert.ok(entregaPara(`${r}0000000`, manha, nada)!.opcao.preco > 0);
});
test('o prazo da transportadora conta só dia útil', () => {
  assert.match(diaUtilDepois(new Date('2026-12-30T12:00:00Z'), 1), /quinta.*31/); // 1º de janeiro e o fim de semana não contam
  assert.match(diaUtilDepois(new Date('2026-12-30T12:00:00Z'), 2), /segunda.*4/); assert.match(diaUtilDepois(new Date('2026-12-30T18:00:00Z'), 1), /segunda.*4/);
});

test('cartão: bandeira, dígito trocado, vencido e só os de teste', () => {
  const hoje = new Date('2026-12-30T12:00:00'), bom = { numero: TESTE.aprova, nome: 'IARA LIMA', validade: '12/30', cvv: '123' };
  assert.equal(bandeiraDe('4242')?.id, 'visa'); assert.equal(bandeiraDe('5555')?.id, 'mastercard'); assert.equal(bandeiraDe('6362970000457013')?.id, 'elo'); assert.equal(bandeiraDe('3782')?.cvv, 4);
  assert.equal(luhn('4242424242424242'), true); assert.equal(luhn('4242424242424241'), false); assert.equal(luhn(''), false);
  assert.deepEqual(validarCartao(bom, hoje), {}); assert.deepEqual(validarCartao({ ...bom, validade: '12/26' }, hoje), {}, 'vale até o fim do mês');
  assert.ok(validarCartao({ ...bom, validade: '11/26' }, hoje).validade); assert.ok(validarCartao({ ...bom, validade: '13/30' }, hoje).validade); assert.ok(validarCartao({ ...bom, cvv: '12' }, hoje).cvv);
  assert.match(validarCartao({ ...bom, numero: '4111 1111 1111 1111' }, hoje).numero!, /teste/);
  assert.equal(recusado(TESTE.recusa), true); assert.equal(recusado(TESTE.aprova), false);
});
test('parcela só acima do mínimo', () => {
  assert.deepEqual(parcelas(60).map((p) => p.n), [1]); assert.deepEqual(parcelas(90).map((p) => p.n), [1, 2]); assert.deepEqual(parcelas(200).map((p) => p.n), [1, 2, 3]); assert.equal(parcelas(200)[2]!.valor, 66.67);
});
test('o Pix segue o formato do Banco Central e, sem chave, não cobra nada', () => {
  assert.equal(crc16('123456789'), '29B1'); // o valor de conferência publicado para este CRC
  const c = codigoPix(102.78, 'JB-7K2M9Q', { chave: 'loja@exemplo.com', nome: 'JIBBO', cidade: 'SAO PAULO' });
  assert.ok(c.startsWith('000201')); assert.ok(c.includes('0014br.gov.bcb.pix0116loja@exemplo.com')); assert.ok(c.includes('5406102.78')); assert.ok(c.includes('62120508JB7K2M9Q'));
  assert.equal(c.slice(-4), crc16(c.slice(0, -4)));
  assert.match(codigoPix(10, 'JB-222222'), /demonstracao/);
});
test('o número do pedido não tem letra que se confunde', () => { for (let i = 0; i < 200; i++) assert.match(novoNumero(), /^JB-[2-9A-HJKMNP-Z]{6}$/); });

/** Lê de volta a figura: desfaz a máscara, segue o mesmo caminho da norma e confere a correção de erro. */
function ler(m: boolean[][]) {
  const n = m.length, v = (n - 17) / 4, cel = (x: number, y: number) => (m[y]![x] ? 1 : 0);
  let f = 0; for (let i = 0; i <= 5; i++) f |= cel(8, i) << i; f |= cel(8, 7) << 6; f |= cel(8, 8) << 7; f |= cel(7, 8) << 8; for (let i = 9; i < 15; i++) f |= cel(14 - i, 8) << i;
  const mascara = Array.from({ length: 8 }, (_, i) => i).find((i) => formato(i) === f)!; assert.notEqual(mascara, undefined);
  const al = v < 2 ? [] : v < 7 ? [6, n - 7] : [6, ...{ 7: [22], 8: [24], 9: [26], 10: [28] }[v as 7], n - 7];
  const fixo = (x: number, y: number) => x === 6 || y === 6 || (x < 9 && y < 9) || (x > n - 9 && y < 9) || (x < 9 && y > n - 9) || (v >= 7 && ((y < 6 && x > n - 12) || (x < 6 && y > n - 12)))
    || al.some((a) => al.some((b) => Math.abs(x - a) < 3 && Math.abs(y - b) < 3 && !((a < 9 && b < 9) || (a < 9 && b > n - 9) || (a > n - 9 && b < 9))));
  const bits: number[] = []; let sobe = true;
  for (let d = n - 1; d > 0; d -= 2) { if (d === 6) d--; for (let i = 0; i < n; i++) for (const x of [d, d - 1]) { const y = sobe ? n - 1 - i : i; if (!fixo(x, y)) bits.push(cel(x, y) ^ (MASCARAS[mascara]!(x, y) ? 1 : 0)); } sobe = !sobe; }
  const cw = Array.from({ length: Math.floor(bits.length / 8) }, (_, i) => bits.slice(i * 8, i * 8 + 8).reduce((a, b) => a * 2 + b, 0));
  const [nb, ec] = ({ 1: [1, 10], 2: [1, 16], 3: [1, 26], 4: [2, 18], 5: [2, 24], 6: [4, 16], 7: [4, 18], 8: [4, 22], 9: [5, 22], 10: [5, 26] } as Record<number, [number, number]>)[v]!;
  const nd = cw.length - nb * ec, curto = Math.floor(nd / nb), curtos = nb - (nd % nb), bl: number[][] = Array.from({ length: nb }, () => []); let k = 0;
  for (let i = 0; i <= curto; i++) for (let b = 0; b < nb; b++) if (i < curto || b >= curtos) bl[b]!.push(cw[k++]!);
  const ecs: number[][] = Array.from({ length: nb }, () => []); for (let i = 0; i < ec; i++) for (let b = 0; b < nb; b++) ecs[b]!.push(cw[k++]!);
  bl.forEach((b, i) => assert.deepEqual(correcao(b, ec), ecs[i]));
  const d = bl.flat(), largo = v >= 10, tam = largo ? ((d[0]! & 15) << 12) | (d[1]! << 4) | (d[2]! >> 4) : ((d[0]! & 15) << 4) | (d[1]! >> 4), ini = largo ? 2 : 1;
  return new TextDecoder().decode(Uint8Array.from({ length: tam }, (_, i) => ((d[ini + i]! & 15) << 4) | (d[ini + i + 1]! >> 4)));
}
test('o QR bate com os valores publicados na norma', () => {
  assert.deepEqual(correcao([32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17], 10), [196, 35, 39, 119, 235, 215, 231, 226, 93, 23]);
  assert.equal(formato(0).toString(2).padStart(15, '0'), '101010000010010'); assert.equal(formato(5).toString(2).padStart(15, '0'), '100000011001110');
});
test('o QR lido de volta traz o mesmo texto, do menor ao maior', () => {
  for (const n of [5, 14, 26, 40, 62, 80, 100, 122, 150, 180, 213]) { const t = 'Pix é ' + 'abcdefghij0123456789'.repeat(12), s = [...t].slice(0, n).join(''); const cabe = new TextEncoder().encode(s).length <= 213 ? s : s.slice(0, 212); assert.equal(ler(qr(cabe)), cabe); }
  assert.throws(() => qr('x'.repeat(214)));
});
