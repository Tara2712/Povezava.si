import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAvtentikacija } from "../komponente/avtentikacija/AvtentikacijaKontekst";
import OgledOmrezja from "../komponente/omrezje/OgledOmrezja";
import ProfilPostavitev from "../komponente/profil/ProfilPostavitev";
import "../style/JavnaOmrezja.css";
import { pridobiJavnaOmrezja } from "../storitve/javnaOmrezja";
import type { JavnoOmrezje } from "../storitve/javnaOmrezja";
import type { Vozlisce } from "../podatki/omrezje";
import { pridobiOmrezje } from "../storitve/profil";
import { izvoziOmrezjeVPdf } from "../storitve/izvozPdf";

type Razvrstitev = "posodobljeno" | "najnovejsa" | "naslov" | "avtor";
type VrstaFiltra = "vse" | "oseba" | "podjetje";

const MOZNOSTI_VRSTE: { vrednost: VrstaFiltra; oznaka: string }[] = [
  { vrednost: "vse", oznaka: "Vse" },
  { vrednost: "oseba", oznaka: "Osebe" },
  { vrednost: "podjetje", oznaka: "Podjetja" },
];

// Iskanje po imenu ne razlikuje velikih črk in strešic (cesnik najde Česnik)
function normaliziraj(besedilo: string) {
  return besedilo
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("sl")
    .trim();
}

function jeZadetekVozlisca(vozlisce: Vozlisce, niz: string, vrsta: VrstaFiltra) {
  return (
    (vrsta === "vse" || vozlisce.vrsta === vrsta) && normaliziraj(vozlisce.ime).includes(niz)
  );
}

// Id-ji vozlišč, ki ustrezajo imenu (za poudarek na ogledu); brez imena ni poudarka
function poisciZadetke(omrezje: JavnoOmrezje, vozlisceNiz: string, vrsta: VrstaFiltra) {
  const niz = normaliziraj(vozlisceNiz);
  if (!niz) return [];

  return omrezje.vozlisca
    .filter((vozlisce) => jeZadetekVozlisca(vozlisce, niz, vrsta))
    .map((vozlisce) => vozlisce.id);
}

