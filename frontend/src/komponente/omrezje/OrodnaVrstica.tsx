import { useState } from "react";
import IskalnikSubjektov from "./IskalnikSubjektov";
import DodajOsebo from "./DodajOsebo";
import DodajPodjetje from "./DodajPodjetje";
import { isciPodjetja, isciOsebe } from "../../storitve/omrezje";
import type { RezultatIskanja } from "../../storitve/omrezje";
import "./OrodnaVrstica.css";

interface OrodnaVrsticaProps {
  dodaniId: string[];
  priIzbiri: (rezultat: RezultatIskanja) => void;
  pripenjanje: boolean;
  priPreklopuPripenjanja: () => void;
}

function OrodnaVrstica({
  dodaniId,
  priIzbiri,
  pripenjanje,
  priPreklopuPripenjanja,
}: OrodnaVrsticaProps) {
  const [dodajanjeOsebe, setDodajanjeOsebe] = useState<string | null>(null);
  const [dodajanjePodjetja, setDodajanjePodjetja] = useState<string | null>(null);

  return (
    <div className="omrezje-orodja">
      <IskalnikSubjektov
        placeholder="Podjetje ali matična št."
        ariaOznaka="Iskanje podjetja po imenu ali matični številki"
        iskanje={isciPodjetja}
        dodaniId={dodaniId}
        priIzbiri={priIzbiri}
        dodajanje={{
          naslov: "Ni zadetkov? Dodaj organizacijo",
          podnaslov: "Vnesite podjetje, ki ga še ni v bazi",
          priKliku: setDodajanjePodjetja,
        }}
      />

      <IskalnikSubjektov
        placeholder="Oseba"
        ariaOznaka="Iskanje osebe"
        iskanje={isciOsebe}
        dodaniId={dodaniId}
        priIzbiri={priIzbiri}
        dodajanje={{
          naslov: "Ni zadetkov? Dodaj novo osebo",
          podnaslov: "Vnesite osebo, ki je še ni v bazi",
          priKliku: setDodajanjeOsebe,
        }}
      />

      <button
        className="button-primary omrezje-gumb"
        type="button"
        aria-pressed={pripenjanje}
        onClick={priPreklopuPripenjanja}
      >
        {pripenjanje ? "Prekliči" : "+ Opomba"}
      </button>

      {dodajanjePodjetja !== null && (
        <DodajPodjetje
          zacetniNiz={dodajanjePodjetja}
          priZapiranju={() => setDodajanjePodjetja(null)}
          priDodano={(podjetje) => {
            priIzbiri(podjetje);
            setDodajanjePodjetja(null);
          }}
        />
      )}

      {dodajanjeOsebe !== null && (
        <DodajOsebo
          zacetniNiz={dodajanjeOsebe}
          priZapiranju={() => setDodajanjeOsebe(null)}
          priDodani={(oseba) => {
            priIzbiri(oseba);
            setDodajanjeOsebe(null);
          }}
        />
      )}
    </div>
  );
}

export default OrodnaVrstica;
