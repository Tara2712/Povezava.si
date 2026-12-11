import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { MouseEvent, PointerEvent } from "react";
import MeniBarv from "./MeniBarv";
import FilterPlatna from "./FilterPlatna";
import { PRAZEN_FILTER, ustrezaFiltru } from "./filterElementov";
import type { FilterPlatna as Filter } from "./filterElementov";
import KontrolePovecave from "./KontrolePovecave";
import { omejiPovecavo } from "./povecavaPlatna";
import VozlisceOmrezja from "./VozlisceOmrezja";
import OznakaPovezave from "./OznakaPovezave";
import KarticaOpombe from "./KarticaOpombe";
import Legenda from "./Legenda";
import ZapiskiOmrezja from "./ZapiskiOmrezja";
import type {
  BarvaElementa,
  OpombaOmrezja,
  PovezavaOmrezja,
  Vozlisce,
} from "../../podatki/omrezje";
import { usePodrobnostiVozlisc } from "../../storitve/podrobnostiVozlisc";
import "./PlatnoOmrezja.css";

interface PlatnoOmrezjaProps {
  vozlisca: Vozlisce[];
  povezave: PovezavaOmrezja[];
  opombe: OpombaOmrezja[];
  jeJavno: boolean;
  priPreklopuJavno: () => void;
  zapiski: string;
  priSpremembiZapiskov: (besedilo: string) => void;
  pripenjanje: boolean;
  priPripetjuOpombe: (vozlisceId: string) => string | null;
  priPreklicuPripenjanja: () => void;
  priBesediluOpombe: (opombaId: string, besedilo: string) => void;
  priPremikuOpombe: (opombaId: string, x: number, y: number) => void;
  priBrisanjuOpombe: (opombaId: string) => void;
  priPovezavi: (izId: string, vId: string) => string | null;
  priOznaki: (povezavaId: string, oznaka: string) => void;
  priBrisanjuPovezave: (povezavaId: string) => void;
  priOdstranitviVozlisca: (vozlisceId: string) => void;
  priPremikuVozlisca: (vozlisceId: string, x: number, y: number) => void;
  priSlikiVozlisca: (vozlisceId: string, datoteka: File | null) => Promise<void>;
  priBarvi: (vrsta: "vozlisce" | "opomba", id: string, barva: BarvaElementa | undefined) => void;
}

interface OdprtMeniBarv {
  vrsta: "vozlisce" | "opomba";
  id: string;
  x: number;
  y: number;
}

interface Mere {
  sirina: number;
  visina: number;
  vozlisca: Record<string, { sirina: number; visina: number }>;
}

interface Povlek {
  izId: string;
  x: number;
  y: number;
  ciljId: string | null;
}

interface Tocka {
  x: number;
  y: number;
}

const PRAZNE_MERE: Mere = { sirina: 0, visina: 0, vozlisca: {} };
const REZA_OB_ROBU = 3;

function robPlatna(osnova: { sirina: number; visina: number }, z: number) {
  return {
    x: z < 1 ? osnova.sirina * (1 - z) : 0,
    y: z < 1 ? osnova.visina * (1 - z) : 0,
  };
}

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

