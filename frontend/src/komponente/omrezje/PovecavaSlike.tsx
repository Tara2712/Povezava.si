import { useEffect } from "react";
import { createPortal } from "react-dom";
import "./PovecavaSlike.css";

interface PovecavaSlikeProps {
  slika: string;
  ime: string;
  priZapiranju: () => void;
}

function PovecavaSlike({ slika, ime, priZapiranju }: PovecavaSlikeProps) {
  useEffect(() => {
    function priTipki(dogodek: KeyboardEvent) {
      if (dogodek.key === "Escape") priZapiranju();
    }

    window.addEventListener("keydown", priTipki);
    return () => window.removeEventListener("keydown", priTipki);
  }, [priZapiranju]);

  const ustavi = (dogodek: { stopPropagation: () => void }) => dogodek.stopPropagation();

  return createPortal(
    <div
      className="povecava-slike"
      role="dialog"
      aria-modal="true"
      aria-label={ime}
      onPointerDown={ustavi}
      onPointerMove={ustavi}
      onPointerUp={ustavi}
      onClick={(dogodek) => {
        ustavi(dogodek);
        priZapiranju();
      }}
    >
      <figure onClick={(dogodek) => dogodek.stopPropagation()}>
        <button className="povecava-slike-zapri" type="button" aria-label="Zapri" onClick={priZapiranju}>
          ×
        </button>
        <img src={slika} alt={ime} />
        <figcaption>{ime}</figcaption>
      </figure>
    </div>,
    document.body,
  );
}

export default PovecavaSlike;
