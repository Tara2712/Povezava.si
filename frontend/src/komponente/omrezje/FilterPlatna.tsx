import { useEffect, useRef, useState } from "react";
import { BARVE_ELEMENTOV } from "../../podatki/omrezje";
import { PRAZEN_FILTER, VRSTE_FILTRA, steviloIzbir } from "./filterElementov";
import type { BarvaFiltra, FilterPlatna as Filter, VrstaFiltra } from "./filterElementov";
import "./MeniBarv.css";

interface FilterPlatnaProps {
  filter: Filter;
  priSpremembi: (filter: Filter) => void;
}

const BARVE_FILTRA: { vrednost: BarvaFiltra; oznaka: string }[] = [
  ...BARVE_ELEMENTOV,
  { vrednost: "brez", oznaka: "Brez barve" },
];

function preklopi<T>(seznam: T[], vrednost: T): T[] {
  return seznam.includes(vrednost) ? seznam.filter((v) => v !== vrednost) : [...seznam, vrednost];
}

function FilterPlatna({ filter, priSpremembi }: FilterPlatnaProps) {
  const [odprt, setOdprt] = useState(false);
  const ovojRef = useRef<HTMLDivElement>(null);
  const gumbRef = useRef<HTMLButtonElement>(null);
  const izbire = steviloIzbir(filter);

  useEffect(() => {
    if (!odprt) return;

    function priKliku(dogodek: PointerEvent) {
      if (!ovojRef.current?.contains(dogodek.target as Node)) setOdprt(false);
    }
    function priTipki(dogodek: KeyboardEvent) {
      if (dogodek.key !== "Escape") return;
      setOdprt(false);
      gumbRef.current?.focus();
    }

    document.addEventListener("pointerdown", priKliku);
    document.addEventListener("keydown", priTipki);
    return () => {
      document.removeEventListener("pointerdown", priKliku);
      document.removeEventListener("keydown", priTipki);
    };
  }, [odprt]);

  return (
    <div className="filter-platna" ref={ovojRef}>
      <button
        ref={gumbRef}
        className={izbire ? "filter-platna-gumb aktiven" : "filter-platna-gumb"}
        type="button"
        aria-expanded={odprt}
        aria-controls="filter-platna-plosca"
        onClick={() => setOdprt((prej) => !prej)}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M3 5h18l-7 8v6l-4 2v-8L3 5z"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
        Filtriraj
        {izbire > 0 && <span className="filter-platna-stevec">{izbire}</span>}
      </button>

      {odprt && (
        <div className="filter-platna-plosca" id="filter-platna-plosca">
          <fieldset>
            <legend>Barva</legend>
            <div className="filter-platna-izbire">
              {BARVE_FILTRA.map((barva) => (
                <button
                  key={barva.vrednost}
                  type="button"
                  aria-pressed={filter.barve.includes(barva.vrednost)}
                  onClick={() =>
                    priSpremembi({ ...filter, barve: preklopi(filter.barve, barva.vrednost) })
                  }
                >
                  <span
                    className={
                      barva.vrednost === "brez"
                        ? "meni-barv-vzorec meni-barv-brez"
                        : `meni-barv-vzorec barva-${barva.vrednost}`
                    }
                    aria-hidden="true"
                  />
                  {barva.oznaka}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend>Vrsta</legend>
            <div className="filter-platna-izbire">
              {VRSTE_FILTRA.map((vrsta) => (
                <button
                  key={vrsta.vrednost}
                  type="button"
                  aria-pressed={filter.vrste.includes(vrsta.vrednost)}
                  onClick={() =>
                    priSpremembi({
                      ...filter,
                      vrste: preklopi<VrstaFiltra>(filter.vrste, vrsta.vrednost),
                    })
                  }
                >
                  {vrsta.oznaka}
                </button>
              ))}
            </div>
          </fieldset>

          <button
            className="filter-platna-pocisti"
            type="button"
            disabled={izbire === 0}
            onClick={() => priSpremembi(PRAZEN_FILTER)}
          >
            Počisti filter
          </button>
        </div>
      )}
    </div>
  );
}

export default FilterPlatna;
