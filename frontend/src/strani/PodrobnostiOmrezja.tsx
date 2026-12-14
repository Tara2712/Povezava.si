import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAvtentikacija } from "../komponente/avtentikacija/AvtentikacijaKontekst";
import Legenda from "../komponente/omrezje/Legenda";
import OgledOmrezja from "../komponente/omrezje/OgledOmrezja";
import ProfilPostavitev from "../komponente/profil/ProfilPostavitev";
import Omrezje from "./Omrezje";
import { pridobiOmrezjePoId } from "../storitve/podrobnostiOmrezja";
import type { PodrobnostiOmrezja as Podrobnosti } from "../storitve/podrobnostiOmrezja";
import { izvoziOmrezjeVPdf } from "../storitve/izvozPdf";
import "../style/PodrobnostiOmrezja.css";

type Nalaganje =
  | { stanje: "nalagam" }
  | { stanje: "ni-najdeno" }
  | { stanje: "napaka" }
  | { stanje: "naloženo"; omrezje: Podrobnosti };

function oblikujDatum(datum: string) {
  return new Date(datum).toLocaleDateString("sl-SI", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function jeNiNajdeno(napaka: unknown) {
  const koda =
    typeof napaka === "object" && napaka !== null && "code" in napaka
      ? String((napaka as { code: unknown }).code)
      : "";

  return koda === "PGRST116" || koda === "22P02";
}

interface OmrezjeZaIdProps {
  id: string;
}

function OmrezjeZaId({ id }: OmrezjeZaIdProps) {
  const { uporabnik } = useAvtentikacija();
  const [nalaganje, setNalaganje] = useState<Nalaganje>({ stanje: "nalagam" });
  const [izvazam, setIzvazam] = useState(false);
  const [napakaIzvoza, setNapakaIzvoza] = useState(false);

  useEffect(() => {
    let preklicano = false;

    pridobiOmrezjePoId(id)
      .then((omrezje) => {
        if (!preklicano) setNalaganje({ stanje: "naloženo", omrezje });
      })
      .catch((n) => {
        console.error(n);
        if (!preklicano) setNalaganje({ stanje: jeNiNajdeno(n) ? "ni-najdeno" : "napaka" });
      });

    return () => {
      preklicano = true;
    };
  }, [id]);

  if (nalaganje.stanje === "naloženo" && nalaganje.omrezje.avtorId === uporabnik?.uid) {
    return <Omrezje zacetno={{ id: nalaganje.omrezje.id, podatki: nalaganje.omrezje.podatki }} />;
  }

  async function izvozi(omrezje: Podrobnosti) {
    setIzvazam(true);
    setNapakaIzvoza(false);
    try {
      await izvoziOmrezjeVPdf(omrezje.podatki);
    } catch {
      setNapakaIzvoza(true);
    } finally {
      setIzvazam(false);
    }
  }

  const naslov = nalaganje.stanje === "naloženo" ? nalaganje.omrezje.podatki.naslov : "Omrežje";

  return (
    <ProfilPostavitev naslov={naslov} nazaj={{ pot: "/javna-omrezja", oznaka: "Javna omrežja" }} siroko>
      {nalaganje.stanje === "nalagam" && (
        <section className="profil-kartica">
          <p className="profil-sporocilo">Nalagam omrežje ...</p>
        </section>
      )}

      {nalaganje.stanje === "napaka" && (
        <section className="profil-kartica">
          <p className="profil-sporocilo napaka">Omrežja ni bilo mogoče naložiti.</p>
        </section>
      )}

      {nalaganje.stanje === "ni-najdeno" && (
        <section className="profil-kartica">
          <div className="profil-prazno">
            <p>Omrežje ne obstaja ali ni javno.</p>
            <Link className="text-link-temen" to="/javna-omrezja">
              Poglejte javna omrežja ↗
            </Link>
          </div>
        </section>
      )}

      {nalaganje.stanje === "naloženo" && (
        <section className="profil-kartica">
          <div className="podrobnosti-glava">
            <div>
              <strong>{nalaganje.omrezje.avtorIme}</strong>
              <small>
                {nalaganje.omrezje.podatki.vozlisca.length} vozlišč ·{" "}
                {nalaganje.omrezje.podatki.povezave.length} povezav · posodobljeno{" "}
                {oblikujDatum(nalaganje.omrezje.posodobljeno)}
              </small>
            </div>

            <div className="profil-omrezje-desno">
              {napakaIzvoza && (
                <span className="profil-izvoz-napaka" role="status">
                  Izvoz ni uspel
                </span>
              )}
              <span className="profil-oznaka">Samo ogled</span>
              <button
                className="profil-izvoz"
                type="button"
                disabled={izvazam}
                onClick={() => izvozi(nalaganje.omrezje)}
                aria-label="Izvozi omrežje v PDF"
              >
                {izvazam ? "Izvažam ..." : "PDF"}
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
                </svg>
              </button>
            </div>
          </div>

          {nalaganje.omrezje.podatki.vozlisca.length > 0 ? (
            <OgledOmrezja
              vozlisca={nalaganje.omrezje.podatki.vozlisca}
              povezave={nalaganje.omrezje.podatki.povezave}
              opombe={nalaganje.omrezje.podatki.opombe}
              omrezjeId={nalaganje.omrezje.id}
            />
          ) : (
            <p className="ogled-prazno">Omrežje nima vozlišč.</p>
          )}

          <div className="podrobnosti-spodaj">
            <Legenda />

            {nalaganje.omrezje.podatki.zapiski.trim() && (
              <div className="podrobnosti-zapiski">
                <span>Zapiski</span>
                <p>{nalaganje.omrezje.podatki.zapiski}</p>
              </div>
            )}
          </div>
        </section>
      )}
    </ProfilPostavitev>
  );
}

function PodrobnostiOmrezja() {
  const { id } = useParams<{ id: string }>();

  return id ? <OmrezjeZaId key={id} id={id} /> : null;
}

export default PodrobnostiOmrezja;
