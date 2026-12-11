import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAvtentikacija } from "../komponente/avtentikacija/AvtentikacijaKontekst";
import OgledOmrezja from "../komponente/omrezje/OgledOmrezja";
import ProfilPostavitev from "../komponente/profil/ProfilPostavitev";
import "../style/JavnaOmrezja.css";
import { pridobiJavnaOmrezja } from "../storitve/javnaOmrezja";
import type { JavnoOmrezje } from "../storitve/javnaOmrezja";
import { pridobiOmrezje } from "../storitve/profil";
import { izvoziOmrezjeVPdf } from "../storitve/izvozPdf";

type Razvrstitev = "posodobljeno" | "najnovejsa" | "naslov" | "avtor";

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

function filtrirajOmrezja(omrezja: JavnoOmrezje[], iskanje: string, razvrstitev: Razvrstitev) {
  const niz = iskanje.trim().toLocaleLowerCase("sl");

  const rezultat = omrezja.filter(
    (omrezje) =>
      !niz ||
      omrezje.naslov.toLocaleLowerCase("sl").includes(niz) ||
      omrezje.avtorIme.toLocaleLowerCase("sl").includes(niz),
  );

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
  const [razvrstitev, setRazvrstitev] = useState<Razvrstitev>("posodobljeno");
  const [izvazamId, setIzvazamId] = useState<string | null>(null);
  const [napakaIzvozaId, setNapakaIzvozaId] = useState<string | null>(null);

  const prikazana = useMemo(
    () => (omrezja ? filtrirajOmrezja(omrezja, iskanje, razvrstitev) : []),
    [omrezja, iskanje, razvrstitev],
  );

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
              {iskanje.trim() ? `${prikazana.length} / ${omrezja.length}` : omrezja.length}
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
            <p>Nobeno omrežje ne ustreza iskanju.</p>
            <button className="profil-ponastavi" type="button" onClick={() => setIskanje("")}>
              Počisti iskanje
            </button>
          </div>
        )}

        {prikazana.length > 0 && (
          <ul className="profil-omrezja javna-omrezja">
            {prikazana.map((omrezje) => {
              const jeOdprto = odprta.has(omrezje.id);
              const idGrafa = `graf-${omrezje.id}`;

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
                    {omrezje.avtorId === uporabnik?.uid && (
                      <span className="profil-oznaka javno">Vaše omrežje</span>
                    )}
                    {omrezje.avtorId === uporabnik?.uid && (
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
