import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAvtentikacija } from "../komponente/avtentikacija/AvtentikacijaKontekst";
import ProfilPostavitev from "../komponente/profil/ProfilPostavitev";
import Avatar from "../komponente/profil/Avatar";
import { pridobiMojaOmrezja, pridobiOmrezje } from "../storitve/profil";
import { izvoziOmrezjeVPdf } from "../storitve/izvozPdf";
import type { MojeOmrezje } from "../storitve/profil";

function oblikujDatum(datum: string | undefined) {
  if (!datum) return "";
  return new Date(datum).toLocaleDateString("sl-SI", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function besedaVozlisce(n: number) {
  const ostanek = n % 100;
  if (ostanek === 1) return "vozlišče";
  if (ostanek === 2) return "vozlišči";
  if (ostanek === 3 || ostanek === 4) return "vozlišča";
  return "vozlišč";
}

type Vidnost = "vsa" | "javna" | "zasebna";
type Obdobje = "kadarkoli" | "7" | "30" | "365";
type Razvrstitev = "posodobljeno" | "najnovejsa" | "najstarejsa" | "naslov";

const MOZNOSTI_VIDNOSTI: { vrednost: Vidnost; oznaka: string }[] = [
  { vrednost: "vsa", oznaka: "Vsa" },
  { vrednost: "javna", oznaka: "Javna" },
  { vrednost: "zasebna", oznaka: "Zasebna" },
];

const DAN_MS = 24 * 60 * 60 * 1000;

function filtrirajOmrezja(
  omrezja: MojeOmrezje[],
  iskanje: string,
  vidnost: Vidnost,
  obdobje: Obdobje,
  razvrstitev: Razvrstitev,
) {
  const niz = iskanje.trim().toLocaleLowerCase("sl");
  const od = obdobje === "kadarkoli" ? null : Date.now() - Number(obdobje) * DAN_MS;

  const rezultat = omrezja.filter((omrezje) => {
    if (niz && !omrezje.naslov.toLocaleLowerCase("sl").includes(niz)) return false;
    if (vidnost === "javna" && !omrezje.javno) return false;
    if (vidnost === "zasebna" && omrezje.javno) return false;
    if (od !== null && new Date(omrezje.ustvarjeno).getTime() < od) return false;
    return true;
  });

  const cas = (datum: string) => new Date(datum).getTime();
  return rezultat.sort((a, b) => {
    switch (razvrstitev) {
      case "najnovejsa":
        return cas(b.ustvarjeno) - cas(a.ustvarjeno);
      case "najstarejsa":
        return cas(a.ustvarjeno) - cas(b.ustvarjeno);
      case "naslov":
        return a.naslov.localeCompare(b.naslov, "sl");
      default:
        return cas(b.posodobljeno) - cas(a.posodobljeno);
    }
  });
}

function Profil() {
  const { uporabnik } = useAvtentikacija();
  const [omrezja, setOmrezja] = useState<MojeOmrezje[] | null>(null);
  const [napaka, setNapaka] = useState(false);
  const [iskanje, setIskanje] = useState("");
  const [vidnost, setVidnost] = useState<Vidnost>("vsa");
  const [obdobje, setObdobje] = useState<Obdobje>("kadarkoli");
  const [razvrstitev, setRazvrstitev] = useState<Razvrstitev>("posodobljeno");

  const prikazana = useMemo(
    () => (omrezja ? filtrirajOmrezja(omrezja, iskanje, vidnost, obdobje, razvrstitev) : []),
    [omrezja, iskanje, vidnost, obdobje, razvrstitev],
  );
  const filtriAktivni = iskanje.trim() !== "" || vidnost !== "vsa" || obdobje !== "kadarkoli";

  const [izvazamId, setIzvazamId] = useState<string | null>(null);
  const [napakaIzvozaId, setNapakaIzvozaId] = useState<string | null>(null);

  async function izvozi(id: string) {
    setIzvazamId(id);
    setNapakaIzvozaId(null);
    try {
      await izvoziOmrezjeVPdf(await pridobiOmrezje(id));
    } catch {
      setNapakaIzvozaId(id);
    } finally {
      setIzvazamId(null);
    }
  }

  function ponastaviFiltre() {
    setIskanje("");
    setVidnost("vsa");
    setObdobje("kadarkoli");
  }
  const uporabnikId = uporabnik?.uid;

  useEffect(() => {
    if (!uporabnikId) return;
    let preklicano = false;

    pridobiMojaOmrezja(uporabnikId)
      .then((rezultat) => {
        if (!preklicano) setOmrezja(rezultat);
      })
      .catch(() => {
        if (!preklicano) setNapaka(true);
      });

    return () => {
      preklicano = true;
    };
  }, [uporabnikId]);

  if (!uporabnik) return null;

  return (
    <ProfilPostavitev naslov="Moj profil" siroko>
      <section className="profil-kartica profil-povzetek">
        <Avatar uporabnik={uporabnik} velikost={88} />

        <div className="profil-podatki">
          <h2>{uporabnik.displayName || "Uporabnik"}</h2>
          <p>{uporabnik.email}</p>
          <small>Član od {oblikujDatum(uporabnik.metadata.creationTime)}</small>
        </div>

        <Link className="button-primary profil-gumb" to="/profil/nastavitve">
          Nastavitve profila
        </Link>
      </section>

      <section className="profil-kartica">
        <div className="profil-razdelek-glava">
          <h2>Moja omrežja</h2>
          {omrezja && omrezja.length > 0 && (
            <span className="profil-stevec">
              {filtriAktivni ? `${prikazana.length} / ${omrezja.length}` : omrezja.length}
            </span>
          )}
        </div>

        {napaka && (
          <p className="profil-sporocilo napaka">Omrežij ni bilo mogoče naložiti.</p>
        )}

        {!napaka && omrezja === null && (
          <p className="profil-sporocilo">Nalagam omrežja ...</p>
        )}

        {omrezja?.length === 0 && (
          <div className="profil-prazno">
            <p>Še nimate shranjenega omrežja.</p>
            <Link className="text-link-temen" to="/omrezje">
              Ustvarite prvo omrežje ↗
            </Link>
          </div>
        )}

        {omrezja && omrezja.length > 0 && (
          <div className="profil-filtri">
            <label className="profil-filter-iskanje">
              <span className="sr-only">Išči po naslovu</span>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
                type="search"
                placeholder="Išči po naslovu"
                value={iskanje}
                onChange={(e) => setIskanje(e.target.value)}
              />
            </label>

            <div className="profil-filter-vidnost" role="group" aria-label="Vidnost">
              {MOZNOSTI_VIDNOSTI.map((moznost) => (
                <button
                  key={moznost.vrednost}
                  type="button"
                  aria-pressed={vidnost === moznost.vrednost}
                  onClick={() => setVidnost(moznost.vrednost)}
                >
                  {moznost.oznaka}
                </button>
              ))}
            </div>

            <label className="profil-filter-izbira">
              <span>Ustvarjeno</span>
              <select value={obdobje} onChange={(e) => setObdobje(e.target.value as Obdobje)}>
                <option value="kadarkoli">Kadarkoli</option>
                <option value="7">Zadnjih 7 dni</option>
                <option value="30">Zadnjih 30 dni</option>
                <option value="365">Zadnje leto</option>
              </select>
            </label>

            <label className="profil-filter-izbira">
              <span>Razvrsti</span>
              <select
                value={razvrstitev}
                onChange={(e) => setRazvrstitev(e.target.value as Razvrstitev)}
              >
                <option value="posodobljeno">Nazadnje posodobljena</option>
                <option value="najnovejsa">Najnovejša</option>
                <option value="najstarejsa">Najstarejša</option>
                <option value="naslov">Naslov A–Ž</option>
              </select>
            </label>
          </div>
        )}

        {omrezja && omrezja.length > 0 && prikazana.length === 0 && (
          <div className="profil-prazno">
            <p>Nobeno omrežje ne ustreza izbranim filtrom.</p>
            <button className="profil-ponastavi" type="button" onClick={ponastaviFiltre}>
              Počisti filtre
            </button>
          </div>
        )}

        {prikazana.length > 0 && (
          <ul className="profil-omrezja">
            {prikazana.map((omrezje) => (
              <li key={omrezje.id}>
                <div>
                  <strong>{omrezje.naslov}</strong>
                  <small>
                    {omrezje.steviloVozlisc} {besedaVozlisce(omrezje.steviloVozlisc)} ·
                    ustvarjeno {oblikujDatum(omrezje.ustvarjeno)} · posodobljeno{" "}
                    {oblikujDatum(omrezje.posodobljeno)}
                  </small>
                </div>
                <div className="profil-omrezje-desno">
                  {napakaIzvozaId === omrezje.id && (
                    <span className="profil-izvoz-napaka" role="status">
                      Izvoz ni uspel
                    </span>
                  )}
                  <span className={omrezje.javno ? "profil-oznaka javno" : "profil-oznaka"}>
                    {omrezje.javno ? "Javno" : "Zasebno"}
                  </span>
                  <Link
                    className="profil-izvoz profil-uredi"
                    to={`/omrezje/${omrezje.id}`}
                    aria-label={`Uredi omrežje ${omrezje.naslov}`}
                  >
                    Uredi
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4" />
                    </svg>
                  </Link>
                  <button
                    className="profil-izvoz"
                    type="button"
                    disabled={izvazamId !== null}
                    onClick={() => izvozi(omrezje.id)}
                    aria-label={`Izvozi omrežje ${omrezje.naslov} v PDF`}
                  >
                    {izvazamId === omrezje.id ? "Izvažam ..." : "PDF"}
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
                    </svg>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </ProfilPostavitev>
  );
}

export default Profil;
