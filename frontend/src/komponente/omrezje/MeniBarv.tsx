import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BARVE_ELEMENTOV } from "../../podatki/omrezje";
import type { BarvaElementa } from "../../podatki/omrezje";
import "./MeniBarv.css";

interface MeniBarvProps {
  x: number;
  y: number;
  trenutna?: BarvaElementa;
  priIzbiri: (barva: BarvaElementa | undefined) => void;
  priZapiranju: () => void;
}

const ROB_ZASLONA = 8;

function MeniBarv({ x, y, trenutna, priIzbiri, priZapiranju }: MeniBarvProps) {
  const meniRef = useRef<HTMLDivElement>(null);
  const [polozaj, setPolozaj] = useState({ left: x, top: y });

  useLayoutEffect(() => {
    const meni = meniRef.current;
    if (!meni) return;
    setPolozaj({
      left: Math.min(x, window.innerWidth - meni.offsetWidth - ROB_ZASLONA),
      top: Math.min(y, window.innerHeight - meni.offsetHeight - ROB_ZASLONA),
    });
    const izbrana =
      meni.querySelector<HTMLButtonElement>('[aria-checked="true"]') ??
      meni.querySelector<HTMLButtonElement>("button");
    izbrana?.focus();
  }, [x, y]);

  useEffect(() => {
    function priKliku(dogodek: PointerEvent) {
      if (!meniRef.current?.contains(dogodek.target as Node)) priZapiranju();
    }
    function priTipki(dogodek: KeyboardEvent) {
      if (dogodek.key === "Escape") priZapiranju();
      if (dogodek.key !== "ArrowDown" && dogodek.key !== "ArrowUp") return;
      dogodek.preventDefault();
      const gumbi = [...(meniRef.current?.querySelectorAll("button") ?? [])];
      const indeks = gumbi.indexOf(document.activeElement as HTMLButtonElement);
      const korak = dogodek.key === "ArrowDown" ? 1 : -1;
      gumbi[(indeks + korak + gumbi.length) % gumbi.length]?.focus();
    }

    document.addEventListener("pointerdown", priKliku, true);
    document.addEventListener("keydown", priTipki);
    window.addEventListener("wheel", priZapiranju, { passive: true });
    window.addEventListener("resize", priZapiranju);
    return () => {
      document.removeEventListener("pointerdown", priKliku, true);
      document.removeEventListener("keydown", priTipki);
      window.removeEventListener("wheel", priZapiranju);
      window.removeEventListener("resize", priZapiranju);
    };
  }, [priZapiranju]);

  function izberi(barva: BarvaElementa | undefined) {
    priIzbiri(barva);
    priZapiranju();
  }

  return createPortal(
    <div
      className="meni-barv"
      ref={meniRef}
      role="menu"
      aria-label="Barva elementa"
      style={polozaj}
      onContextMenu={(dogodek) => dogodek.preventDefault()}
    >
      <span className="meni-barv-naslov">Barva</span>
      {BARVE_ELEMENTOV.map((barva) => (
        <button
          key={barva.vrednost}
          type="button"
          role="menuitemradio"
          aria-checked={trenutna === barva.vrednost}
          onClick={() => izberi(barva.vrednost)}
        >
          <span className={`meni-barv-vzorec barva-${barva.vrednost}`} aria-hidden="true" />
          {barva.oznaka}
        </button>
      ))}
      <button
        type="button"
        role="menuitemradio"
        aria-checked={!trenutna}
        onClick={() => izberi(undefined)}
      >
        <span className="meni-barv-vzorec meni-barv-brez" aria-hidden="true" />
        Brez barve
      </button>
    </div>,
    document.body,
  );
}

export default MeniBarv;
