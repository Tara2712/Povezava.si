import { useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { useAvtentikacija } from "../komponente/avtentikacija/AvtentikacijaKontekst";
import ProfilPostavitev from "../komponente/profil/ProfilPostavitev";
import Avatar from "../komponente/profil/Avatar";
import { besediloNapake } from "../storitve/avtentikacija";
import {
  DOVOLJENE_VRSTE_SLIK,
  NAJVECJA_VELIKOST_SLIKE,
  imaGeslo,
  naloziProfilnoSliko,
  odstraniProfilnoSliko,
  spremeniEposto,
  spremeniGeslo,
} from "../storitve/profil";

const NAJMANJSA_DOLZINA_GESLA = 6;

interface Sporocilo {
  besedilo: string;
  napaka: boolean;
}

function Obvestilo({ sporocilo }: { sporocilo: Sporocilo | null }) {
  if (!sporocilo) return null;
  return (
    <p
      className={sporocilo.napaka ? "profil-sporocilo napaka" : "profil-sporocilo uspeh"}
      role={sporocilo.napaka ? "alert" : "status"}
    >
      {sporocilo.besedilo}
    </p>
  );
}

function NastavitveProfila() {
  const { uporabnik, osveziUporabnika } = useAvtentikacija();
  const izbirnik = useRef<HTMLInputElement>(null);

  const [slikaPoteka, setSlikaPoteka] = useState(false);
  const [slikaSporocilo, setSlikaSporocilo] = useState<Sporocilo | null>(null);

  const [novaEposta, setNovaEposta] = useState("");
  const [gesloZaEposto, setGesloZaEposto] = useState("");
  const [epostaPoteka, setEpostaPoteka] = useState(false);
  const [epostaSporocilo, setEpostaSporocilo] = useState<Sporocilo | null>(null);

  const [trenutnoGeslo, setTrenutnoGeslo] = useState("");
  const [novoGeslo, setNovoGeslo] = useState("");
  const [ponovljenoGeslo, setPonovljenoGeslo] = useState("");
  const [gesloPoteka, setGesloPoteka] = useState(false);
  const [gesloSporocilo, setGesloSporocilo] = useState<Sporocilo | null>(null);

  if (!uporabnik) return null;
  const racunZGeslom = imaGeslo(uporabnik);

  async function izbranaSlika(dogodek: ChangeEvent<HTMLInputElement>) {
    const datoteka = dogodek.target.files?.[0];
    dogodek.target.value = "";
    if (!datoteka || !uporabnik) return;

    if (!DOVOLJENE_VRSTE_SLIK.includes(datoteka.type)) {
      setSlikaSporocilo({ besedilo: "Izberite sliko JPG, PNG ali WebP.", napaka: true });
      return;
    }
    if (datoteka.size > NAJVECJA_VELIKOST_SLIKE) {
      setSlikaSporocilo({ besedilo: "Slika je prevelika (največ 2 MB).", napaka: true });
      return;
    }

    setSlikaPoteka(true);
    setSlikaSporocilo(null);
    try {
      await naloziProfilnoSliko(uporabnik, datoteka);
      await osveziUporabnika();
      setSlikaSporocilo({ besedilo: "Profilna slika je posodobljena.", napaka: false });
    } catch (n) {
      setSlikaSporocilo({ besedilo: besediloNapake(n), napaka: true });
    } finally {
      setSlikaPoteka(false);
    }
  }

  async function odstraniSliko() {
    if (!uporabnik) return;
    setSlikaPoteka(true);
    setSlikaSporocilo(null);
    try {
      await odstraniProfilnoSliko(uporabnik);
      await osveziUporabnika();
      setSlikaSporocilo({ besedilo: "Profilna slika je odstranjena.", napaka: false });
    } catch (n) {
      setSlikaSporocilo({ besedilo: besediloNapake(n), napaka: true });
    } finally {
      setSlikaPoteka(false);
    }
  }

  async function oddajEposto(dogodek: FormEvent<HTMLFormElement>) {
    dogodek.preventDefault();
    if (!uporabnik) return;

    if (novaEposta.trim().toLowerCase() === uporabnik.email?.toLowerCase()) {
      setEpostaSporocilo({ besedilo: "To je že vaš trenutni e-poštni naslov.", napaka: true });
      return;
    }

    setEpostaPoteka(true);
    setEpostaSporocilo(null);
    try {
      await spremeniEposto(uporabnik, gesloZaEposto, novaEposta.trim());
      setEpostaSporocilo({
        besedilo: `Na ${novaEposta.trim()} smo poslali povezavo za potrditev. E-pošta se spremeni, ko jo potrdite.`,
        napaka: false,
      });
      setNovaEposta("");
      setGesloZaEposto("");
    } catch (n) {
      setEpostaSporocilo({ besedilo: besediloNapake(n), napaka: true });
    } finally {
      setEpostaPoteka(false);
    }
  }

  async function oddajGeslo(dogodek: FormEvent<HTMLFormElement>) {
    dogodek.preventDefault();
    if (!uporabnik) return;

    if (novoGeslo.length < NAJMANJSA_DOLZINA_GESLA) {
      setGesloSporocilo({
        besedilo: `Novo geslo mora imeti najmanj ${NAJMANJSA_DOLZINA_GESLA} znakov.`,
        napaka: true,
      });
      return;
    }
    if (novoGeslo !== ponovljenoGeslo) {
      setGesloSporocilo({ besedilo: "Novi gesli se ne ujemata.", napaka: true });
      return;
    }

    setGesloPoteka(true);
    setGesloSporocilo(null);
    try {
      await spremeniGeslo(uporabnik, trenutnoGeslo, novoGeslo);
      setGesloSporocilo({ besedilo: "Geslo je spremenjeno.", napaka: false });
      setTrenutnoGeslo("");
      setNovoGeslo("");
      setPonovljenoGeslo("");
    } catch (n) {
      setGesloSporocilo({ besedilo: besediloNapake(n), napaka: true });
    } finally {
      setGesloPoteka(false);
    }
  }

  return (
    <ProfilPostavitev
      naslov="Nastavitve profila"
      nazaj={{ pot: "/profil", oznaka: "Nazaj na profil" }}
      siroko
    >
      <section className="profil-kartica nastavitve-razdelek">
        <div className="nastavitve-opis">
          <h2>Profilna slika</h2>
          <p>JPG, PNG ali WebP, največ 2 MB.</p>
        </div>

        <div className="nastavitve-slika">
          <Avatar uporabnik={uporabnik} velikost={84} />
          <div className="nastavitve-gumbi">
            <input
              ref={izbirnik}
              type="file"
              accept={DOVOLJENE_VRSTE_SLIK.join(",")}
              hidden
              onChange={izbranaSlika}
            />
            <button
              className="button-primary"
              type="button"
              disabled={slikaPoteka}
              onClick={() => izbirnik.current?.click()}
            >
              {slikaPoteka ? "Nalagam ..." : "Naloži sliko"}
            </button>
            {uporabnik.photoURL && (
              <button
                className="nastavitve-sekundarni"
                type="button"
                disabled={slikaPoteka}
                onClick={odstraniSliko}
              >
                Odstrani
              </button>
            )}
          </div>
        </div>
        <Obvestilo sporocilo={slikaSporocilo} />
      </section>

      {racunZGeslom ? (
        <>
          <section className="profil-kartica nastavitve-razdelek">
            <div className="nastavitve-opis">
              <h2>E-poštni naslov</h2>
              <p>
                Trenutni naslov: <strong>{uporabnik.email}</strong>
              </p>
            </div>

            <form className="nastavitve-obrazec" onSubmit={oddajEposto}>
              <label>
                Nov e-poštni naslov
                <input
                  type="email"
                  value={novaEposta}
                  onChange={(e) => setNovaEposta(e.target.value)}
                  autoComplete="email"
                  required
                />
              </label>
              <label>
                Trenutno geslo
                <input
                  type="password"
                  value={gesloZaEposto}
                  onChange={(e) => setGesloZaEposto(e.target.value)}
                  autoComplete="current-password"
                  required
                />
              </label>
              <Obvestilo sporocilo={epostaSporocilo} />
              <button className="button-primary" type="submit" disabled={epostaPoteka}>
                {epostaPoteka ? "Pošiljam ..." : "Spremeni e-pošto"}
              </button>
            </form>
          </section>

          <section className="profil-kartica nastavitve-razdelek">
            <div className="nastavitve-opis">
              <h2>Geslo</h2>
              <p>Za spremembo vnesite trenutno geslo.</p>
            </div>

            <form className="nastavitve-obrazec" onSubmit={oddajGeslo}>
              <label>
                Trenutno geslo
                <input
                  type="password"
                  value={trenutnoGeslo}
                  onChange={(e) => setTrenutnoGeslo(e.target.value)}
                  autoComplete="current-password"
                  required
                />
              </label>
              <label>
                Novo geslo
                <input
                  type="password"
                  value={novoGeslo}
                  onChange={(e) => setNovoGeslo(e.target.value)}
                  autoComplete="new-password"
                  required
                />
              </label>
              <label>
                Ponovite novo geslo
                <input
                  type="password"
                  value={ponovljenoGeslo}
                  onChange={(e) => setPonovljenoGeslo(e.target.value)}
                  autoComplete="new-password"
                  required
                />
              </label>
              <Obvestilo sporocilo={gesloSporocilo} />
              <button className="button-primary" type="submit" disabled={gesloPoteka}>
                {gesloPoteka ? "Shranjujem ..." : "Spremeni geslo"}
              </button>
            </form>
          </section>
        </>
      ) : (
        <section className="profil-kartica nastavitve-razdelek">
          <div className="nastavitve-opis">
            <h2>E-pošta in geslo</h2>
            <p>
              Prijavljeni ste z Google računom ({uporabnik.email}). E-pošto in geslo
              spremenite v nastavitvah Google računa.
            </p>
          </div>
        </section>
      )}
    </ProfilPostavitev>
  );
}

export default NastavitveProfila;
