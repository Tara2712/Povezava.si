export interface PostavkaMenija {
  pot: string;
  oznaka: string;
}

export const STRANSKI_MENI: PostavkaMenija[] = [
  { pot: "/", oznaka: "Domov" },
  { pot: "/omrezje", oznaka: "Dodaj omrežje" },
  { pot: "/javna-omrezja", oznaka: "Omrežja" },
  { pot: "/profil", oznaka: "Profil" },
];
