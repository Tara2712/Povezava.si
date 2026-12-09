import IskalnikSubjektov from "./IskalnikSubjektov";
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
  return (
    <div className="omrezje-orodja">
      <IskalnikSubjektov
        placeholder="Podjetje"
        ariaOznaka="Iskanje podjetja"
        iskanje={isciPodjetja}
        dodaniId={dodaniId}
        priIzbiri={priIzbiri}
      />

      <IskalnikSubjektov
        placeholder="Oseba"
        ariaOznaka="Iskanje osebe"
        iskanje={isciOsebe}
        dodaniId={dodaniId}
        priIzbiri={priIzbiri}
      />

      <button
        className="button-primary omrezje-gumb"
        type="button"
        aria-pressed={pripenjanje}
        onClick={priPreklopuPripenjanja}
      >
        {pripenjanje ? "Prekliči" : "+ Opomba"}
      </button>
    </div>
  );
}

export default OrodnaVrstica;
