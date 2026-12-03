import { Link } from "react-router-dom";
import IkonaOseba from "../vizualizacije/IkonaOseba";
import "./GlavaOmrezja.css";

interface GlavaOmrezjaProps {
  naslov: string;
}

function GlavaOmrezja({ naslov }: GlavaOmrezjaProps) {
  return (
    <div className="omrezje-glava">
      <h1>{naslov}</h1>

      <Link className="nav-uporabnik" to="/app" aria-label="Moj profil">
        <IkonaOseba velikost={26} />
      </Link>
    </div>
  );
}

export default GlavaOmrezja;
