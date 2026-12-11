import { useCallback, useRef, useState } from "react";
import StranskaVrstica from "../komponente/omrezje/StranskaVrstica";
import GlavaOmrezja from "../komponente/omrezje/GlavaOmrezja";
import type { StanjeShranjevanja } from "../komponente/omrezje/GlavaOmrezja";
import OrodnaVrstica from "../komponente/omrezje/OrodnaVrstica";
import PlatnoOmrezja from "../komponente/omrezje/PlatnoOmrezja";
import ZgodovinaOmrezja from "../komponente/omrezje/ZgodovinaOmrezja";
import { PRIVZETI_NASLOV_OMREZJA } from "../podatki/omrezje";
import type {
  BarvaElementa,
  OpombaOmrezja,
  PodatkiOmrezja,
  PovezavaOmrezja,
  Vozlisce,
} from "../podatki/omrezje";
import { shraniOmrezje } from "../storitve/omrezje";
import { izvoziOmrezjeVPdf } from "../storitve/izvozPdf";
import type { VsebinaRazlicice } from "../storitve/razliciceOmrezja";
import { naloziSlikoOsebe } from "../storitve/slikeOseb";
import type { RezultatIskanja } from "../storitve/omrezje";
import "../style/Omrezje.css";

const STOLPCI_X = [22, 50, 78];
const VRSTICE_Y = [
  [26, 62, 26],
  [78, 40, 78],
  [52, 82, 52],
];

function izracunajPolozaj(indeks: number) {
  const zamik = Math.floor(indeks / 9) * 4;
  const stolpec = indeks % 3;
  const vrstica = Math.floor(indeks / 3) % 3;

  return {
    x: Math.min(STOLPCI_X[stolpec] + zamik, 92),
    y: Math.min(VRSTICE_Y[vrstica][stolpec] + zamik, 92),
  };
}

function prostiPolozaj(vozlisca: Vozlisce[]) {
  for (let indeks = 0; ; indeks++) {
    const polozaj = izracunajPolozaj(indeks);
    const zasedeno = vozlisca.some((v) => v.x === polozaj.x && v.y === polozaj.y);
    if (!zasedeno || indeks > vozlisca.length) return polozaj;
  }
}

function besediloNapakeShranjevanja(napaka: unknown): string {
  const koda =
    typeof napaka === "object" && napaka !== null && "code" in napaka
      ? String((napaka as { code: unknown }).code)
      : "";

  if (["PGRST301", "PGRST303", "42501"].includes(koda)) {
    return "Shranjevanje ni uspelo: strežnik ne prepozna prijave.";
  }
  if (koda === "PGRST116") {
    return "Shranjevanje ni uspelo: omrežja ni mogoče posodobiti.";
  }

  return "Shranjevanje ni uspelo. Poskusite znova.";
}

export interface ZacetnoOmrezje {
  id: string;
  podatki: PodatkiOmrezja;
}

interface OmrezjeProps {
  zacetno?: ZacetnoOmrezje;
}