function oblikujDatum(datum: string) {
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

function besedaPovezava(n: number) {
  const ostanek = n % 100;
  if (ostanek === 1) return "povezava";
  if (ostanek === 2) return "povezavi";
  if (ostanek === 3 || ostanek === 4) return "povezave";
  return "povezav";
}

function filtrirajOmrezja(
  omrezja: JavnoOmrezje[],
  iskanje: string,
  vozlisceNiz: string,
  vrsta: VrstaFiltra,
  razvrstitev: Razvrstitev,
) {
  const niz = iskanje.trim().toLocaleLowerCase("sl");
  const nizVozlisca = normaliziraj(vozlisceNiz);

  const rezultat = omrezja.filter((omrezje) => {
    const ustrezaIskanju =
      !niz ||
      omrezje.naslov.toLocaleLowerCase("sl").includes(niz) ||
      omrezje.avtorIme.toLocaleLowerCase("sl").includes(niz);

    // Omrežje mora vsebovati vsaj eno vozlišče izbrane vrste, ki ustreza imenu
    const ustrezaVozliscem =
      (!nizVozlisca && vrsta === "vse") ||
      omrezje.vozlisca.some((vozlisce) => jeZadetekVozlisca(vozlisce, nizVozlisca, vrsta));

    return ustrezaIskanju && ustrezaVozliscem;
  });

  const cas = (datum: string) => new Date(datum).getTime();
  return rezultat.sort((a, b) => {
    switch (razvrstitev) {
      case "najnovejsa":
        return cas(b.ustvarjeno) - cas(a.ustvarjeno);
      case "naslov":
        return a.naslov.localeCompare(b.naslov, "sl");
      case "avtor":
        return a.avtorIme.localeCompare(b.avtorIme, "sl");
      default:
        return cas(b.posodobljeno) - cas(a.posodobljeno);
    }
  });
}

function JavnaOmrezja() {
  const { uporabnik } = useAvtentikacija();
  const [odprta, setOdprta] = useState<Set<string>>(() => new Set());
  const [omrezja, setOmrezja] = useState<JavnoOmrezje[] | null>(null);
  const [napaka, setNapaka] = useState(false);
  const [iskanje, setIskanje] = useState("");
  const [vozlisceNiz, setVozlisceNiz] = useState("");
  const [vrstaVozlisca, setVrstaVozlisca] = useState<VrstaFiltra>("vse");
  const [razvrstitev, setRazvrstitev] = useState<Razvrstitev>("posodobljeno");
  const [izvazamId, setIzvazamId] = useState<string | null>(null);
  const [napakaIzvozaId, setNapakaIzvozaId] = useState<string | null>(null);

  const prikazana = useMemo(
    () =>
      omrezja ? filtrirajOmrezja(omrezja, iskanje, vozlisceNiz, vrstaVozlisca, razvrstitev) : [],
    [omrezja, iskanje, vozlisceNiz, vrstaVozlisca, razvrstitev],
  );
  const filtriAktivni = iskanje.trim() !== "" || vozlisceNiz.trim() !== "" || vrstaVozlisca !== "vse";

  function ponastaviFiltre() {
    setIskanje("");
    setVozlisceNiz("");
    setVrstaVozlisca("vse");
  }

  useEffect(() => {
    let preklicano = false;

    pridobiJavnaOmrezja()
      .then((rezultat) => {
        if (!preklicano) setOmrezja(rezultat);
      })
      .catch((n) => {
        console.error(n);
        if (!preklicano) setNapaka(true);
      });

    return () => {
      preklicano = true;
    };
  }, []);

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

  function preklopi(id: string) {
    setOdprta((prejsnja) => {
      const naslednja = new Set(prejsnja);
      if (naslednja.has(id)) naslednja.delete(id);
      else naslednja.add(id);
      return naslednja;
    });
  }

  return (
    <ProfilPostavitev naslov="Javna omrežja" siroko>
      <section className="profil-kartica">
        <div className="profil-razdelek-glava">
          <h2>Vsa javna omrežja</h2>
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
            <p>Še ni javnih omrežij.</p>
            <Link className="text-link-temen" to="/omrezje">
              Ustvarite omrežje ↗
            </Link>
          </div>
        )}

        {omrezja && omrezja.length > 0 && (
          <div className="profil-filtri">
            <label className="profil-filter-iskanje">
              <span className="sr-only">Išči po naslovu ali avtorju</span>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
                type="search"
                placeholder="Išči po naslovu ali avtorju"
                value={iskanje}
                onChange={(e) => setIskanje(e.target.value)}
              />
            </label>

            <label className="profil-filter-iskanje">
              <span className="sr-only">Išči po osebah in podjetjih v omrežju</span>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
                type="search"
                placeholder="Vsebuje osebo ali podjetje"
                value={vozlisceNiz}
                onChange={(e) => setVozlisceNiz(e.target.value)}
              />
            </label>

            <div className="profil-filter-vidnost" role="group" aria-label="Vrsta vozlišča">
              {MOZNOSTI_VRSTE.map((moznost) => (
                <button
                  key={moznost.vrednost}
                  type="button"
                  aria-pressed={vrstaVozlisca === moznost.vrednost}
                  onClick={() => setVrstaVozlisca(moznost.vrednost)}
                >
                  {moznost.oznaka}
                </button>
              ))}
            </div>

            <label className="profil-filter-izbira">
              <span>Razvrsti</span>
              <select
                value={razvrstitev}
                onChange={(e) => setRazvrstitev(e.target.value as Razvrstitev)}
              >
                <option value="posodobljeno">Nazadnje posodobljena</option>
                <option value="najnovejsa">Najnovejša</option>
                <option value="naslov">Naslov A–Ž</option>
                <option value="avtor">Avtor A–Ž</option>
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
          <ul className="profil-omrezja javna-omrezja">
            {prikazana.map((omrezje) => {
              const zadetki = poisciZadetke(omrezje, vozlisceNiz, vrstaVozlisca);
              const jeOdprto = odprta.has(omrezje.id) || zadetki.length > 0;
              const idGrafa = `graf-${omrezje.id}`;
              const jeAvtor = omrezje.avtorId === uporabnik?.uid;

              return (
                <li key={omrezje.id}>
                  <button
                    className="javna-omrezje-opis"
                    type="button"
                    aria-expanded={jeOdprto}
                    aria-controls={idGrafa}
                    onClick={() => preklopi(omrezje.id)}
                  >
                    <strong>{omrezje.naslov}</strong>
                    <small>
                      {omrezje.avtorIme} · {omrezje.steviloVozlisc}{" "}
                      {besedaVozlisce(omrezje.steviloVozlisc)} · {omrezje.steviloPovezav}{" "}
                      {besedaPovezava(omrezje.steviloPovezav)} · posodobljeno{" "}
                      {oblikujDatum(omrezje.posodobljeno)}
                    </small>
                  </button>
                  <div className="profil-omrezje-desno">
                    {napakaIzvozaId === omrezje.id && (
                      <span className="profil-izvoz-napaka" role="status">
                        Izvoz ni uspel
                      </span>
                    )}
                    {jeAvtor && <span className="profil-oznaka javno">Vaše omrežje</span>}
                    {uporabnik && (
                      <Link
                        className="javna-omrezje-odpri"
                        to={`/omrezje/${omrezje.id}`}
                        aria-label={`${jeAvtor ? "Uredi" : "Odpri"} omrežje ${omrezje.naslov}`}
                      >
                        {jeAvtor ? "Uredi" : "Odpri"}
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M5 12h14M13 6l6 6-6 6" />
                        </svg>
                      </Link>
                    )}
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
                    <button
                      className={`javna-omrezje-puscica${jeOdprto ? " odprto" : ""}`}
                      type="button"
                      aria-expanded={jeOdprto}
                      aria-controls={idGrafa}
                      aria-label={`${jeOdprto ? "Skrij" : "Prikaži"} graf omrežja ${omrezje.naslov}`}
                      onClick={() => preklopi(omrezje.id)}
                    >
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    </button>
                  </div>

                  {jeOdprto && (
                    <div className="javna-omrezje-graf" id={idGrafa}>
                      <OgledOmrezja
                        vozlisca={omrezje.vozlisca}
                        povezave={omrezje.povezave}
                        opombe={omrezje.opombe}
                        poudarjena={zadetki}
                        omrezjeId={omrezje.id}
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </ProfilPostavitev>
  );
}

export default JavnaOmrezja;
