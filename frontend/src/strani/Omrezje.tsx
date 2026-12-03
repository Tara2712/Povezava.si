import StranskaVrstica from "../komponente/omrezje/StranskaVrstica";
import GlavaOmrezja from "../komponente/omrezje/GlavaOmrezja";
import OrodnaVrstica from "../komponente/omrezje/OrodnaVrstica";
import PlatnoOmrezja from "../komponente/omrezje/PlatnoOmrezja";
import { PRIVZETI_NASLOV_OMREZJA } from "../podatki/omrezjeVzorec";
import "../style/omrezje.css";

function Omrezje() {
  return (
    <main className="omrezje">
      <StranskaVrstica />

      <div className="omrezje-vsebina">
        <GlavaOmrezja naslov={PRIVZETI_NASLOV_OMREZJA} />
        <OrodnaVrstica />
        <PlatnoOmrezja />
      </div>
    </main>
  );
}

export default Omrezje;
