import Logotip from "./Logotip";
import { Link } from "react-router-dom";
import NavigacijskaPovezava from "./NavigacijskaPovezava";
import PovezavaVAplikacijo from "../avtentikacija/PovezavaVAplikacijo";
import { NAVIGACIJSKE_POVEZAVE } from "../../podatki/navigacija";
import "./Noga.css";

function Noga() {
  return (
    <footer className="site-footer temno">
      <div className="section-container footer-top">
        <Logotip dodatenRazred="footer-brand" />

        <p>
          Povezujemo javno dostopne podatke
          <br />
          v razumljivo celoto.
        </p>

        <nav className="footer-nav">
          {NAVIGACIJSKE_POVEZAVE.map((povezava) => (
            <NavigacijskaPovezava povezava={povezava} key={povezava.oznaka} />
          ))}
        </nav>

        <Link className="footer-app-link" to="/javna-omrezja">
          Raziščite povezave ↗
        </Link>      </div>

      <div className="section-container footer-velik" aria-hidden="true">
        povezava.si
      </div>

      <div className="section-container footer-bottom">
        <span>© {new Date().getFullYear()} Povezava.si</span>
        <span>Projekt za preglednejše raziskovanje javnih podatkov.</span>
      </div>
    </footer>
  );
}

export default Noga;
