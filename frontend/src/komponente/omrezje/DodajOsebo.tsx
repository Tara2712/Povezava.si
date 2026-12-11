import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { TIPI_OSEB } from "../../podatki/omrezje";
import type { NovaOseba } from "../../podatki/omrezje";
import { dodajOsebo } from "../../storitve/omrezje";
import type { RezultatIskanja } from "../../storitve/omrezje";
import "./DodajOsebo.css";

interface DodajOsebaProps {
  zacetniNiz: string;
  priZapiranju: () => void;
  priDodani: (oseba: RezultatIskanja) => void;
}

function razdeliNiz(niz: string): { ime: string; priimek: string } {
  const besede = niz.trim().split(/\s+/).filter(Boolean);
  if (besede.length === 0) return { ime: "", priimek: "" };
  if (besede.length === 1) return { ime: "", priimek: besede[0] };

  return { ime: besede.slice(0, -1).join(" "), priimek: besede[besede.length - 1] };
}

function besediloNapake(napaka: unknown): string {
  const koda =
    typeof napaka === "object" && napaka !== null && "code" in napaka
      ? String((napaka as { code: unknown }).code)
      : "";

  if (["PGRST301", "PGRST303", "42501"].includes(koda)) {
    return "Dodajanje ni uspelo: strežnik ne prepozna prijave. Prijavite se in poskusite znova.";
  }
  if (koda === "23514") {
    return "Podatki niso veljavni. Preverite dolžine polj in da povezava za vir začne s http:// ali https://.";
  }

  return "Dodajanje ni uspelo. Poskusite znova.";
}

function DodajOsebo({ zacetniNiz, priZapiranju, priDodani }: DodajOsebaProps) {
  const [oseba, setOseba] = useState<NovaOseba>(() => ({
    ...razdeliNiz(zacetniNiz),
    tip: TIPI_OSEB[0].vrednost,
    poklic: "",
    organizacija: "",
    kraj: "",
    drzava: "",
    opis: "",
    virUrl: "",
  }));
  const [shranjujem, setShranjujem] = useState(false);
  const [napaka, setNapaka] = useState("");
  const imeRef = useRef<HTMLInputElement>(null);
  const priimekRef = useRef<HTMLInputElement>(null);
  const prvoPolje = useRef(oseba.ime ? priimekRef : imeRef);

  useEffect(() => {
    prvoPolje.current.current?.focus();
  }, []);

  useEffect(() => {
    function priTipki(dogodek: KeyboardEvent) {
      if (dogodek.key === "Escape" && !shranjujem) priZapiranju();
    }

    window.addEventListener("keydown", priTipki);
    return () => window.removeEventListener("keydown", priTipki);
  }, [priZapiranju, shranjujem]);

  function nastavi(polje: keyof NovaOseba, vrednost: string) {
    setOseba((prejsnja) => ({ ...prejsnja, [polje]: vrednost }));
  }

  async function oddaj(dogodek: FormEvent) {
    dogodek.preventDefault();
    if (shranjujem) return;

    setShranjujem(true);
    setNapaka("");

    try {
      priDodani(await dodajOsebo(oseba));
    } catch (n) {
      console.error(n);
      setNapaka(besediloNapake(n));
      setShranjujem(false);
    }
  }

  return (
    <div className="dodaj-osebo-ozadje">
      <form
        className="dodaj-osebo"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dodaj-osebo-naslov"
        onSubmit={oddaj}
      >
        <h2 id="dodaj-osebo-naslov">Nova oseba</h2>
        <p className="dodaj-osebo-uvod">
          Oseba se shrani v bazo in se doda v omrežje. Polja z * so obvezna.
        </p>

        <div className="dodaj-osebo-mreza">
          <label>
            Ime *
            <input
              ref={imeRef}
              required
              maxLength={100}
              value={oseba.ime}
              onChange={(e) => nastavi("ime", e.target.value)}
            />
          </label>

          <label>
            Priimek *
            <input
              ref={priimekRef}
              required
              maxLength={100}
              value={oseba.priimek}
              onChange={(e) => nastavi("priimek", e.target.value)}
            />
          </label>

          <label>
            Vrsta osebe *
            <select value={oseba.tip} onChange={(e) => nastavi("tip", e.target.value)}>
              {TIPI_OSEB.map((tip) => (
                <option key={tip.vrednost} value={tip.vrednost}>
                  {tip.oznaka}
                </option>
              ))}
            </select>
          </label>

          <label>
            Poklic
            <input
              maxLength={150}
              value={oseba.poklic}
              onChange={(e) => nastavi("poklic", e.target.value)}
            />
          </label>

          <label className="dodaj-osebo-polno">
            Organizacija
            <input
              maxLength={200}
              value={oseba.organizacija}
              onChange={(e) => nastavi("organizacija", e.target.value)}
            />
          </label>

          <label>
            Kraj
            <input
              maxLength={100}
              value={oseba.kraj}
              onChange={(e) => nastavi("kraj", e.target.value)}
            />
          </label>

          <label>
            Država
            <input
              maxLength={100}
              value={oseba.drzava}
              onChange={(e) => nastavi("drzava", e.target.value)}
            />
          </label>

          <label className="dodaj-osebo-polno">
            Opis
            <textarea
              rows={3}
              maxLength={2000}
              value={oseba.opis}
              onChange={(e) => nastavi("opis", e.target.value)}
            />
          </label>

          <label className="dodaj-osebo-polno">
            Vir (povezava)
            <input
              type="url"
              placeholder="https://"
              maxLength={500}
              value={oseba.virUrl}
              onChange={(e) => nastavi("virUrl", e.target.value)}
            />
          </label>
        </div>

        {napaka && (
          <p className="dodaj-osebo-napaka" role="alert">
            {napaka}
          </p>
        )}

        <div className="dodaj-osebo-gumbi">
          <button
            type="button"
            className="button-secondary dodaj-osebo-gumb"
            disabled={shranjujem}
            onClick={priZapiranju}
          >
            Prekliči
          </button>
          <button type="submit" className="button-primary dodaj-osebo-gumb" disabled={shranjujem}>
            {shranjujem ? "Shranjujem ..." : "Dodaj osebo"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default DodajOsebo;
