/* Os campos do pedido: como cada um se escreve (máscaras) e o que ele precisa ter (validação). Sem tela, para os testes. */
export const so = (v: string) => v.replace(/\D/g, '');

/* ---------- máscaras ---------- */
export const mascaraCpf = (v: string) => so(v).slice(0, 11).replace(/(\d{3})(?=\d)/, '$1.').replace(/(\.\d{3})(?=\d)/, '$1.').replace(/(\.\d{3}\.\d{3})(?=\d)/, '$1-');
export const mascaraCep = (v: string) => so(v).slice(0, 8).replace(/(\d{5})(?=\d)/, '$1-');
export const mascaraTelefone = (v: string) => {
  // quem cola com o +55 não perde os últimos números
  const d = so(v).replace(/^55(?=\d{10,11}$)/, '').slice(0, 11);
  if (d.length <= 2) return d && `(${d}`;
  const meio = d.length > 10 ? 7 : 6;
  return `(${d.slice(0, 2)}) ${d.slice(2, meio)}${d.length > meio ? `-${d.slice(meio)}` : ''}`;
};
export const mascaraValidade = (v: string) => so(/^[2-9]/.test(v) ? `0${v}` : v).slice(0, 4).replace(/(\d{2})(?=\d)/, '$1/');
export const mascaraDinheiro = (v: string) => { const d = so(v).slice(0, 7); return d && `R$ ${(Number(d) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`; };
export const dinheiroDe = (v: string) => Number(so(v)) / 100;

/** Onde o cursor fica depois da máscara: logo após os mesmos `n` números de antes. */
export function posicao(v: string, n: number) {
  let i = 0;
  for (let vistos = 0; i < v.length && vistos < n; i++) if (/\d/.test(v[i]!)) vistos++;
  return i;
}

/* ---------- quem compra ---------- */
export function cpfValido(v: string) {
  const d = so(v);
  if (d.length !== 11 || /^(\d)\1+$/.test(d)) return false;
  const digito = (n: number) => { let s = 0; for (let i = 0; i < n; i++) s += +d[i]! * (n + 1 - i); return ((s * 10) % 11) % 10; };
  return digito(9) === +d[9]! && digito(10) === +d[10]!;
}
/** Os códigos de área que existem no Brasil. */
const DDDS = new Set('11 12 13 14 15 16 17 18 19 21 22 24 27 28 31 32 33 34 35 37 38 41 42 43 44 45 46 47 48 49 51 53 54 55 61 62 63 64 65 66 67 68 69 71 73 74 75 77 79 81 82 83 84 85 86 87 88 89 91 92 93 94 95 96 97 98 99'.split(' '));

export type Dados = { nome: string; email: string; telefone: string; cpf: string };
export type Erros<T> = Partial<Record<keyof T, string>>;
export const semDados: Dados = { nome: '', email: '', telefone: '', cpf: '' };

export function validarDados(d: Dados): Erros<Dados> {
  const e: Erros<Dados> = {}, tel = so(d.telefone);
  if (!/\S{2,}\s+\S+/.test(d.nome.trim())) e.nome = 'Escreva nome e sobrenome.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email.trim())) e.email = d.email.trim() ? 'Confira o e-mail, parece incompleto.' : 'Escreva o seu e-mail.';
  if (tel.length < 10) e.telefone = 'Escreva o DDD e o número.';
  else if (!DDDS.has(tel.slice(0, 2))) e.telefone = `O DDD ${tel.slice(0, 2)} não existe.`;
  else if (tel.length === 11 && tel[2] !== '9') e.telefone = 'Celular começa com 9 depois do DDD.';
  if (!cpfValido(d.cpf)) e.cpf = so(d.cpf).length < 11 ? 'O CPF tem 11 números.' : 'Confira o CPF, algum número está trocado.';
  return e;
}

/* ---------- para onde vai ---------- */
export const UFS = 'AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO'.split(' ');
/** O primeiro número do CEP diz de que estados ele pode ser. */
const UFS_DO_CEP = ['SP', 'SP', 'RJ ES', 'MG', 'BA SE', 'PE AL PB RN', 'CE PI MA PA AP AM RR AC', 'DF GO TO MT MS RO', 'PR SC', 'RS'];
export type Endereco = { id: string; apelido: string; cep: string; rua: string; numero: string; semNumero: boolean; complemento: string; bairro: string; cidade: string; uf: string; referencia: string };
export const semEndereco: Endereco = { id: '', apelido: 'Casa', cep: '', rua: '', numero: '', semNumero: false, complemento: '', bairro: '', cidade: '', uf: '', referencia: '' };

export function validarEndereco(a: Endereco): Erros<Endereco> {
  const e: Erros<Endereco> = {};
  if (so(a.cep).length !== 8) e.cep = 'O CEP tem 8 números.';
  if (a.rua.trim().length < 3) e.rua = 'Escreva a rua ou avenida.';
  if (!a.semNumero && !a.numero.trim()) e.numero = 'Falta o número.';
  if (a.bairro.trim().length < 2) e.bairro = 'Escreva o bairro.';
  if (a.cidade.trim().length < 2) e.cidade = 'Escreva a cidade.';
  if (!UFS.includes(a.uf)) e.uf = 'Escolha.';
  // o frete sai do CEP: ele e o estado precisam falar do mesmo lugar
  else if (!e.cep && !UFS_DO_CEP[+a.cep[0]!]!.split(' ').includes(a.uf)) e.cep = `Este CEP não é de ${a.uf}.`;
  return e;
}
export const linhasDoEndereco = (a: Endereco) => [
  `${a.rua}, ${a.semNumero ? 's/n' : a.numero}${a.complemento.trim() ? `, ${a.complemento.trim()}` : ''}`,
  `${a.bairro}, ${a.cidade}, ${a.uf}`,
  `CEP ${a.cep}`,
];

/** Dados inventados, para testar sem digitar os de ninguém. O CEP é o da Praça da Sé. */
export const EXEMPLO = {
  dados: { nome: 'Iara Lima', email: 'iara@exemplo.com', telefone: '(11) 90000-0000', cpf: '111.444.777-35' } satisfies Dados,
  endereco: { ...semEndereco, cep: '01001-000', rua: 'Praça da Sé', numero: '100', complemento: 'Apto 52', bairro: 'Sé', cidade: 'São Paulo', uf: 'SP', referencia: 'Portão azul' } satisfies Endereco,
};
