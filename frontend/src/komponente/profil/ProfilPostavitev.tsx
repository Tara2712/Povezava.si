import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import StranskaVrstica from "../omrezje/StranskaVrstica";
import UporabniskiMeni from "./UporabniskiMeni";
import "../../style/Omrezje.css";
import "./Profil.css";

interface ProfilPostavitevProps {
  naslov: string;
  nazaj?: { pot: string; oznaka: string };
  siroko?: boolean;
  children: ReactNode;
}

function ProfilPostavitev({ naslov, nazaj, siroko = false, children }: ProfilPostavitevProps) {
  return (
    <main className="omrezje">
      <StranskaVrstica />

      <div className={`omrezje-vsebina profil-vsebina${siroko ? " profil-vsebina-siroka" : ""}`}>
        <header className="profil-glava">
          <div>
            <h1>{naslov}</h1>
            {nazaj && (
              <Link className="profil-nazaj" to={nazaj.pot}>
                <span aria-hidden="true">←</span> {nazaj.oznaka}
              </Link>
            )}
          </div>
          <UporabniskiMeni />
        </header>

        {children}
      </div>
    </main>
  );
}

export default ProfilPostavitev;
