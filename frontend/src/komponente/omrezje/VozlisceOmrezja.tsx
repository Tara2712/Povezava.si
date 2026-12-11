import { useRef, useState } from "react";
import type { PointerEvent, RefObject } from "react";
import IkonaOseba from "../vizualizacije/IkonaOseba";
import IkonaPodjetje from "../vizualizacije/IkonaPodjetje";
import type { Vozlisce } from "../../podatki/omrezje";

interface VozlisceOmrezjaProps {
  vozlisce: Vozlisce;
  jeCilj: boolean;
  priZacetkuPovezave: (dogodek: PointerEvent<HTMLButtonElement>, id: string) => void;
  priKliku?: () => void;
  priOdstranitvi: (id: string) => void;
  grafRef: RefObject<HTMLDivElement | null>;
  priPremiku?: (id: string, x: number, y: number) => void;
}

function VozlisceOmrezja({
  vozlisce,
  jeCilj,
  priZacetkuPovezave,
  priKliku,
  priOdstranitvi,
  grafRef,
  priPremiku,
}: VozlisceOmrezjaProps) {
  const [jeVlecenje, setJeVlecenje] = useState(false);
  const zamik = useRef({ x: 0, y: 0 });

  const jeOseba = vozlisce.vrsta === "oseba";
  let razred = "omrezje-vozlisce";
  if (vozlisce.izvor === "uporabnik") razred += " omrezje-vozlisce-dodano";
  if (jeCilj) razred += " omrezje-vozlisce-cilj";
  if (priPremiku) razred += " premicno";
  if (jeVlecenje) razred += " vlecenje";

  function kazalecKotOdstotek(dogodek: PointerEvent<HTMLElement>) {
    const okvir = grafRef.current?.getBoundingClientRect();
    if (!okvir) return null;

    return {
      x: ((dogodek.clientX - okvir.left) / okvir.width) * 100,
      y: ((dogodek.clientY - okvir.top) / okvir.height) * 100,
    };
  }

  function zacniVlecenje(dogodek: PointerEvent<HTMLDivElement>) {
    if (!priPremiku || dogodek.button !== 0) return;
    const kazalec = kazalecKotOdstotek(dogodek);
    if (!kazalec) return;

    dogodek.preventDefault();
    dogodek.currentTarget.setPointerCapture(dogodek.pointerId);
    zamik.current = { x: vozlisce.x - kazalec.x, y: vozlisce.y - kazalec.y };
    setJeVlecenje(true);
  }

  function vleci(dogodek: PointerEvent<HTMLDivElement>) {
    if (!jeVlecenje || !priPremiku) return;
    const kazalec = kazalecKotOdstotek(dogodek);
    if (!kazalec) return;

    const omeji = (vrednost: number) => Math.min(Math.max(vrednost, 6), 94);
    priPremiku(
      vozlisce.id,
      omeji(kazalec.x + zamik.current.x),
      omeji(kazalec.y + zamik.current.y),
    );
  }

  return (
    <div
      className={razred}
      data-vozlisce-id={vozlisce.id}
      onClick={priKliku}
      onPointerDown={zacniVlecenje}
      onPointerMove={vleci}
      onPointerUp={() => setJeVlecenje(false)}
      onPointerCancel={() => setJeVlecenje(false)}
      title={priPremiku ? "Povleci za premik" : undefined}
      style={{ left: `${vozlisce.x}%`, top: `${vozlisce.y}%` }}
    >
      <span className="omrezje-vozlisce-ikona">
        {jeOseba ? <IkonaOseba velikost={16} /> : <IkonaPodjetje velikost={16} />}
      </span>
      <div>
        <strong title={vozlisce.ime}>{vozlisce.ime}</strong>
        <small>{jeOseba ? "Oseba" : "Podjetje"}</small>
      </div>

      <button
        className="omrezje-vozlisce-odstrani"
        type="button"
        aria-label={`Odstrani iz grafa: ${vozlisce.ime}`}
        title="Odstrani iz grafa"
        onPointerDown={(dogodek) => dogodek.stopPropagation()}
        onClick={(dogodek) => {
          dogodek.stopPropagation();
          priOdstranitvi(vozlisce.id);
        }}
      >
        ×
      </button>

      <button
        className="omrezje-vozlisce-puscica"
        type="button"
        aria-label={`Povleci povezavo iz: ${vozlisce.ime}`}
        title="Povleci do drugega elementa"
        onPointerDown={(dogodek) => {
          dogodek.stopPropagation();
          priZacetkuPovezave(dogodek, vozlisce.id);
        }}
      >
        →
      </button>
    </div>
  );
}

export default VozlisceOmrezja;