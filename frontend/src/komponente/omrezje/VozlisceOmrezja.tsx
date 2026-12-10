import type { PointerEvent } from "react";
import IkonaOseba from "../vizualizacije/IkonaOseba";
import IkonaPodjetje from "../vizualizacije/IkonaPodjetje";
import type { Vozlisce } from "../../podatki/omrezje";

interface VozlisceOmrezjaProps {
  vozlisce: Vozlisce;
  jeCilj: boolean;
  priZacetkuPovezave: (dogodek: PointerEvent<HTMLButtonElement>, id: string) => void;
  priKliku?: () => void;
  priOdstranitvi: (id: string) => void;
}

function VozlisceOmrezja({
  vozlisce,
  jeCilj,
  priZacetkuPovezave,
  priKliku,
  priOdstranitvi,
}: VozlisceOmrezjaProps) {
  const jeOseba = vozlisce.vrsta === "oseba";
  let razred = "omrezje-vozlisce";
  if (vozlisce.izvor === "uporabnik") razred += " omrezje-vozlisce-dodano";
  if (jeCilj) razred += " omrezje-vozlisce-cilj";

  return (
    <div
      className={razred}
      data-vozlisce-id={vozlisce.id}
      onClick={priKliku}
      style={{ left: `${vozlisce.x}%`, top: `${vozlisce.y}%` }}
    >
      <span className="omrezje-vozlisce-ikona">
        {jeOseba ? <IkonaOseba velikost={16} /> : <IkonaPodjetje velikost={16} />}
      </span>
      <div>
        <strong title={vozlisce.ime}>{vozlisce.ime}</strong>
        <small>{jeOseba ? "Oseba" : "Podjetje"}</small>
      </div>

      <button
        className="omrezje-vozlisce-odstrani"
        type="button"
        aria-label={`Odstrani iz grafa: ${vozlisce.ime}`}
        title="Odstrani iz grafa"
        onPointerDown={(dogodek) => dogodek.stopPropagation()}
        onClick={(dogodek) => {
          dogodek.stopPropagation();
          priOdstranitvi(vozlisce.id);
        }}
      >
        ×
      </button>

      <button
        className="omrezje-vozlisce-puscica"
        type="button"
        aria-label={`Povleci povezavo iz: ${vozlisce.ime}`}
        title="Povleci do drugega elementa"
        onPointerDown={(dogodek) => priZacetkuPovezave(dogodek, vozlisce.id)}
      >
        →
      </button>
    </div>
  );
}

export default VozlisceOmrezja;