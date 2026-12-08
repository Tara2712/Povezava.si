import IskalnikSubjektov from "./IskalnikSubjektov";
import { isciPodjetja, isciPolitike } from "../../storitve/omrezje";
import type { RezultatIskanja } from "../../storitve/omrezje";
import "./OrodnaVrstica.css";

interface OrodnaVrsticaProps {
  dodaniId: string[];
  priIzbiri: (rezultat: RezultatIskanja) => void;
}

function OrodnaVrstica({ dodaniId, priIzbiri }: OrodnaVrsticaProps) {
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
        iskanje={isciPolitike}
        dodaniId={dodaniId}
        priIzbiri={priIzbiri}
      />

      <button className="button-primary omrezje-gumb" type="button">
        + Opomba
      </button>
    </div>
  );
}

export default OrodnaVrstica;
