export interface PostavkaMenija {
  pot: string;
  oznaka: string;
}

export const STRANSKI_MENI: PostavkaMenija[] = [
  { pot: "/", oznaka: "Domov" },
  { pot: "/omrezje", oznaka: "Omrežje" },
  { pot: "/app", oznaka: "Profil" },
];
