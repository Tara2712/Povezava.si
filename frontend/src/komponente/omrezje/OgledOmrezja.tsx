import { useId, useLayoutEffect, useRef, useState } from "react";
import IkonaOseba from "../vizualizacije/IkonaOseba";
import IkonaPodjetje from "../vizualizacije/IkonaPodjetje";
import type { OpombaOmrezja, PovezavaOmrezja, Vozlisce } from "../../podatki/omrezje";
import { usePodrobnostiVozlisc } from "../../storitve/podrobnostiVozlisc";
import PovecavaSlike from "./PovecavaSlike";
import { razredBarve } from "./filterElementov";
import "./PlatnoOmrezja.css";
import "./KarticaOpombe.css";
import "./OznakaPovezave.css";
import "./OgledOmrezja.css";

interface OgledOmrezjaProps {
  vozlisca: Vozlisce[];
  povezave: PovezavaOmrezja[];
  opombe: OpombaOmrezja[];
  poudarjena?: string[];
  omrezjeId?: string;
}

interface Tocka {
  x: number;
  y: number;
}

type Velikosti = Record<string, { sirina: number; visina: number }>;

const SIRINA = 1100;
const VISINA = 520;
const NAJMANJSA_RAZTEZNOST = 0.5;
const REZA_OB_ROBU = 3;

function robVozlisca(od: Tocka, do_: Tocka, polSirine: number, polVisine: number): Tocka {
  const dx = do_.x - od.x;
  const dy = do_.y - od.y;
  if (dx === 0 && dy === 0) return od;

  const t = Math.min(
    dx === 0 ? Infinity : (polSirine + REZA_OB_ROBU) / Math.abs(dx),
    dy === 0 ? Infinity : (polVisine + REZA_OB_ROBU) / Math.abs(dy),
  );

  return { x: od.x + dx * t, y: od.y + dy * t };
}

function jeVeljavno(vozlisce: Vozlisce) {
  return Number.isFinite(vozlisce.x) && Number.isFinite(vozlisce.y);
}

