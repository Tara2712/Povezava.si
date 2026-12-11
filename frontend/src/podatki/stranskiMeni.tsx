export interface PostavkaMenija {
  pot: string;
  oznaka: string;
  javno?: boolean;
}

export const STRANSKI_MENI: PostavkaMenija[] = [
  { pot: "/", oznaka: "Domov", javno: true },
  { pot: "/omrezje", oznaka: "Dodaj omrežje" },
  { pot: "/javna-omrezja", oznaka: "Omrežja", javno: true },
  { pot: "/profil", oznaka: "Profil" },
];
