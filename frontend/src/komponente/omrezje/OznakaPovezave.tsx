import { useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import "./OznakaPovezave.css";

interface OznakaPovezaveProps {
  oznaka: string;
  x: number;
  y: number;
  urejanje: boolean;
  priZacetkuUrejanja: () => void;
  priShranitvi: (besedilo: string) => void;
  priPreklicu: () => void;
  priBrisanju: () => void;
  zbledelo?: boolean;
}

interface UrejevalnikProps {
  zacetnoBesedilo: string;
  priShranitvi: (besedilo: string) => void;
  priPreklicu: () => void;
}

function Urejevalnik({ zacetnoBesedilo, priShranitvi, priPreklicu }: UrejevalnikProps) {
  const [vnos, setVnos] = useState(zacetnoBesedilo);
  const jeKonec = useRef(false);

  function shrani() {
    if (jeKonec.current) return;
    jeKonec.current = true;
    priShranitvi(vnos.trim());
  }

  function tipka(dogodek: KeyboardEvent<HTMLInputElement>) {
    if (dogodek.key === "Enter") shrani();
    if (dogodek.key === "Escape") {
      jeKonec.current = true;
      priPreklicu();
    }
  }

  return (
    <input
      className="omrezje-oznaka-vnos"
      value={vnos}
      maxLength={60}
      placeholder="Opis povezave"
      aria-label="Opis povezave"
      autoFocus
      onChange={(e) => setVnos(e.target.value)}
      onKeyDown={tipka}
      onBlur={shrani}
    />
  );
}

function OznakaPovezave({
  oznaka,
  x,
  y,
  urejanje,
  priZacetkuUrejanja,
  priShranitvi,
  priPreklicu,
  priBrisanju,
  zbledelo = false,
}: OznakaPovezaveProps) {
  return (
    <div
      className={zbledelo ? "omrezje-oznaka zbledelo" : "omrezje-oznaka"}
      style={{ left: `${x}px`, top: `${y}px` }}
    >
      {urejanje ? (
        <Urejevalnik
          zacetnoBesedilo={oznaka}
          priShranitvi={priShranitvi}
          priPreklicu={priPreklicu}
        />
      ) : (
        <>
          <button
            className={oznaka ? "omrezje-oznaka-gumb" : "omrezje-oznaka-gumb prazna"}
            type="button"
            title="Uredi opis povezave"
            onClick={priZacetkuUrejanja}
          >
            {oznaka || "+ opis"}
          </button>
          <button
            className="omrezje-oznaka-brisi"
            type="button"
            aria-label="Izbriši povezavo"
            title="Izbriši povezavo"
            onClick={priBrisanju}
          >
            ×
          </button>
        </>
      )}
    </div>
  );
}

export default OznakaPovezave;
