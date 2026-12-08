import IkonaOseba from "../vizualizacije/IkonaOseba";
import IkonaPodjetje from "../vizualizacije/IkonaPodjetje";
import type { Vozlisce } from "../../podatki/omrezje";

interface VozlisceOmrezjaProps {
  vozlisce: Vozlisce;
}

function VozlisceOmrezja({ vozlisce }: VozlisceOmrezjaProps) {
  const jeOseba = vozlisce.vrsta === "oseba";
  const razred =
    vozlisce.izvor === "uporabnik"
      ? "omrezje-vozlisce omrezje-vozlisce-dodano"
      : "omrezje-vozlisce";

  return (
    <div className={razred} style={{ left: `${vozlisce.x}%`, top: `${vozlisce.y}%` }}>
      <span className="omrezje-vozlisce-ikona">
        {jeOseba ? <IkonaOseba velikost={16} /> : <IkonaPodjetje velikost={16} />}
      </span>
      <div>
        <strong title={vozlisce.ime}>{vozlisce.ime}</strong>
        <small>{jeOseba ? "Oseba" : "Podjetje"}</small>
      </div>
    </div>
  );
}

export default VozlisceOmrezja;
