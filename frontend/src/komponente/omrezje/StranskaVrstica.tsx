import { NavLink } from "react-router-dom";
import Logotip from "../postavitev/Logotip";
import { STRANSKI_MENI } from "../../podatki/stranskiMeni";
import "./StranskaVrstica.css";

function StranskaVrstica() {
  return (
    <aside className="omrezje-stranska">
      <Logotip href="/" ariaOznaka="Povezava.si domov" />

      <nav className="omrezje-stranska-navigacija" aria-label="Meni">
        {STRANSKI_MENI.map((postavka) => (
          <NavLink
            key={postavka.pot}
            to={postavka.pot}
            end
            className={({ isActive }) => (isActive ? "aktivna" : undefined)}
          >
            {postavka.oznaka}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}

export default StranskaVrstica;
