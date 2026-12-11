import { useRef, useState } from "react";
import type { ChangeEvent, MouseEvent, PointerEvent, RefObject } from "react";
import IkonaOseba from "../vizualizacije/IkonaOseba";
import IkonaPodjetje from "../vizualizacije/IkonaPodjetje";
import PovecavaSlike from "./PovecavaSlike";
import { razredBarve } from "./filterElementov";
import type { Vozlisce } from "../../podatki/omrezje";
import type { PodrobnostiVozlisca } from "../../storitve/podrobnostiVozlisc";

interface VozlisceOmrezjaProps {
  vozlisce: Vozlisce;
  jeCilj: boolean;
  priZacetkuPovezave: (dogodek: PointerEvent<HTMLButtonElement>, id: string) => void;
  priKliku?: () => void;
  priOdstranitvi: (id: string) => void;
  grafRef: RefObject<HTMLDivElement | null>;
  priPremiku?: (id: string, x: number, y: number) => void;
  podrobnosti?: PodrobnostiVozlisca;
  priSliki?: (id: string, datoteka: File | null) => Promise<void>;
  zbledelo?: boolean;
  priDesnemKliku?: (dogodek: MouseEvent<HTMLDivElement>, id: string) => void;
}

function VozlisceOmrezja({
  vozlisce,
  jeCilj,
  priZacetkuPovezave,
  priKliku,
  priOdstranitvi,
  grafRef,
  priPremiku,
  podrobnosti,
  priSliki,
  zbledelo = false,
  priDesnemKliku,
}: VozlisceOmrezjaProps) {
  const [jeVlecenje, setJeVlecenje] = useState(false);
  const [nalagamSliko, setNalagamSliko] = useState(false);
  const [napakaSlike, setNapakaSlike] = useState("");
  const [povecava, setPovecava] = useState(false);
  const zamik = useRef({ x: 0, y: 0 });
  const zacetek = useRef<{ x: number; y: number; naSliki: boolean } | null>(null);
  const izbiraSlikeRef = useRef<HTMLInputElement>(null);

  const jeOseba = vozlisce.vrsta === "oseba";
  let razred = "omrezje-vozlisce";
  if (vozlisce.izvor === "uporabnik") razred += " omrezje-vozlisce-dodano";
  if (jeCilj) razred += " omrezje-vozlisce-cilj";
  if (priPremiku) razred += " premicno";
  if (jeVlecenje) razred += " vlecenje";
  if (zbledelo) razred += " zbledelo";
  razred += razredBarve(vozlisce.barva);

  function kazalecKotOdstotek(dogodek: PointerEvent<HTMLElement>) {
    const okvir = grafRef.current?.getBoundingClientRect();
    if (!okvir) return null;

    return {
      x: ((dogodek.clientX - okvir.left) / okvir.width) * 100,
      y: ((dogodek.clientY - okvir.top) / okvir.height) * 100,
    };
  }

  function zacniVlecenje(dogodek: PointerEvent<HTMLDivElement>) {
    if (dogodek.button !== 0) return;
    zacetek.current = {
      x: dogodek.clientX,
      y: dogodek.clientY,
      naSliki: (dogodek.target as HTMLElement).classList.contains("omrezje-vozlisce-slika"),
    };
    if (!priPremiku) return;
    const kazalec = kazalecKotOdstotek(dogodek);
    if (!kazalec) return;

    dogodek.preventDefault();
    dogodek.currentTarget.setPointerCapture(dogodek.pointerId);
    zamik.current = { x: vozlisce.x - kazalec.x, y: vozlisce.y - kazalec.y };
    setJeVlecenje(true);
  }

  async function spremeniSliko(datoteka: File | null) {
    if (!priSliki) return;
    setNalagamSliko(true);
    setNapakaSlike("");
    try {
      await priSliki(vozlisce.id, datoteka);
    } catch (napaka) {
      console.error(napaka);
      setNapakaSlike(napaka instanceof Error && napaka.message ? napaka.message : "Slike ni bilo mogoče naložiti.");
    } finally {
      setNalagamSliko(false);
    }
  }

  function izbranaSlika(dogodek: ChangeEvent<HTMLInputElement>) {
    const datoteka = dogodek.target.files?.[0];
    dogodek.target.value = "";
    if (datoteka) void spremeniSliko(datoteka);
  }

  const ustaviVlecenje = (dogodek: PointerEvent) => dogodek.stopPropagation();

  function vleci(dogodek: PointerEvent<HTMLDivElement>) {
    if (!jeVlecenje || !priPremiku) return;
    const kazalec = kazalecKotOdstotek(dogodek);
    if (!kazalec) return;

    const omeji = (vrednost: number) => Math.min(Math.max(vrednost, 6), 94);
    priPremiku(
      vozlisce.id,
      omeji(kazalec.x + zamik.current.x),
      omeji(kazalec.y + zamik.current.y),
    );
  }

  return (
    <div
      className={razred}
      data-vozlisce-id={vozlisce.id}
      onClick={priKliku}
      onPointerDown={zacniVlecenje}
      onContextMenu={
        priDesnemKliku
          ? (dogodek) => {
              dogodek.preventDefault();
              setJeVlecenje(false);
              priDesnemKliku(dogodek, vozlisce.id);
            }
          : undefined
      }
      onPointerMove={vleci}
      onPointerUp={(dogodek) => {
        setJeVlecenje(false);
        const z = zacetek.current;
        zacetek.current = null;
        const brezPremika =
          z && Math.hypot(dogodek.clientX - z.x, dogodek.clientY - z.y) < 4;
        if (z?.naSliki && brezPremika && vozlisce.slika && !priKliku) setPovecava(true);
      }}
      onPointerCancel={() => setJeVlecenje(false)}
      title={podrobnosti?.namig ?? vozlisce.ime}
      style={{ left: `${vozlisce.x}%`, top: `${vozlisce.y}%` }}
    >
      <span className="omrezje-vozlisce-ikona">
        {jeOseba && vozlisce.slika ? (
          <img className="omrezje-vozlisce-slika" src={vozlisce.slika} alt="" />
        ) : jeOseba ? (
          <IkonaOseba velikost={16} />
        ) : (
          <IkonaPodjetje velikost={16} />
        )}
      </span>
      <div>
        <strong>{vozlisce.ime}</strong>
        <small>{jeOseba ? "Oseba" : "Podjetje"}</small>
        {podrobnosti?.vrstice.map((vrstica) => (
          <small className="omrezje-vozlisce-podatek" key={vrstica}>
            {vrstica}
          </small>
        ))}

        {jeOseba && priSliki && (
          <span className="omrezje-vozlisce-slika-gumbi">
            <button
              type="button"
              disabled={nalagamSliko}
              onPointerDown={ustaviVlecenje}
              onClick={(dogodek) => {
                dogodek.stopPropagation();
                izbiraSlikeRef.current?.click();
              }}
            >
              {nalagamSliko ? "Nalagam ..." : vozlisce.slika ? "Zamenjaj sliko" : "Dodaj sliko"}
            </button>
            {vozlisce.slika && !nalagamSliko && (
              <button
                type="button"
                onPointerDown={ustaviVlecenje}
                onClick={(dogodek) => {
                  dogodek.stopPropagation();
                  void spremeniSliko(null);
                }}
              >
                Odstrani
              </button>
            )}
            <input
              ref={izbiraSlikeRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              onChange={izbranaSlika}
            />
          </span>
        )}
        {povecava && vozlisce.slika && (
          <PovecavaSlike
            slika={vozlisce.slika}
            ime={vozlisce.ime}
            priZapiranju={() => setPovecava(false)}
          />
        )}
        {napakaSlike && (
          <small className="omrezje-vozlisce-napaka" role="alert">
            {napakaSlike}
          </small>
        )}
      </div>

      <button
        className="omrezje-vozlisce-odstrani"
        type="button"
        aria-label={`Odstrani iz grafa: ${vozlisce.ime}`}
        title="Odstrani iz grafa"
        onPointerDown={(dogodek) => dogodek.stopPropagation()}
        onClick={(dogodek) => {
          dogodek.stopPropagation();
          priOdstranitvi(vozlisce.id);
        }}
      >
        ×
      </button>

      <button
        className="omrezje-vozlisce-puscica"
        type="button"
        aria-label={`Povleci povezavo iz: ${vozlisce.ime}`}
        title="Povleci do drugega elementa"
        onPointerDown={(dogodek) => {
          dogodek.stopPropagation();
          priZacetkuPovezave(dogodek, vozlisce.id);
        }}
      >
        →
      </button>
    </div>
  );
}

export default VozlisceOmrezja;