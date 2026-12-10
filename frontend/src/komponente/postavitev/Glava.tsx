import Logotip from "./Logotip";
import NavigacijskaPovezava from "./NavigacijskaPovezava";
import PovezavaVAplikacijo from "../avtentikacija/PovezavaVAplikacijo";
import { NAVIGACIJSKE_POVEZAVE } from "../../podatki/navigacija";
import { useAvtentikacija } from "../avtentikacija/AvtentikacijaKontekst";
import "./Glava.css";
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";

function Glava() {
  const { uporabnik, nalaganje } = useAvtentikacija();
  const [odmaknjena, setOdmaknjena] = useState(false);

  useEffect(() => {
    const priSkrolu = () => setOdmaknjena(window.scrollY > 24);
    priSkrolu();
    window.addEventListener("scroll", priSkrolu, { passive: true });
    return () => window.removeEventListener("scroll", priSkrolu);
  }, []);

  return (
    <header className={`site-header-ovoj temno${odmaknjena ? " odmaknjena" : ""}`}>
      <div className="site-header">
        <Logotip ariaOznaka="Povezava.si domov" />

        <nav className="main-nav">
          {NAVIGACIJSKE_POVEZAVE.map((povezava) => (
            <NavigacijskaPovezava povezava={povezava} key={povezava.oznaka} />
          ))}
        </nav>

        {!nalaganje &&
          (uporabnik ? (
            <Link className="nav-uporabnik" to="/app" aria-label="Moj profil">
              <svg viewBox="0 0 512 512" width="26" height="26" aria-hidden="true">
                <circle cx="256" cy="148" r="107" fill="currentColor" />
                <path
                  d="M64 440C64 350 150 277 256 277C362 277 448 350 448 440a28 28 0 0 1-28 28H92a28 28 0 0 1-28-28Z"
                  fill="currentColor"
                />
              </svg>
            </Link>
          ) : (
            <PovezavaVAplikacijo className="header-cta">
              Raziščite povezave <span>↗</span>
            </PovezavaVAplikacijo>
          ))}
      </div>
    </header>
  );
}

export default Glava;