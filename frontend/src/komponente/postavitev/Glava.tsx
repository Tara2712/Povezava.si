import Logotip from "./Logotip";
import NavigacijskaPovezava from "./NavigacijskaPovezava";
import PovezavaVAplikacijo from "../avtentikacija/PovezavaVAplikacijo";
import UporabniskiMeni from "../profil/UporabniskiMeni";
import { NAVIGACIJSKE_POVEZAVE } from "../../podatki/navigacija";
import { useAvtentikacija } from "../avtentikacija/AvtentikacijaKontekst";
import "./Glava.css";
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
            <UporabniskiMeni />
          ) : (
            <PovezavaVAplikacijo className="header-cta" gostPot="/javna-omrezja">
              Raziščite povezave <span>↗</span>
            </PovezavaVAplikacijo>
          ))}
      </div>
    </header>
  );
}

export default Glava;