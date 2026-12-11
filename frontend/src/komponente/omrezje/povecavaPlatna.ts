export const NAJMANJSA_POVECAVA = 0.5;
export const NAJVECJA_POVECAVA = 2;

export function omejiPovecavo(vrednost: number): number {
  const zaokrozena = Math.round(vrednost * 100) / 100;
  return Math.min(Math.max(zaokrozena, NAJMANJSA_POVECAVA), NAJVECJA_POVECAVA);
}
