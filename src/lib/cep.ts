import { so } from './formulario.ts';

export type Achado = { rua: string; bairro: string; cidade: string; uf: string };
/** Busca a rua pelo CEP no ViaCEP, um serviço público e gratuito. Só o CEP sai daqui. `null`: o CEP não existe. Se a rede falhar, a promessa falha e a pessoa escreve à mão. */
export async function buscarCep(cep: string, sinal?: AbortSignal): Promise<Achado | null> {
  const prazo = AbortSignal.timeout(6000);
  const r = await fetch(`https://viacep.com.br/ws/${so(cep)}/json/`, { signal: sinal ? AbortSignal.any([sinal, prazo]) : prazo });
  if (!r.ok) throw new Error(`CEP ${r.status}`);
  const d = (await r.json()) as { erro?: unknown; logradouro?: string; bairro?: string; localidade?: string; uf?: string };
  return d.erro ? null : { rua: d.logradouro ?? '', bairro: d.bairro ?? '', cidade: d.localidade ?? '', uf: d.uf ?? '' };
}
