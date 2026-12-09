import { useEffect, useState } from "react";
import IkonaIskanje from "../vizualizacije/IkonaIskanje";
import type { RezultatIskanja } from "../../storitve/omrezje";
import "./IskalnikSubjektov.css";

const NAJMANJ_ZNAKOV = 2;
const ZAKASNITEV_MS = 300;

interface IskalnikSubjektovProps {
  placeholder: string;
  ariaOznaka: string;
  iskanje: (niz: string) => Promise<RezultatIskanja[]>;
  dodaniId: string[];
  priIzbiri: (rezultat: RezultatIskanja) => void;
  dodajanje?: DodajanjeSubjekta;
}

interface DodajanjeSubjekta {
  naslov: string;
  podnaslov: string;
  priKliku: (iskalniNiz: string) => void;
}

function IskalnikSubjektov({
  placeholder,
  ariaOznaka,
  iskanje,
  dodaniId,
  priIzbiri,
  dodajanje,
}: IskalnikSubjektovProps) {
  const [vnos, setVnos] = useState("");
  const [rezultati, setRezultati] = useState<RezultatIskanja[]>([]);
  const [nalaganje, setNalaganje] = useState(false);
  const [napaka, setNapaka] = useState("");
  const [jeOdprt, setJeOdprt] = useState(false);

  const iskalniNiz = vnos.trim();
  const prikaziPlosco = jeOdprt && iskalniNiz.length >= NAJMANJ_ZNAKOV;

  useEffect(() => {
    if (iskalniNiz.length < NAJMANJ_ZNAKOV) return;

    let jePreklicano = false;

    const casovnik = setTimeout(async () => {
      setNalaganje(true);
      setNapaka("");

      try {
        const najdeno = await iskanje(iskalniNiz);
        if (!jePreklicano) setRezultati(najdeno);
      } catch (n) {
        console.error(n);
        if (!jePreklicano) {
          setRezultati([]);
          setNapaka("Iskanje ni uspelo. Poskusite znova.");
        }
      } finally {
        if (!jePreklicano) setNalaganje(false);
      }
    }, ZAKASNITEV_MS);

    return () => {
      jePreklicano = true;
      clearTimeout(casovnik);
    };
  }, [iskalniNiz, iskanje]);

  function izberi(rezultat: RezultatIskanja) {
    priIzbiri(rezultat);
    setVnos("");
    setJeOdprt(false);
  }

  function dodaj(dodajanjeSubjekta: DodajanjeSubjekta) {
    dodajanjeSubjekta.priKliku(iskalniNiz);
    setVnos("");
    setJeOdprt(false);
  }

  return (
    <div
      className="omrezje-iskalnik"
      onBlur={(dogodek) => {
        if (!dogodek.currentTarget.contains(dogodek.relatedTarget)) setJeOdprt(false);
      }}
    >
      <label className="omrezje-iskanje">
        <IkonaIskanje />
        <input
          type="search"
          placeholder={placeholder}
          aria-label={ariaOznaka}
          autoComplete="off"
          value={vnos}
          onChange={(e) => {
            setVnos(e.target.value);
            setJeOdprt(true);
          }}
          onFocus={() => setJeOdprt(true)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setJeOdprt(false);
          }}
        />
      </label>

      {prikaziPlosco && (
        <div
          className="omrezje-rezultati"
          onMouseDown={(e) => e.preventDefault()}
        >
          <div className="omrezje-rezultati-seznam">
            {nalaganje && <p className="omrezje-rezultati-sporocilo">Iščem ...</p>}

            {!nalaganje && napaka && (
              <p className="omrezje-rezultati-sporocilo omrezje-rezultati-napaka">{napaka}</p>
            )}

            {!nalaganje && !napaka && rezultati.length === 0 && (
              <p className="omrezje-rezultati-sporocilo">Ni zadetkov.</p>
            )}

            {!nalaganje && !napaka && rezultati.length > 0 && (
              <ul>
                {rezultati.map((rezultat) => {
                  const jeDodan = dodaniId.includes(rezultat.id);
                  const jeUporabniski = rezultat.izvor === "uporabnik";

                  return (
                    <li key={rezultat.id}>
                      <button
                        type="button"
                        disabled={jeDodan}
                        onClick={() => izberi(rezultat)}
                      >
                        <span className="omrezje-rezultat-vrstica">
                          <strong>{rezultat.ime}</strong>
                          <span
                            className={`omrezje-rezultat-izvor${jeUporabniski ? " omrezje-rezultat-izvor-uporabnik" : ""}`}
                          >
                            {jeUporabniski ? "Dodano od uporabnika" : "Baza"}
                          </span>
                        </span>
                        <small>{jeDodan ? "Že dodano v omrežje" : rezultat.podrobnost}</small>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {dodajanje && (
            <button
              type="button"
              className="omrezje-rezultati-dodaj"
              onClick={() => dodaj(dodajanje)}
            >
              <span className="omrezje-rezultati-dodaj-ikona" aria-hidden="true">
                +
              </span>
              <span className="omrezje-rezultati-dodaj-besedilo">
                <strong>{dodajanje.naslov}</strong>
                <small>{dodajanje.podnaslov}</small>
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default IskalnikSubjektov;
