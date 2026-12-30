/*
 * A conta de proteína por dia, em gramas por quilo de peso.
 * 0,8 g/kg é a recomendação geral para adultos; quem treina costuma ficar entre 1,2 e 2,0 g/kg.
 * É uma estimativa para adultos saudáveis, não uma prescrição.
 */
export const ROTINAS = [
  { id: 'leve', nome: 'Quase nenhum', de: 0.8, ate: 1 },
  { id: 'media', nome: 'Até 3', de: 1.2, ate: 1.6 },
  { id: 'forte', nome: '4 ou mais', de: 1.6, ate: 2 },
] as const;
export type Rotina = (typeof ROTINAS)[number]['id'];
export const PESO = { min: 40, max: 140 } as const;

/** Faixa de gramas por dia, e quanto dela uma barra cobre (em %, pelo meio da faixa). */
export function proteinaPorDia(peso: number, rotina: Rotina, porBarra = 20) {
  const p = Math.min(PESO.max, Math.max(PESO.min, peso)), r = ROTINAS.find((x) => x.id === rotina)!;
  const de = Math.round(p * r.de), ate = Math.round(p * r.ate);
  return { de, ate, cobre: Math.round((porBarra / ((de + ate) / 2)) * 100) };
}

/** Valores diários de referência da Anvisa (IN 75/2020), para uma dieta de 2.000 kcal. */
export const VD = { kcal: 2000, carbo: 300, proteina: 50, gordura: 65, fibra: 25, sodio: 2000 } as const;
export const porcentoVD = (campo: keyof typeof VD, v: number) => Math.round((v / VD[campo]) * 100);