function OgledOmrezja({
  vozlisca,
  povezave,
  opombe,
  poudarjena = [],
  omrezjeId,
}: OgledOmrezjaProps) {
  const [sirinaOkvira, setSirinaOkvira] = useState(0);
  const [velikosti, setVelikosti] = useState<Velikosti>({});
  const okvirRef = useRef<HTMLDivElement>(null);
  const grafRef = useRef<HTMLDivElement>(null);
  const oznakaPuscice = `ogled-puscica-${useId().replace(/:/g, "")}`;

  const veljavna = vozlisca.filter(jeVeljavno);
  const podrobnosti = usePodrobnostiVozlisc(veljavna, omrezjeId);
  const [povecana, setPovecana] = useState<Vozlisce | null>(null);
  const poId = new Map(veljavna.map((vozlisce) => [vozlisce.id, vozlisce]));
  const raztezanost =
    sirinaOkvira > 0 ? Math.max(NAJMANJSA_RAZTEZNOST, sirinaOkvira / SIRINA) : 1;

  useLayoutEffect(() => {
    const okvir = okvirRef.current;
    if (!okvir) return;

    const izmeriOkvir = () => setSirinaOkvira(okvir.clientWidth);
    izmeriOkvir();

    const opazovalec = new ResizeObserver(izmeriOkvir);
    opazovalec.observe(okvir);
    return () => opazovalec.disconnect();
  }, []);

  useLayoutEffect(() => {
    const graf = grafRef.current;
    if (!graf) return;

    const izmeri = () => {
      const naslednje: Velikosti = {};
      graf.querySelectorAll<HTMLElement>("[data-vozlisce-id]").forEach((element) => {
        const id = element.dataset.vozlisceId;
        if (id) naslednje[id] = { sirina: element.offsetWidth, visina: element.offsetHeight };
      });

      setVelikosti((prejsnje) =>
        JSON.stringify(prejsnje) === JSON.stringify(naslednje) ? prejsnje : naslednje,
      );
    };

    izmeri();
    const opazovalec = new ResizeObserver(izmeri);
    graf.querySelectorAll("[data-vozlisce-id]").forEach((element) => opazovalec.observe(element));
    return () => opazovalec.disconnect();
  }, [vozlisca]);

  function sredisce(vozlisce: Vozlisce): Tocka {
    return { x: (vozlisce.x / 100) * SIRINA, y: (vozlisce.y / 100) * VISINA };
  }

  function rob(od: Vozlisce, do_: Tocka): Tocka {
    const velikost = velikosti[od.id] ?? { sirina: 0, visina: 0 };
    return robVozlisca(sredisce(od), do_, velikost.sirina / 2, velikost.visina / 2);
  }

  if (veljavna.length === 0) {
    return <p className="ogled-prazno">Omrežje nima vozlišč.</p>;
  }

  return (
    <div className="ogled-omrezja" ref={okvirRef}>
      <div
        className="ogled-merilo"
        style={{ width: SIRINA * raztezanost, height: VISINA * raztezanost }}
      >
        <div
          className="omrezje-graf ogled-graf"
          ref={grafRef}
          style={{ width: SIRINA, height: VISINA, transform: `scale(${raztezanost})` }}
          role="img"
          aria-label="Graf omrežja"
        >
          <svg className="omrezje-povezave" aria-hidden="true">
            <defs>
              <marker
                id={oznakaPuscice}
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="9"
                markerHeight="9"
                markerUnits="userSpaceOnUse"
                orient="auto"
              >
                <path d="M1 1 L9 5 L1 9 Z" className="omrezje-puscica-glava" />
              </marker>
            </defs>

            {povezave.map((povezava) => {
              const iz = poId.get(povezava.izVozliscaId);
              const v = poId.get(povezava.vVozlisceId);
              if (!iz || !v) return null;

              const zacetek = rob(iz, sredisce(v));
              const konec = rob(v, sredisce(iz));

              return (
                <line
                  key={povezava.id}
                  x1={zacetek.x}
                  y1={zacetek.y}
                  x2={konec.x}
                  y2={konec.y}
                  markerEnd={`url(#${oznakaPuscice})`}
                />
              );
            })}

            {opombe.map((opomba) => {
              const vozlisce = poId.get(opomba.vozlisceId);
              if (!vozlisce || !opomba.besedilo?.trim()) return null;

              const sredinaOpombe = {
                x: (opomba.x / 100) * SIRINA,
                y: (opomba.y / 100) * VISINA,
              };
              const zacetek = rob(vozlisce, sredinaOpombe);

              return (
                <line
                  className="omrezje-povezava-opomba"
                  key={opomba.id}
                  x1={zacetek.x}
                  y1={zacetek.y}
                  x2={sredinaOpombe.x}
                  y2={sredinaOpombe.y}
                />
              );
            })}
          </svg>

          {opombe.map((opomba) => {
            if (!poId.has(opomba.vozlisceId) || !opomba.besedilo?.trim()) return null;

            return (
              <div
                key={opomba.id}
                className={`omrezje-opomba${razredBarve(opomba.barva)}`}
                style={{ left: `${opomba.x}%`, top: `${opomba.y}%` }}
              >
                <div className="omrezje-opomba-glava">
                  <span>Opomba</span>
                </div>
                <div className="omrezje-opomba-besedilo">{opomba.besedilo}</div>
              </div>
            );
          })}

          {povezave.map((povezava) => {
            const iz = poId.get(povezava.izVozliscaId);
            const v = poId.get(povezava.vVozlisceId);
            if (!iz || !v || !povezava.oznaka?.trim()) return null;

            const zacetek = rob(iz, sredisce(v));
            const konec = rob(v, sredisce(iz));

            return (
              <div
                key={povezava.id}
                className="omrezje-oznaka"
                style={{ left: `${(zacetek.x + konec.x) / 2}px`, top: `${(zacetek.y + konec.y) / 2}px` }}
              >
                <span className="omrezje-oznaka-gumb">{povezava.oznaka}</span>
              </div>
            );
          })}

          {veljavna.map((vozlisce) => {
            const jeOseba = vozlisce.vrsta === "oseba";

            return (
              <div
                key={vozlisce.id}
                className={
                  "omrezje-vozlisce" +
                  (vozlisce.izvor === "uporabnik" ? " omrezje-vozlisce-dodano" : "") +
                  (poudarjena.includes(vozlisce.id) ? " omrezje-vozlisce-zadetek" : "") +
                  razredBarve(vozlisce.barva)
                }
                data-vozlisce-id={vozlisce.id}
                title={podrobnosti[vozlisce.id]?.namig ?? vozlisce.ime}
                style={{ left: `${vozlisce.x}%`, top: `${vozlisce.y}%` }}
              >
                <span className="omrezje-vozlisce-ikona">
                  {jeOseba && vozlisce.slika ? (
                    <img
                      className="omrezje-vozlisce-slika"
                      src={vozlisce.slika}
                      alt={`Povečaj sliko: ${vozlisce.ime}`}
                      onClick={() => setPovecana(vozlisce)}
                    />
                  ) : jeOseba ? (
                    <IkonaOseba velikost={16} />
                  ) : (
                    <IkonaPodjetje velikost={16} />
                  )}
                </span>
                <div>
                  <strong>{vozlisce.ime}</strong>
                  <small>{jeOseba ? "Oseba" : "Podjetje"}</small>
                  {podrobnosti[vozlisce.id]?.vrstice.map((vrstica) => (
                    <small className="omrezje-vozlisce-podatek" key={vrstica}>
                      {vrstica}
                    </small>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {povecana?.slika && (
        <PovecavaSlike
          slika={povecana.slika}
          ime={povecana.ime}
          priZapiranju={() => setPovecana(null)}
        />
      )}
    </div>
  );
}

export default OgledOmrezja;