function Omrezje({ zacetno }: OmrezjeProps) {
  const [vozlisca, setVozlisca] = useState<Vozlisce[]>(zacetno?.podatki.vozlisca ?? []);
  const [povezave, setPovezave] = useState<PovezavaOmrezja[]>(zacetno?.podatki.povezave ?? []);
  const [opombe, setOpombe] = useState<OpombaOmrezja[]>(zacetno?.podatki.opombe ?? []);
  const [pripenjanje, setPripenjanje] = useState(false);
  const [naslov, setNaslov] = useState(zacetno?.podatki.naslov ?? "");
  const naslovRef = useRef<HTMLInputElement>(null);
  const [jeJavno, setJeJavno] = useState(zacetno?.podatki.javno ?? false);
  const [zapiski, setZapiski] = useState(zacetno?.podatki.zapiski ?? "");
  const [omrezjeId, setOmrezjeId] = useState<string | null>(zacetno?.id ?? null);
  const [stanje, setStanje] = useState<StanjeShranjevanja>("mirovanje");
  const [sporocilo, setSporocilo] = useState("");
  const [zgodovinaOdprta, setZgodovinaOdprta] = useState(false);

  async function shrani() {
    const ocisceniNaslov = naslov.trim();
    if (!ocisceniNaslov || ocisceniNaslov === PRIVZETI_NASLOV_OMREZJA) {
      setStanje("napaka");
      setSporocilo("Pred shranjevanjem vpišite naslov omrežja.");
      naslovRef.current?.focus();
      return;
    }

    setStanje("shranjujem");
    setSporocilo("");

    try {
      const id = await shraniOmrezje(
        {
          naslov: ocisceniNaslov,
          javno: jeJavno,
          zapiski,
          vozlisca,
          povezave,
          opombe,
        },
        omrezjeId,
      );

      setOmrezjeId(id);
      setStanje("shranjeno");
      setSporocilo(`Shranjeno ob ${new Date().toLocaleTimeString("sl-SI")}`);
    } catch (n) {
      console.error(n);
      setStanje("napaka");
      setSporocilo(besediloNapakeShranjevanja(n));
    }
  }

  async function obnoviRazlicico(vsebina: VsebinaRazlicice) {
    if (!omrezjeId) return;

    await shraniOmrezje({ ...vsebina, javno: jeJavno }, omrezjeId);

    setNaslov(vsebina.naslov);
    setZapiski(vsebina.zapiski);
    setVozlisca(vsebina.vozlisca);
    setPovezave(vsebina.povezave);
    setOpombe(vsebina.opombe);
    setPripenjanje(false);
    setStanje("shranjeno");
    setSporocilo(`Različica obnovljena ob ${new Date().toLocaleTimeString("sl-SI")}`);
  }

  const dodajPovezavo = useCallback(
    (izId: string, vId: string): string | null => {
      const jeDvojnik = povezave.some(
        (p) =>
          (p.izVozliscaId === izId && p.vVozlisceId === vId) ||
          (p.izVozliscaId === vId && p.vVozlisceId === izId),
      );
      if (izId === vId || jeDvojnik) return null;

      const id = crypto.randomUUID();
      setPovezave((prejsnje) => [
        ...prejsnje,
        { id, izVozliscaId: izId, vVozlisceId: vId, oznaka: "" },
      ]);
      return id;
    },
    [povezave],
  );

  function nastaviOznako(povezavaId: string, oznaka: string) {
    setPovezave((prejsnje) =>
      prejsnje.map((p) => (p.id === povezavaId ? { ...p, oznaka } : p)),
    );
  }

  function izbrisiPovezavo(povezavaId: string) {
    setPovezave((prejsnje) => prejsnje.filter((p) => p.id !== povezavaId));
  }

  function pripniOpombo(vozlisceId: string): string | null {
    const vozlisce = vozlisca.find((v) => v.id === vozlisceId);
    if (!vozlisce) return null;

    const stevilo = opombe.filter((o) => o.vozlisceId === vozlisceId).length;
    const naDesno = vozlisce.x < 60;
    const id = crypto.randomUUID();

    setOpombe((prejsnje) => [
      ...prejsnje,
      {
        id,
        vozlisceId,
        besedilo: "",
        x: Math.min(Math.max(vozlisce.x + (naDesno ? 17 : -17), 10), 90),
        y: Math.min(Math.max(vozlisce.y - 16 + stevilo * 20, 10), 90),
      },
    ]);
    setPripenjanje(false);
    return id;
  }

  const preklicPripenjanja = useCallback(() => setPripenjanje(false), []);

  function nastaviBesediloOpombe(opombaId: string, besedilo: string) {
    setOpombe((prejsnje) =>
      besedilo
        ? prejsnje.map((o) => (o.id === opombaId ? { ...o, besedilo } : o))
        : prejsnje.filter((o) => o.id !== opombaId),
    );
  }

  function premakniOpombo(opombaId: string, x: number, y: number) {
    setOpombe((prejsnje) => prejsnje.map((o) => (o.id === opombaId ? { ...o, x, y } : o)));
  }

  function premakniVozlisce(vozlisceId: string, x: number, y: number) {
    const staro = vozlisca.find((v) => v.id === vozlisceId);
    if (!staro) return;

    const dx = x - staro.x;
    const dy = y - staro.y;
    const omeji = (vrednost: number) => Math.min(Math.max(vrednost, 6), 94);

    setVozlisca((prejsnja) => prejsnja.map((v) => (v.id === vozlisceId ? { ...v, x, y } : v)));
    setOpombe((prejsnje) =>
      prejsnje.map((o) =>
        o.vozlisceId === vozlisceId ? { ...o, x: omeji(o.x + dx), y: omeji(o.y + dy) } : o,
      ),
    );
  }

  async function nastaviSlikoVozlisca(vozlisceId: string, datoteka: File | null) {
    const slika = datoteka ? await naloziSlikoOsebe(datoteka) : undefined;
    setVozlisca((prejsnja) =>
      prejsnja.map((v) => (v.id === vozlisceId ? { ...v, slika } : v)),
    );
  }

  function nastaviBarvo(
    vrsta: "vozlisce" | "opomba",
    id: string,
    barva: BarvaElementa | undefined,
  ) {
    if (vrsta === "vozlisce") {
      setVozlisca((prejsnja) => prejsnja.map((v) => (v.id === id ? { ...v, barva } : v)));
    } else {
      setOpombe((prejsnje) => prejsnje.map((o) => (o.id === id ? { ...o, barva } : o)));
    }
  }

  function izbrisiOpombo(opombaId: string) {
    setOpombe((prejsnje) => prejsnje.filter((o) => o.id !== opombaId));
  }

    function odstraniVozlisce(vozlisceId: string) {
      setVozlisca((prejsnja) => prejsnja.filter((v) => v.id !== vozlisceId));
      setPovezave((prejsnje) =>
        prejsnje.filter((p) => p.izVozliscaId !== vozlisceId && p.vVozlisceId !== vozlisceId),
      );
      setOpombe((prejsnje) => prejsnje.filter((o) => o.vozlisceId !== vozlisceId));
    }

  function dodajVozlisce(rezultat: RezultatIskanja) {
    setVozlisca((prejsnja) => {
      if (prejsnja.some((vozlisce) => vozlisce.id === rezultat.id)) return prejsnja;

      return [
        ...prejsnja,
        {
          id: rezultat.id,
          ime: rezultat.ime,
          vrsta: rezultat.vrsta,
          izvor: rezultat.izvor ?? "baza",
          ...prostiPolozaj(prejsnja),
        },
      ];
    });
  }

  return (
    <main className="omrezje">
      <StranskaVrstica />

      <div className="omrezje-vsebina">
        <GlavaOmrezja
          naslov={naslov}
          naslovRef={naslovRef}
          priSpremembiNaslova={(novNaslov) => {
            setNaslov(novNaslov);
            if (stanje === "napaka" && novNaslov.trim()) {
              setStanje("mirovanje");
              setSporocilo("");
            }
          }}
          priShranjevanju={shrani}
          priIzvozu={() =>
            izvoziOmrezjeVPdf({
              naslov,
              javno: jeJavno,
              zapiski,
              vozlisca,
              povezave,
              opombe,
            })
          }
          priZgodovini={omrezjeId ? () => setZgodovinaOdprta(true) : undefined}
          stanje={stanje}
          sporocilo={sporocilo}
        />
        <OrodnaVrstica
          dodaniId={vozlisca.map((vozlisce) => vozlisce.id)}
          priIzbiri={dodajVozlisce}
          pripenjanje={pripenjanje}
          priPreklopuPripenjanja={() => setPripenjanje((vklopljeno) => !vklopljeno)}
        />
        <PlatnoOmrezja
          vozlisca={vozlisca}
          povezave={povezave}
          opombe={opombe}
          jeJavno={jeJavno}
          priPreklopuJavno={() => setJeJavno((vklopljeno) => !vklopljeno)}
          zapiski={zapiski}
          priSpremembiZapiskov={setZapiski}
          pripenjanje={pripenjanje}
          priPripetjuOpombe={pripniOpombo}
          priPreklicuPripenjanja={preklicPripenjanja}
          priBesediluOpombe={nastaviBesediloOpombe}
          priPremikuOpombe={premakniOpombo}
          priBrisanjuOpombe={izbrisiOpombo}
          priPovezavi={dodajPovezavo}
          priOznaki={nastaviOznako}
          priBrisanjuPovezave={izbrisiPovezavo}
          priOdstranitviVozlisca={odstraniVozlisce}
          priPremikuVozlisca={premakniVozlisce}
          priSlikiVozlisca={nastaviSlikoVozlisca}
          priBarvi={nastaviBarvo}
        />
      </div>

      {zgodovinaOdprta && omrezjeId && (
        <ZgodovinaOmrezja
          omrezjeId={omrezjeId}
          priObnovi={obnoviRazlicico}
          priZapiranju={() => setZgodovinaOdprta(false)}
        />
      )}
    </main>
  );
}

export default Omrezje;