function PlatnoOmrezja({
  vozlisca,
  povezave,
  opombe,
  jeJavno,
  priPreklopuJavno,
  zapiski,
  priSpremembiZapiskov,
  pripenjanje,
  priPripetjuOpombe,
  priPreklicuPripenjanja,
  priBesediluOpombe,
  priPremikuOpombe,
  priBrisanjuOpombe,
  priPovezavi,
  priOznaki,
  priBrisanjuPovezave,
  priOdstranitviVozlisca,
  priPremikuVozlisca,
  priSlikiVozlisca,
  priBarvi,
}: PlatnoOmrezjaProps) {
  const [meniBarv, setMeniBarv] = useState<OdprtMeniBarv | null>(null);
  const [filter, setFilter] = useState<Filter>(PRAZEN_FILTER);
  const zapriMeniBarv = useCallback(() => setMeniBarv(null), []);

  function odpriMeniBarv(dogodek: MouseEvent, vrsta: OdprtMeniBarv["vrsta"], id: string) {
    setMeniBarv({ vrsta, id, x: dogodek.clientX, y: dogodek.clientY });
  }

  const zbledelaVozlisca = new Set(
    vozlisca.filter((v) => !ustrezaFiltru(filter, v.vrsta, v.barva)).map((v) => v.id),
  );
  const jeOpombaZbledela = (opomba: OpombaOmrezja) =>
    zbledelaVozlisca.has(opomba.vozlisceId) || !ustrezaFiltru(filter, "opomba", opomba.barva);
  const jePovezavaZbledela = (povezava: PovezavaOmrezja) =>
    zbledelaVozlisca.has(povezava.izVozliscaId) || zbledelaVozlisca.has(povezava.vVozlisceId);
  const barvaVMeniju = meniBarv
    ? meniBarv.vrsta === "vozlisce"
      ? vozlisca.find((v) => v.id === meniBarv.id)?.barva
      : opombe.find((o) => o.id === meniBarv.id)?.barva
    : undefined;
  const podrobnosti = usePodrobnostiVozlisc(vozlisca);
  const [mere, setMere] = useState<Mere>(PRAZNE_MERE);
  const [povlek, setPovlek] = useState<Povlek | null>(null);
  const [urejanjeId, setUrejanjeId] = useState<string | null>(null);
  const [urejanjeOpombeId, setUrejanjeOpombeId] = useState<string | null>(null);
  const grafRef = useRef<HTMLDivElement>(null);
  const oknoRef = useRef<HTMLDivElement>(null);

  const [povecava, setPovecava] = useState(1);
  const povecavaRef = useRef(1);
  const [osnova, setOsnova] = useState({ sirina: 0, visina: 0 });
  const sidro = useRef<{ x: number; y: number; prej: number } | null>(null);
  const premikPlatna = useRef<{ x: number; y: number; levo: number; zgoraj: number } | null>(null);
  const [premikamPlatno, setPremikamPlatno] = useState(false);

  const izId = povlek?.izId ?? null;

  const praznRob = robPlatna(osnova, povecava);

  function nastaviPovecavo(nova: number, x?: number, y?: number) {
    const okno = oknoRef.current;
    const omejena = omejiPovecavo(nova);
    if (!okno || omejena === povecavaRef.current) return;

    sidro.current = {
      x: x ?? okno.clientWidth / 2,
      y: y ?? okno.clientHeight / 2,
      prej: povecavaRef.current,
    };
    povecavaRef.current = omejena;
    setPovecava(omejena);
  }

  useLayoutEffect(() => {
    const okno = oknoRef.current;
    const s = sidro.current;
    if (!okno || !s) return;
    sidro.current = null;
    const prejRob = robPlatna(osnova, s.prej);
    const novRob = robPlatna(osnova, povecava);
    const gx = (okno.scrollLeft + s.x - prejRob.x) / s.prej;
    const gy = (okno.scrollTop + s.y - prejRob.y) / s.prej;
    okno.scrollLeft = gx * povecava + novRob.x - s.x;
    okno.scrollTop = gy * povecava + novRob.y - s.y;
  }, [povecava, osnova]);

  useLayoutEffect(() => {
    const okno = oknoRef.current;
    if (!okno) return;

    const izmeri = () =>
      setOsnova((prejsnja) =>
        prejsnja.sirina === okno.offsetWidth && prejsnja.visina === okno.offsetHeight
          ? prejsnja
          : { sirina: okno.offsetWidth, visina: okno.offsetHeight },
      );
    izmeri();

    function priKolescu(dogodek: WheelEvent) {
      if (!dogodek.ctrlKey && !dogodek.metaKey) return;
      dogodek.preventDefault();
      const okvir = okno!.getBoundingClientRect();
      nastaviPovecavo(
        povecavaRef.current * Math.exp(-dogodek.deltaY * 0.0015),
        dogodek.clientX - okvir.left,
        dogodek.clientY - okvir.top,
      );
    }

    const opazovalec = new ResizeObserver(izmeri);
    opazovalec.observe(okno);
    okno.addEventListener("wheel", priKolescu, { passive: false });
    return () => {
      opazovalec.disconnect();
      okno.removeEventListener("wheel", priKolescu);
    };
  }, []);

  function zacniPremikPlatna(dogodek: PointerEvent<HTMLDivElement>) {
    const okno = oknoRef.current;
    if (!okno) return;
    const cilj = dogodek.target;
    const jePrazno =
      cilj === okno || cilj === okno.firstElementChild || cilj === grafRef.current;
    if (dogodek.button !== 0 || !jePrazno) return;
    if (okno.scrollWidth <= okno.clientWidth && okno.scrollHeight <= okno.clientHeight) return;

    dogodek.currentTarget.setPointerCapture(dogodek.pointerId);
    premikPlatna.current = {
      x: dogodek.clientX,
      y: dogodek.clientY,
      levo: okno.scrollLeft,
      zgoraj: okno.scrollTop,
    };
    setPremikamPlatno(true);
  }

  function premakniPlatno(dogodek: PointerEvent<HTMLDivElement>) {
    const okno = oknoRef.current;
    const z = premikPlatna.current;
    if (!okno || !z) return;
    okno.scrollLeft = z.levo - (dogodek.clientX - z.x);
    okno.scrollTop = z.zgoraj - (dogodek.clientY - z.y);
  }

  function koncajPremikPlatna() {
    premikPlatna.current = null;
    setPremikamPlatno(false);
  }

  function najdiVozlisce(id: string) {
    return vozlisca.find((vozlisce) => vozlisce.id === id);
  }

  function sredisce(vozlisce: Vozlisce): Tocka {
    return {
      x: (vozlisce.x / 100) * mere.sirina,
      y: (vozlisce.y / 100) * mere.visina,
    };
  }

  function rob(od: Vozlisce, do_: Tocka): Tocka {
    const velikost = mere.vozlisca[od.id] ?? { sirina: 0, visina: 0 };
    return robVozlisca(sredisce(od), do_, velikost.sirina / 2, velikost.visina / 2);
  }

  useLayoutEffect(() => {
    const graf = grafRef.current;
    if (!graf) return;

    const izmeri = () => {
      const naslednje: Mere = {
        sirina: graf.clientWidth,
        visina: graf.clientHeight,
        vozlisca: {},
      };

      graf.querySelectorAll<HTMLElement>("[data-vozlisce-id]").forEach((element) => {
        const id = element.dataset.vozlisceId;
        if (id) {
          naslednje.vozlisca[id] = {
            sirina: element.offsetWidth,
            visina: element.offsetHeight,
          };
        }
      });

      setMere((prejsnje) =>
        JSON.stringify(prejsnje) === JSON.stringify(naslednje) ? prejsnje : naslednje,
      );
    };

    const opazovalec = new ResizeObserver(izmeri);
    opazovalec.observe(graf);
    graf
      .querySelectorAll("[data-vozlisce-id]")
      .forEach((element) => opazovalec.observe(element));

    return () => opazovalec.disconnect();
  }, [vozlisca]);

  useEffect(() => {
    if (!izId) return;

    function vozlisceNaKazalcu(dogodek: globalThis.PointerEvent): string | null {
      const element = document
        .elementFromPoint(dogodek.clientX, dogodek.clientY)
        ?.closest<HTMLElement>("[data-vozlisce-id]");
      return element?.dataset.vozlisceId ?? null;
    }

    function premik(dogodek: globalThis.PointerEvent) {
      const okvir = grafRef.current?.getBoundingClientRect();
      if (!okvir) return;

      const ciljId = vozlisceNaKazalcu(dogodek);

      setPovlek((prejsnji) =>
        prejsnji
          ? {
              ...prejsnji,
              x: (dogodek.clientX - okvir.left) / povecavaRef.current,
              y: (dogodek.clientY - okvir.top) / povecavaRef.current,
              ciljId: ciljId === prejsnji.izId ? null : ciljId,
            }
          : prejsnji,
      );
    }

    function spust(dogodek: globalThis.PointerEvent) {
      const ciljId = vozlisceNaKazalcu(dogodek);

      if (ciljId && izId && ciljId !== izId) {
        const novaId = priPovezavi(izId, ciljId);
        if (novaId) setUrejanjeId(novaId);
      }

      setPovlek(null);
    }

    function preklic(dogodek: KeyboardEvent) {
      if (dogodek.key === "Escape") setPovlek(null);
    }

    window.addEventListener("pointermove", premik);
    window.addEventListener("pointerup", spust);
    window.addEventListener("pointercancel", () => setPovlek(null));
    window.addEventListener("keydown", preklic);

    return () => {
      window.removeEventListener("pointermove", premik);
      window.removeEventListener("pointerup", spust);
      window.removeEventListener("keydown", preklic);
    };
  }, [izId, priPovezavi]);

  useEffect(() => {
    if (!pripenjanje) return;

    function preklic(dogodek: KeyboardEvent) {
      if (dogodek.key === "Escape") priPreklicuPripenjanja();
    }

    window.addEventListener("keydown", preklic);
    return () => window.removeEventListener("keydown", preklic);
  }, [pripenjanje, priPreklicuPripenjanja]);

  function pripniOpombo(vozlisceId: string) {
    const novaId = priPripetjuOpombe(vozlisceId);
    if (novaId) setUrejanjeOpombeId(novaId);
  }

  function zacniPovezavo(dogodek: PointerEvent<HTMLButtonElement>, id: string) {
    const okvir = grafRef.current?.getBoundingClientRect();
    if (!okvir) return;

    dogodek.preventDefault();
    setUrejanjeId(null);
    setPovlek({
      izId: id,
      x: (dogodek.clientX - okvir.left) / povecavaRef.current,
      y: (dogodek.clientY - okvir.top) / povecavaRef.current,
      ciljId: null,
    });
  }

  const vlecenoVozlisce = povlek ? najdiVozlisce(povlek.izId) : undefined;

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
          onClick={priPreklopuJavno}
        >
          <span />
        </button>
        <span className={jeJavno ? "aktivno" : undefined}>Javno</span>
        <FilterPlatna filter={filter} priSpremembi={setFilter} />
      </div>

      <div className="omrezje-graf-ovoj">
        {pripenjanje && (
          <p className="omrezje-namig">
            Kliknite element, na katerega želite pripeti opombo (Esc prekliče)
          </p>
        )}

        <KontrolePovecave
          povecava={povecava}
          priPovecavi={(nova) => nastaviPovecavo(nova)}
        />

        <div
          className={[
            "omrezje-graf-okno",
            povecava !== 1 && "premicno-platno",
            premikamPlatno && "premikanje-platna",
          ]
            .filter(Boolean)
            .join(" ")}
          ref={oknoRef}
          style={{ overflow: povecava > 1 ? "auto" : "hidden" }}
          onPointerDown={zacniPremikPlatna}
          onPointerMove={premakniPlatno}
          onPointerUp={koncajPremikPlatna}
          onPointerCancel={koncajPremikPlatna}
        >
          <div
            className="omrezje-graf-velikost"
            style={{
              width: osnova.sirina * povecava + 2 * praznRob.x,
              height: osnova.visina * povecava + 2 * praznRob.y,
            }}
          >
            <div
              className={[
                "omrezje-graf omrezje-graf-plast",
                povlek && "povlecenje",
                !povlek && pripenjanje && "pripenjanje",
              ]
                .filter(Boolean)
                .join(" ")}
              ref={grafRef}
              aria-label="Graf omrežja"
              style={{
                left: praznRob.x,
                top: praznRob.y,
                width: osnova.sirina || undefined,
                height: osnova.visina || undefined,
                transform: `scale(${povecava})`,
              }}
            >

              {vozlisca.length === 0 && (
                <p className="omrezje-prazno">
                  Z iskanjem zgoraj dodajte podjetja in osebe v omrežje.
                </p>
              )}

              <svg className="omrezje-povezave" aria-hidden="true">
                <defs>
                  <marker
                    id="omrezje-puscica"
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
                  const izVozlisca = najdiVozlisce(povezava.izVozliscaId);
                  const vVozlisce = najdiVozlisce(povezava.vVozlisceId);
                  if (!izVozlisca || !vVozlisce) return null;

                  const zacetek = rob(izVozlisca, sredisce(vVozlisce));
                  const konec = rob(vVozlisce, sredisce(izVozlisca));

                  return (
                    <line
                      key={povezava.id}
                      className={jePovezavaZbledela(povezava) ? "zbledelo" : undefined}
                      x1={zacetek.x}
                      y1={zacetek.y}
                      x2={konec.x}
                      y2={konec.y}
                      markerEnd="url(#omrezje-puscica)"
                    />
                  );
                })}

                {opombe.map((opomba) => {
                  const vozlisce = najdiVozlisce(opomba.vozlisceId);
                  if (!vozlisce) return null;

                  const sredinaOpombe = {
                    x: (opomba.x / 100) * mere.sirina,
                    y: (opomba.y / 100) * mere.visina,
                  };
                  const zacetek = rob(vozlisce, sredinaOpombe);

                  return (
                    <line
                      className={
                        jeOpombaZbledela(opomba)
                          ? "omrezje-povezava-opomba zbledelo"
                          : "omrezje-povezava-opomba"
                      }
                      key={opomba.id}
                      x1={zacetek.x}
                      y1={zacetek.y}
                      x2={sredinaOpombe.x}
                      y2={sredinaOpombe.y}
                    />
                  );
                })}

                {povlek && vlecenoVozlisce && (
                  <line
                    className="omrezje-povezava-povlek"
                    x1={rob(vlecenoVozlisce, povlek).x}
                    y1={rob(vlecenoVozlisce, povlek).y}
                    x2={povlek.x}
                    y2={povlek.y}
                    markerEnd="url(#omrezje-puscica)"
                  />
                )}
              </svg>

              {opombe.map((opomba) => (
                <KarticaOpombe
                  key={opomba.id}
                  opomba={opomba}
                  grafRef={grafRef}
                  urejanje={urejanjeOpombeId === opomba.id}
                  priZacetkuUrejanja={() => setUrejanjeOpombeId(opomba.id)}
                  priShranitvi={(besedilo) => {
                    priBesediluOpombe(opomba.id, besedilo);
                    setUrejanjeOpombeId(null);
                  }}
                  priPreklicu={() => {
                    if (!opomba.besedilo) priBrisanjuOpombe(opomba.id);
                    setUrejanjeOpombeId(null);
                  }}
                  priBrisanju={() => priBrisanjuOpombe(opomba.id)}
                  priPremiku={(x, y) => priPremikuOpombe(opomba.id, x, y)}
                  zbledelo={jeOpombaZbledela(opomba)}
                  priDesnemKliku={(dogodek) => odpriMeniBarv(dogodek, "opomba", opomba.id)}
                />
              ))}

              {povezave.map((povezava) => {
                const izVozlisca = najdiVozlisce(povezava.izVozliscaId);
                const vVozlisce = najdiVozlisce(povezava.vVozlisceId);
                if (!izVozlisca || !vVozlisce) return null;
                const zacetek = rob(izVozlisca, sredisce(vVozlisce));
                const konec = rob(vVozlisce, sredisce(izVozlisca));

                return (
                  <OznakaPovezave
                    key={povezava.id}
                    oznaka={povezava.oznaka}
                    x={(zacetek.x + konec.x) / 2}
                    y={(zacetek.y + konec.y) / 2}
                    urejanje={urejanjeId === povezava.id}
                    priZacetkuUrejanja={() => setUrejanjeId(povezava.id)}
                    priShranitvi={(besedilo) => {
                      priOznaki(povezava.id, besedilo);
                      setUrejanjeId(null);
                    }}
                    priPreklicu={() => setUrejanjeId(null)}
                    priBrisanju={() => priBrisanjuPovezave(povezava.id)}
                    zbledelo={jePovezavaZbledela(povezava)}
                  />
                );
              })}

              {vozlisca.map((vozlisce) => (
                <VozlisceOmrezja
                  key={vozlisce.id}
                  vozlisce={vozlisce}
                  jeCilj={povlek?.ciljId === vozlisce.id}
                  priZacetkuPovezave={zacniPovezavo}
                  priKliku={pripenjanje ? () => pripniOpombo(vozlisce.id) : undefined}
                  priOdstranitvi={priOdstranitviVozlisca}
                  grafRef={grafRef}
                  priPremiku={pripenjanje || povlek ? undefined : priPremikuVozlisca}
                  podrobnosti={podrobnosti[vozlisce.id]}
                  priSliki={priSlikiVozlisca}
                  zbledelo={zbledelaVozlisca.has(vozlisce.id)}
                  priDesnemKliku={(dogodek, id) => odpriMeniBarv(dogodek, "vozlisce", id)}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {meniBarv && (
        <MeniBarv
          x={meniBarv.x}
          y={meniBarv.y}
          trenutna={barvaVMeniju}
          priIzbiri={(barva) => priBarvi(meniBarv.vrsta, meniBarv.id, barva)}
          priZapiranju={zapriMeniBarv}
        />
      )}

      <div className="omrezje-spodaj">
        <Legenda />
        <ZapiskiOmrezja vrednost={zapiski} priSpremembi={priSpremembiZapiskov} />
      </div>
    </section>
  );
}

export default PlatnoOmrezja;
