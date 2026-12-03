import IkonaIskanje from "../vizualizacije/IkonaIskanje";
import "./OrodnaVrstica.css";

function OrodnaVrstica() {
  return (
    <div className="omrezje-orodja">
      <label className="omrezje-iskanje">
        <IkonaIskanje />
        <input type="search" placeholder="Podjetje" aria-label="Iskanje podjetja" />
      </label>

      <label className="omrezje-iskanje">
        <IkonaIskanje />
        <input type="search" placeholder="Oseba" aria-label="Iskanje osebe" />
      </label>

      <button className="button-primary omrezje-gumb" type="button">
        + Opomba
      </button>
    </div>
  );
}

export default OrodnaVrstica;
