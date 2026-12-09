import { Link } from "react-router-dom";
import IkonaOseba from "../vizualizacije/IkonaOseba";
import IkonaPisalo from "../vizualizacije/IkonaPisalo";
import "./GlavaOmrezja.css";

export type StanjeShranjevanja = "mirovanje" | "shranjujem" | "shranjeno" | "napaka";

interface GlavaOmrezjaProps {
  naslov: string;
  priSpremembiNaslova: (naslov: string) => void;
  priShranjevanju: () => void;
  stanje: StanjeShranjevanja;
  sporocilo: string;
}

function GlavaOmrezja({
  naslov,
  priSpremembiNaslova,
  priShranjevanju,
  stanje,
  sporocilo,
}: GlavaOmrezjaProps) {
  return (
    <div className="omrezje-glava">
      <label className="omrezje-naslov-vrstica" title="Kliknite za spremembo naslova">
        <span className="omrezje-naslov-ikona">
          <IkonaPisalo />
        </span>
        <span className="omrezje-naslov-okvir" data-vrednost={naslov || "Naslov omrežja"}>
          <input
            className="omrezje-naslov"
            value={naslov}
            maxLength={120}
            placeholder="Naslov omrežja"
            aria-label="Naslov omrežja"
            onChange={(e) => priSpremembiNaslova(e.target.value)}
          />
        </span>
      </label>

      <div className="omrezje-glava-desno">
        {sporocilo && (
          <span
            className={stanje === "napaka" ? "omrezje-stanje napaka" : "omrezje-stanje"}
            role="status"
          >
            {sporocilo}
          </span>
        )}

        <button
          className="button-primary omrezje-gumb"
          type="button"
          disabled={stanje === "shranjujem"}
          onClick={priShranjevanju}
        >
          {stanje === "shranjujem" ? "Shranjujem ..." : "Shrani"}
        </button>

        <Link className="nav-uporabnik" to="/app" aria-label="Moj profil">
          <IkonaOseba velikost={26} />
        </Link>
      </div>
    </div>
  );
}

export default GlavaOmrezja;
