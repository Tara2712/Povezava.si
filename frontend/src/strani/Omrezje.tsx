import { useCallback, useState } from "react";
import StranskaVrstica from "../komponente/omrezje/StranskaVrstica";
import GlavaOmrezja from "../komponente/omrezje/GlavaOmrezja";
import OrodnaVrstica from "../komponente/omrezje/OrodnaVrstica";
import PlatnoOmrezja from "../komponente/omrezje/PlatnoOmrezja";
import { PRIVZETI_NASLOV_OMREZJA } from "../podatki/omrezje";
import type { PovezavaOmrezja, Vozlisce } from "../podatki/omrezje";
import type { RezultatIskanja } from "../storitve/omrezje";
import "../style/Omrezje.css";

const STOLPCI_X = [22, 50, 78];
const VRSTICE_Y = [
  [26, 62, 26],
  [78, 40, 78],
  [52, 82, 52],
];

function izracunajPolozaj(indeks: number) {
  const zamik = Math.floor(indeks / 9) * 4;
  const stolpec = indeks % 3;
  const vrstica = Math.floor(indeks / 3) % 3;

  return {
    x: Math.min(STOLPCI_X[stolpec] + zamik, 92),
    y: Math.min(VRSTICE_Y[vrstica][stolpec] + zamik, 92),
  };
}

function Omrezje() {
  const [vozlisca, setVozlisca] = useState<Vozlisce[]>([]);
  const [povezave, setPovezave] = useState<PovezavaOmrezja[]>([]);

  const dodajPovezavo = useCallback(
    (izId: string, vId: string): string | null => {
      const jeDvojnik = povezave.some(
        (p) =>
          (p.izVozliscaId === izId && p.vVozlisceId === vId) ||
          (p.izVozliscaId === vId && p.vVozlisceId === izId),
      );
      if (izId === vId || jeDvojnik) return null;

      const id = crypto.randomUUID();
      setPovezave((prejsnje) => [
        ...prejsnje,
        { id, izVozliscaId: izId, vVozlisceId: vId, oznaka: "" },
      ]);
      return id;
    },
    [povezave],
  );

  function nastaviOznako(povezavaId: string, oznaka: string) {
    setPovezave((prejsnje) =>
      prejsnje.map((p) => (p.id === povezavaId ? { ...p, oznaka } : p)),
    );
  }

  function izbrisiPovezavo(povezavaId: string) {
    setPovezave((prejsnje) => prejsnje.filter((p) => p.id !== povezavaId));
  }

  function dodajVozlisce(rezultat: RezultatIskanja) {
    setVozlisca((prejsnja) => {
      if (prejsnja.some((vozlisce) => vozlisce.id === rezultat.id)) return prejsnja;

      return [
        ...prejsnja,
        {
          id: rezultat.id,
          ime: rezultat.ime,
          vrsta: rezultat.vrsta,
          izvor: "baza",
          ...izracunajPolozaj(prejsnja.length),
        },
      ];
    });
  }

  return (
    <main className="omrezje">
      <StranskaVrstica />

      <div className="omrezje-vsebina">
        <GlavaOmrezja naslov={PRIVZETI_NASLOV_OMREZJA} />
        <OrodnaVrstica
          dodaniId={vozlisca.map((vozlisce) => vozlisce.id)}
          priIzbiri={dodajVozlisce}
        />
        <PlatnoOmrezja
          vozlisca={vozlisca}
          povezave={povezave}
          priPovezavi={dodajPovezavo}
          priOznaki={nastaviOznako}
          priBrisanjuPovezave={izbrisiPovezavo}
        />
      </div>
    </main>
  );
}

export default Omrezje;
