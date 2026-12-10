import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { onAuthStateChanged } from "firebase/auth";
import type { User } from "firebase/auth";
import { avtentikacija } from "../../firebase";
import { AvtentikacijaKontekst } from "./AvtentikacijaKontekst";

interface AvtentikacijaPonudnikProps {
  children: ReactNode;
}

function AvtentikacijaPonudnik({ children }: AvtentikacijaPonudnikProps) {
  const [uporabnik, setUporabnik] = useState<User | null>(null);
  const [nalaganje, setNalaganje] = useState(true);
  const [, setRazlicica] = useState(0);

  useEffect(() => {
    const odjaviSe = onAuthStateChanged(avtentikacija, (trenutni) => {
      setUporabnik(trenutni);
      setNalaganje(false);
    });
    return odjaviSe;
  }, []);

  const osveziUporabnika = useCallback(async () => {
    await avtentikacija.currentUser?.reload();
    setUporabnik(avtentikacija.currentUser);
    setRazlicica((v) => v + 1);
  }, []);

  return (
    <AvtentikacijaKontekst.Provider value={{ uporabnik, nalaganje, osveziUporabnika }}>
      {children}
    </AvtentikacijaKontekst.Provider>
  );
}

export default AvtentikacijaPonudnik;
