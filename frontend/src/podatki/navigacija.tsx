export interface NavigacijskaPovezava {
  oznaka: string;
  href?: string;
  vAplikacijo?: boolean;
}

export const NAVIGACIJSKE_POVEZAVE: NavigacijskaPovezava[] = [
  { href: "#prednosti", oznaka: "Prednosti" },
  { href: "#platforma", oznaka: "Platforma" },
  { vAplikacijo: true, oznaka: "Ustvari povezavo" },
  { href: "/javna-omrezja", oznaka: "Poišči povezavo" },
];
