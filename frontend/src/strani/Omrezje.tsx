import { useState } from "react";
import StranskaVrstica from "../komponente/omrezje/StranskaVrstica";
import GlavaOmrezja from "../komponente/omrezje/GlavaOmrezja";
import OrodnaVrstica from "../komponente/omrezje/OrodnaVrstica";
import PlatnoOmrezja from "../komponente/omrezje/PlatnoOmrezja";
import { PRIVZETI_NASLOV_OMREZJA } from "../podatki/omrezje";
import type { Vozlisce } from "../podatki/omrezje";
import type { RezultatIskanja } from "../storitve/omrezje";
import "../style/Omrezje.css";

const STOLPCI_X = [22, 50, 78];
const VRSTICE_Y = [24, 52, 78];
function izracunajPolozaj(indeks: number) {
  const zamik = Math.floor(indeks / 9) * 4;

  return {
    x: Math.min(STOLPCI_X[indeks % 3] + zamik, 92),
    y: Math.min(VRSTICE_Y[Math.floor(indeks / 3) % 3] + zamik, 92),
  };
}

function Omrezje() {
  const [vozlisca, setVozlisca] = useState<Vozlisce[]>([]);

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
        <PlatnoOmrezja vozlisca={vozlisca} />
      </div>
    </main>
  );
}

export default Omrezje;
