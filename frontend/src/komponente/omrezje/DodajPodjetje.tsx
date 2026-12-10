import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import type { NovoPodjetje } from "../../podatki/omrezje";
import { dodajPodjetje } from "../../storitve/omrezje";
import type { RezultatIskanja } from "../../storitve/omrezje";
import "./DodajOsebo.css";

interface DodajPodjetjeProps {
  zacetniNiz: string;
  priZapiranju: () => void;
  priDodano: (podjetje: RezultatIskanja) => void;
}

function izNiza(niz: string): Pick<NovoPodjetje, "naziv" | "maticnaStevilka"> {
  const ociscen = niz.trim();

  return /^\d+$/.test(ociscen)
    ? { naziv: "", maticnaStevilka: ociscen }
    : { naziv: ociscen, maticnaStevilka: "" };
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
    return "Podatki niso veljavni. Preverite dolžine polj, e-pošto in da povezave začnejo s http:// ali https://.";
  }

  return "Dodajanje ni uspelo. Poskusite znova.";
}

function DodajPodjetje({ zacetniNiz, priZapiranju, priDodano }: DodajPodjetjeProps) {
  const [podjetje, setPodjetje] = useState<NovoPodjetje>(() => ({
    ...izNiza(zacetniNiz),
    davcnaStevilka: "",
    dejavnost: "",
    naslov: "",
    posta: "",
    kraj: "",
    drzava: "Slovenija",
    spletnaStran: "",
    email: "",
    telefon: "",
    opis: "",
    virUrl: "",
  }));
  const [shranjujem, setShranjujem] = useState(false);
  const [napaka, setNapaka] = useState("");
  const nazivRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    nazivRef.current?.focus();
  }, []);

  useEffect(() => {
    function priTipki(dogodek: KeyboardEvent) {
      if (dogodek.key === "Escape" && !shranjujem) priZapiranju();
    }

    window.addEventListener("keydown", priTipki);
    return () => window.removeEventListener("keydown", priTipki);
  }, [priZapiranju, shranjujem]);

  function nastavi(polje: keyof NovoPodjetje, vrednost: string) {
    setPodjetje((prejsnje) => ({ ...prejsnje, [polje]: vrednost }));
  }

  async function oddaj(dogodek: FormEvent) {
    dogodek.preventDefault();
    if (shranjujem) return;

    setShranjujem(true);
    setNapaka("");

    try {
      priDodano(await dodajPodjetje(podjetje));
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
        aria-labelledby="dodaj-podjetje-naslov"
        onSubmit={oddaj}
      >
        <h2 id="dodaj-podjetje-naslov">Nova organizacija</h2>
        <p className="dodaj-osebo-uvod">
          Organizacija se shrani v bazo in se doda v omrežje. Polja z * so obvezna.
        </p>

        <div className="dodaj-osebo-mreza">
          <label className="dodaj-osebo-polno">
            Naziv *
            <input
              ref={nazivRef}
              required
              maxLength={200}
              value={podjetje.naziv}
              onChange={(e) => nastavi("naziv", e.target.value)}
            />
          </label>

          <label>
            Matična številka
            <input
              maxLength={20}
              value={podjetje.maticnaStevilka}
              onChange={(e) => nastavi("maticnaStevilka", e.target.value)}
            />
          </label>

          <label>
            Davčna številka
            <input
              maxLength={20}
              value={podjetje.davcnaStevilka}
              onChange={(e) => nastavi("davcnaStevilka", e.target.value)}
            />
          </label>

          <label className="dodaj-osebo-polno">
            Dejavnost
            <input
              maxLength={200}
              value={podjetje.dejavnost}
              onChange={(e) => nastavi("dejavnost", e.target.value)}
            />
          </label>

          <label className="dodaj-osebo-polno">
            Naslov
            <input
              maxLength={200}
              value={podjetje.naslov}
              onChange={(e) => nastavi("naslov", e.target.value)}
            />
          </label>

          <label>
            Pošta
            <input
              maxLength={20}
              value={podjetje.posta}
              onChange={(e) => nastavi("posta", e.target.value)}
            />
          </label>

          <label>
            Kraj
            <input
              maxLength={100}
              value={podjetje.kraj}
              onChange={(e) => nastavi("kraj", e.target.value)}
            />
          </label>

          <label>
            Država
            <input
              maxLength={100}
              value={podjetje.drzava}
              onChange={(e) => nastavi("drzava", e.target.value)}
            />
          </label>

          <label>
            Telefon
            <input
              type="tel"
              maxLength={50}
              value={podjetje.telefon}
              onChange={(e) => nastavi("telefon", e.target.value)}
            />
          </label>

          <label>
            E-pošta
            <input
              type="email"
              maxLength={200}
              value={podjetje.email}
              onChange={(e) => nastavi("email", e.target.value)}
            />
          </label>

          <label>
            Spletna stran
            <input
              type="url"
              placeholder="https://"
              maxLength={500}
              value={podjetje.spletnaStran}
              onChange={(e) => nastavi("spletnaStran", e.target.value)}
            />
          </label>

          <label className="dodaj-osebo-polno">
            Opis
            <textarea
              rows={3}
              maxLength={2000}
              value={podjetje.opis}
              onChange={(e) => nastavi("opis", e.target.value)}
            />
          </label>

          <label className="dodaj-osebo-polno">
            Vir (povezava)
            <input
              type="url"
              placeholder="https://"
              maxLength={500}
              value={podjetje.virUrl}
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
            {shranjujem ? "Shranjujem ..." : "Dodaj organizacijo"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default DodajPodjetje;
