import type { BarvaElementa } from "../../podatki/omrezje";

export type BarvaFiltra = BarvaElementa | "brez";
export type VrstaFiltra = "podjetje" | "oseba" | "opomba";

export interface FilterPlatna {
  barve: BarvaFiltra[];
  vrste: VrstaFiltra[];
}

export const PRAZEN_FILTER: FilterPlatna = { barve: [], vrste: [] };

export const VRSTE_FILTRA: { vrednost: VrstaFiltra; oznaka: string }[] = [
  { vrednost: "podjetje", oznaka: "Podjetja" },
  { vrednost: "oseba", oznaka: "Osebe" },
  { vrednost: "opomba", oznaka: "Opombe" },
];

export function steviloIzbir(filter: FilterPlatna): number {
  return filter.barve.length + filter.vrste.length;
}

export function ustrezaFiltru(
  filter: FilterPlatna,
  vrsta: VrstaFiltra,
  barva: BarvaElementa | undefined,
): boolean {
  const ustrezaBarva = filter.barve.length === 0 || filter.barve.includes(barva ?? "brez");
  const ustrezaVrsta = filter.vrste.length === 0 || filter.vrste.includes(vrsta);
  return ustrezaBarva && ustrezaVrsta;
}

export function razredBarve(barva: BarvaElementa | undefined): string {
  return barva ? ` barva-${barva}` : "";
}
