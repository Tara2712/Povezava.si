import { useState } from "react";
import VozlisceOmrezja from "./VozlisceOmrezja";
import Legenda from "./Legenda";
import ZapiskiOmrezja from "./ZapiskiOmrezja";
import {
  VZORCNA_VOZLISCA,
  VZORCNE_OPOMBE,
  VZORCNE_POVEZAVE,
} from "../../podatki/omrezjeVzorec";
import "./PlatnoOmrezja.css";

function PlatnoOmrezja() {
  const [jeJavno, setJeJavno] = useState(false);

  function najdiVozlisce(id: string) {
    return VZORCNA_VOZLISCA.find((vozlisce) => vozlisce.id === id);
  }

  return (
    <section className="omrezje-platno">
      <div className="omrezje-vidnost">
        <span className={jeJavno ? undefined : "aktivno"}>Zasebno</span>
        <button
          className="omrezje-preklop"
          type="button"
          role="switch"
          aria-checked={jeJavno}
          aria-label="Omrežje je javno"
          onClick={() => setJeJavno((prejsnje) => !prejsnje)}
        >
          <span />
        </button>
        <span className={jeJavno ? "aktivno" : undefined}>Javno</span>
      </div>

      <div className="omrezje-graf" aria-label="Graf omrežja">
        <svg
          className="omrezje-povezave"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {VZORCNE_POVEZAVE.map((povezava) => {
            const izVozlisca = najdiVozlisce(povezava.izVozliscaId);
            const vVozlisce = najdiVozlisce(povezava.vVozlisceId);
            if (!izVozlisca || !vVozlisce) return null;

            return (
              <line
                key={povezava.id}
                x1={izVozlisca.x}
                y1={izVozlisca.y}
                x2={vVozlisce.x}
                y2={vVozlisce.y}
                vectorEffect="non-scaling-stroke"
              />
            );
          })}

          {VZORCNE_OPOMBE.map((opomba) => {
            const vozlisce = najdiVozlisce(opomba.vozlisceId);
            if (!vozlisce) return null;

            return (
              <line
                className="omrezje-povezava-opomba"
                key={opomba.id}
                x1={vozlisce.x}
                y1={vozlisce.y}
                x2={opomba.x}
                y2={opomba.y}
                vectorEffect="non-scaling-stroke"
              />
            );
          })}
        </svg>

        {VZORCNE_OPOMBE.map((opomba) => (
          <div
            className="omrezje-opomba"
            key={opomba.id}
            style={{ left: `${opomba.x}%`, top: `${opomba.y}%` }}
          >
            {opomba.besedilo}
          </div>
        ))}

        {VZORCNA_VOZLISCA.map((vozlisce) => (
          <VozlisceOmrezja key={vozlisce.id} vozlisce={vozlisce} />
        ))}
      </div>

      <div className="omrezje-spodaj">
        <Legenda />
        <ZapiskiOmrezja />
      </div>
    </section>
  );
}

export default PlatnoOmrezja;
