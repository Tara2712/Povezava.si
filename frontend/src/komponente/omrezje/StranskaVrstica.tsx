import { Link, NavLink, useLocation } from "react-router-dom";
import { useAvtentikacija } from "../avtentikacija/AvtentikacijaKontekst";
import Logotip from "../postavitev/Logotip";
import { STRANSKI_MENI } from "../../podatki/stranskiMeni";
import "./StranskaVrstica.css";

function StranskaVrstica() {
  const { uporabnik, nalaganje } = useAvtentikacija();
  const lokacija = useLocation();
  const jeGost = !nalaganje && !uporabnik;
  const postavke = jeGost ? STRANSKI_MENI.filter((p) => p.javno) : STRANSKI_MENI;
  const povratek = { od: lokacija.pathname };

  return (
    <aside className="omrezje-stranska">
      <Logotip href="/" ariaOznaka="Povezava.si domov" />

      <nav className="omrezje-stranska-navigacija" aria-label="Meni">
        {postavke.map((postavka) => (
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

      {jeGost && (
        <div className="omrezje-stranska-gost">
          <p>Prijavite se, da ustvarite svoja omrežja.</p>
          <Link className="omrezje-stranska-prijava" to="/prijava" state={povratek}>
            Prijava
          </Link>
          <Link className="omrezje-stranska-registracija" to="/registracija" state={povratek}>
            Registracija
          </Link>
        </div>
      )}
    </aside>
  );
}

export default StranskaVrstica;
