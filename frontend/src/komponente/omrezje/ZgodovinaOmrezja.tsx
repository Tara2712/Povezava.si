import { useEffect, useState } from "react";
import OgledOmrezja from "./OgledOmrezja";
import { pridobiRazlicice } from "../../storitve/razliciceOmrezja";
import type { RazlicicaOmrezja, VsebinaRazlicice } from "../../storitve/razliciceOmrezja";
import "./DodajOsebo.css";
import "./ZgodovinaOmrezja.css";

interface ZgodovinaOmrezjaProps {
  omrezjeId: string;
  priObnovi: (vsebina: VsebinaRazlicice) => Promise<void>;
  priZapiranju: () => void;
}

type Nalaganje =
  | { stanje: "nalagam" }
  | { stanje: "napaka" }
  | { stanje: "naloženo"; razlicice: RazlicicaOmrezja[] };

function oblikujCas(datum: string) {
  return new Date(datum).toLocaleString("sl-SI", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function ZgodovinaOmrezja({ omrezjeId, priObnovi, priZapiranju }: ZgodovinaOmrezjaProps) {
  const [nalaganje, setNalaganje] = useState<Nalaganje>({ stanje: "nalagam" });
  const [izbranaId, setIzbranaId] = useState<number | null>(null);
  const [obnavljam, setObnavljam] = useState(false);
  const [napakaObnove, setNapakaObnove] = useState(false);

  useEffect(() => {
    let preklicano = false;

    pridobiRazlicice(omrezjeId)
      .then((razlicice) => {
        if (preklicano) return;
        setNalaganje({ stanje: "naloženo", razlicice });
        setIzbranaId(razlicice[0]?.id ?? null);
      })
      .catch((n) => {
        console.error(n);
        if (!preklicano) setNalaganje({ stanje: "napaka" });
      });

    return () => {
      preklicano = true;
    };
  }, [omrezjeId]);

  useEffect(() => {
    function priTipki(dogodek: KeyboardEvent) {
      if (dogodek.key === "Escape" && !obnavljam) priZapiranju();
    }

    window.addEventListener("keydown", priTipki);
    return () => window.removeEventListener("keydown", priTipki);
  }, [priZapiranju, obnavljam]);

  const razlicice = nalaganje.stanje === "naloženo" ? nalaganje.razlicice : [];
  const izbrana = razlicice.find((razlicica) => razlicica.id === izbranaId) ?? null;
  const jeTrenutna = izbrana !== null && izbrana.id === razlicice[0]?.id;

  async function obnovi() {
    if (!izbrana || jeTrenutna || obnavljam) return;

    setObnavljam(true);
    setNapakaObnove(false);
    try {
      await priObnovi(izbrana.vsebina);
      priZapiranju();
    } catch (n) {
      console.error(n);
      setNapakaObnove(true);
      setObnavljam(false);
    }
  }

  return (
    <div className="dodaj-osebo-ozadje">
      <div
        className="dodaj-osebo zgodovina"
        role="dialog"
        aria-modal="true"
        aria-labelledby="zgodovina-naslov"
      >
        <h2 id="zgodovina-naslov">Zgodovina omrežja</h2>
        <p className="dodaj-osebo-uvod">
          Izberite različico za predogled. Obnovitev jo takoj shrani kot trenutno omrežje,
          neshranjene spremembe pa se zavržejo. Hrani se zadnjih 30 različic.
        </p>

        {nalaganje.stanje === "nalagam" && (
          <p className="zgodovina-sporocilo">Nalagam zgodovino ...</p>
        )}

        {nalaganje.stanje === "napaka" && (
          <p className="zgodovina-sporocilo napaka">Zgodovine ni bilo mogoče naložiti.</p>
        )}

        {nalaganje.stanje === "naloženo" && razlicice.length === 0 && (
          <p className="zgodovina-sporocilo">To omrežje še nima shranjenih različic.</p>
        )}

        {razlicice.length > 0 && (
          <div className="zgodovina-vsebina">
            <ol className="zgodovina-seznam">
              {razlicice.map((razlicica, indeks) => (
                <li key={razlicica.id}>
                  <button
                    type="button"
                    aria-pressed={razlicica.id === izbranaId}
                    onClick={() => setIzbranaId(razlicica.id)}
                  >
                    <strong>{oblikujCas(razlicica.shranjeno)}</strong>
                    <small>
                      {razlicica.vsebina.naslov} · {razlicica.vsebina.vozlisca.length} vozl. ·{" "}
                      {razlicica.vsebina.povezave.length} pov.
                    </small>
                    {indeks === 0 && <span className="zgodovina-trenutna">Trenutna</span>}
                  </button>
                </li>
              ))}
            </ol>

            <div className="zgodovina-predogled">
              {izbrana && (
                <OgledOmrezja
                  vozlisca={izbrana.vsebina.vozlisca}
                  povezave={izbrana.vsebina.povezave}
                  opombe={izbrana.vsebina.opombe}
                />
              )}
            </div>
          </div>
        )}

        {napakaObnove && (
          <p className="dodaj-osebo-napaka" role="alert">
            Obnovitev ni uspela. Poskusite znova.
          </p>
        )}

        <div className="dodaj-osebo-gumbi">
          <button
            type="button"
            className="button-secondary dodaj-osebo-gumb"
            disabled={obnavljam}
            onClick={priZapiranju}
          >
            Zapri
          </button>
          <button
            type="button"
            className="button-primary dodaj-osebo-gumb"
            disabled={!izbrana || jeTrenutna || obnavljam}
            onClick={obnovi}
          >
            {obnavljam ? "Obnavljam ..." : "Obnovi to različico"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ZgodovinaOmrezja;
