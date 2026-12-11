import { useRef, useState } from "react";
import type { KeyboardEvent, MouseEvent, PointerEvent, RefObject } from "react";
import type { OpombaOmrezja } from "../../podatki/omrezje";
import { razredBarve } from "./filterElementov";
import "./KarticaOpombe.css";

const NAJVEC_ZNAKOV = 500;

interface KarticaOpombeProps {
  opomba: OpombaOmrezja;
  grafRef: RefObject<HTMLDivElement | null>;
  urejanje: boolean;
  priZacetkuUrejanja: () => void;
  priShranitvi: (besedilo: string) => void;
  priPreklicu: () => void;
  priBrisanju: () => void;
  priPremiku: (x: number, y: number) => void;
  zbledelo?: boolean;
  priDesnemKliku?: (dogodek: MouseEvent<HTMLDivElement>) => void;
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

  function tipka(dogodek: KeyboardEvent<HTMLTextAreaElement>) {
    if (dogodek.key === "Enter" && (dogodek.ctrlKey || dogodek.metaKey)) shrani();
    if (dogodek.key === "Escape") {
      jeKonec.current = true;
      priPreklicu();
    }
  }

  return (
    <textarea
      className="omrezje-opomba-vnos"
      value={vnos}
      rows={4}
      maxLength={NAJVEC_ZNAKOV}
      placeholder="Napišite opombo ..."
      aria-label="Besedilo opombe"
      autoFocus
      onChange={(e) => setVnos(e.target.value)}
      onKeyDown={tipka}
      onBlur={shrani}
    />
  );
}

function KarticaOpombe({
  opomba,
  grafRef,
  urejanje,
  priZacetkuUrejanja,
  priShranitvi,
  priPreklicu,
  priBrisanju,
  priPremiku,
  zbledelo = false,
  priDesnemKliku,
}: KarticaOpombeProps) {
  const [jeVlecenje, setJeVlecenje] = useState(false);
  const zamik = useRef({ x: 0, y: 0 });

  function kazalecKotOdstotek(dogodek: PointerEvent<HTMLElement>) {
    const okvir = grafRef.current?.getBoundingClientRect();
    if (!okvir) return null;

    return {
      x: ((dogodek.clientX - okvir.left) / okvir.width) * 100,
      y: ((dogodek.clientY - okvir.top) / okvir.height) * 100,
    };
  }

  function zacniVlecenje(dogodek: PointerEvent<HTMLDivElement>) {
    const kazalec = kazalecKotOdstotek(dogodek);
    if (!kazalec) return;

    dogodek.preventDefault();
    dogodek.currentTarget.setPointerCapture(dogodek.pointerId);
    zamik.current = { x: opomba.x - kazalec.x, y: opomba.y - kazalec.y };
    setJeVlecenje(true);
  }

  function vleci(dogodek: PointerEvent<HTMLDivElement>) {
    if (!jeVlecenje) return;
    const kazalec = kazalecKotOdstotek(dogodek);
    if (!kazalec) return;

    const omeji = (vrednost: number) => Math.min(Math.max(vrednost, 6), 94);
    priPremiku(omeji(kazalec.x + zamik.current.x), omeji(kazalec.y + zamik.current.y));
  }

  return (
    <div
      className={`omrezje-opomba${jeVlecenje ? " vlecenje" : ""}${zbledelo ? " zbledelo" : ""}${razredBarve(opomba.barva)}`}
      style={{ left: `${opomba.x}%`, top: `${opomba.y}%` }}
      onContextMenu={
        priDesnemKliku && !urejanje
          ? (dogodek) => {
              dogodek.preventDefault();
              setJeVlecenje(false);
              priDesnemKliku(dogodek);
            }
          : undefined
      }
    >
      <div
        className="omrezje-opomba-glava"
        title="Povleci za premik"
        onPointerDown={zacniVlecenje}
        onPointerMove={vleci}
        onPointerUp={() => setJeVlecenje(false)}
        onPointerCancel={() => setJeVlecenje(false)}
      >
        <span>Opomba</span>
        <button
          className="omrezje-opomba-brisi"
          type="button"
          aria-label="Izbriši opombo"
          title="Izbriši opombo"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={priBrisanju}
        >
          ×
        </button>
      </div>

      {urejanje ? (
        <Urejevalnik
          zacetnoBesedilo={opomba.besedilo}
          priShranitvi={priShranitvi}
          priPreklicu={priPreklicu}
        />
      ) : (
        <button
          className="omrezje-opomba-besedilo"
          type="button"
          title="Uredi opombo"
          onClick={priZacetkuUrejanja}
        >
          {opomba.besedilo}
        </button>
      )}
    </div>
  );
}

export default KarticaOpombe;
