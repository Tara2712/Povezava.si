import { useCallback, useEffect, useRef, useState } from "react";
import type { MouseEvent, PointerEvent } from "react";
import MeniBarv from "./MeniBarv";
import { PRAZEN_FILTER, ustrezaFiltru } from "./filterElementov";
import type { FilterPlatna as Filter } from "./filterElementov";
import KontrolePovecave from "./KontrolePovecave";
import VozlisceOmrezja from "./VozlisceOmrezja";
import KarticaOpombe from "./KarticaOpombe";
import Legenda from "./Legenda";
import ZapiskiOmrezja from "./ZapiskiOmrezja";
import PlastPovezav from "./PlastPovezav";
import OznakePovezav from "./OznakePovezav";
import VidnostOmrezja from "./VidnostOmrezja";
import { usePovecava } from "../../hooks/usePovecava";
import { usePremikPlatna } from "../../hooks/usePremikPlatna";
import { usePovezovanje } from "../../hooks/usePovezovanje";
import { useMereGrafa } from "../../hooks/useMereGrafa";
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
  const [urejanjeId, setUrejanjeId] = useState<string | null>(null);
  const [urejanjeOpombeId, setUrejanjeOpombeId] = useState<string | null>(null);
  const zapriMeniBarv = useCallback(() => setMeniBarv(null), []);
  const grafRef = useRef<HTMLDivElement>(null);
  const oknoRef = useRef<HTMLDivElement>(null);

  const podrobnosti = usePodrobnostiVozlisc(vozlisca);
  const { povecava, povecavaRef, osnova, praznRob, nastaviPovecavo } = usePovecava(oknoRef);
  const { premikamPlatno, zacniPremikPlatna, premakniPlatno, koncajPremikPlatna } =
    usePremikPlatna(oknoRef, grafRef);
  const { povlek, zacniPovezavo } = usePovezovanje(grafRef, povecavaRef, priPovezavi, setUrejanjeId);
  const { vOdstotkih, sredisce, rob } = useMereGrafa(grafRef, vozlisca);

  useEffect(() => {
    if (!pripenjanje) return;

    function preklic(dogodek: KeyboardEvent) {
      if (dogodek.key === "Escape") priPreklicuPripenjanja();
    }

    window.addEventListener("keydown", preklic);
    return () => window.removeEventListener("keydown", preklic);
  }, [pripenjanje, priPreklicuPripenjanja]);

  const zbledelaVozlisca = new Set(
    vozlisca.filter((v) => !ustrezaFiltru(filter, v.vrsta, v.barva)).map((v) => v.id),
  );
  const jeOpombaZbledela = (opomba: OpombaOmrezja) =>
    zbledelaVozlisca.has(opomba.vozlisceId) || !ustrezaFiltru(filter, "opomba", opomba.barva);
  const jePovezavaZbledela = (povezava: PovezavaOmrezja) =>
    zbledelaVozlisca.has(povezava.izVozliscaId) || zbledelaVozlisca.has(povezava.vVozlisceId);
  const najdiVozlisce = (id: string) => vozlisca.find((vozlisce) => vozlisce.id === id);
  const barvaVMeniju =
    meniBarv?.vrsta === "vozlisce"
      ? najdiVozlisce(meniBarv.id)?.barva
      : opombe.find((o) => o.id === meniBarv?.id)?.barva;

  function odpriMeniBarv(dogodek: MouseEvent, vrsta: OdprtMeniBarv["vrsta"], id: string) {
    setMeniBarv({ vrsta, id, x: dogodek.clientX, y: dogodek.clientY });
  }

  function pripniOpombo(vozlisceId: string) {
    const novaId = priPripetjuOpombe(vozlisceId);
    if (novaId) setUrejanjeOpombeId(novaId);
  }

  function zacniNovoPovezavo(dogodek: PointerEvent<HTMLButtonElement>, id: string) {
    setUrejanjeId(null);
    zacniPovezavo(dogodek, id);
  }

  const razredOkna = ["omrezje-graf-okno", povecava !== 1 && "premicno-platno", premikamPlatno && "premikanje-platna"];
  const razredGrafa = ["omrezje-graf omrezje-graf-plast", povlek && "povlecenje", !povlek && pripenjanje && "pripenjanje"];

  return (
    <section className="omrezje-platno">
      <VidnostOmrezja
        jeJavno={jeJavno}
        priPreklopuJavno={priPreklopuJavno}
        filter={filter}
        priSpremembiFiltra={setFilter}
      />

      <div className="omrezje-graf-ovoj">
        {pripenjanje && (
          <p className="omrezje-namig">
            Kliknite element, na katerega želite pripeti opombo (Esc prekliče)
          </p>
        )}

        <KontrolePovecave povecava={povecava} priPovecavi={(nova) => nastaviPovecavo(nova)} />

        <div
          className={razredOkna.filter(Boolean).join(" ")}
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
              className={razredGrafa.filter(Boolean).join(" ")}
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

              <PlastPovezav
                povezave={povezave}
                opombe={opombe}
                povlek={povlek}
                najdiVozlisce={najdiVozlisce}
                vOdstotkih={vOdstotkih}
                sredisce={sredisce}
                rob={rob}
                jePovezavaZbledela={jePovezavaZbledela}
                jeOpombaZbledela={jeOpombaZbledela}
              />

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

              <OznakePovezav
                povezave={povezave}
                urejanjeId={urejanjeId}
                najdiVozlisce={najdiVozlisce}
                sredisce={sredisce}
                rob={rob}
                jePovezavaZbledela={jePovezavaZbledela}
                priUrejanju={setUrejanjeId}
                priOznaki={priOznaki}
                priBrisanjuPovezave={priBrisanjuPovezave}
              />

              {vozlisca.map((vozlisce) => (
                <VozlisceOmrezja
                  key={vozlisce.id}
                  vozlisce={vozlisce}
                  jeCilj={povlek?.ciljId === vozlisce.id}
                  priZacetkuPovezave={zacniNovoPovezavo}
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
