import { useState } from "react";
import type { RefObject } from "react";
import UporabniskiMeni from "../profil/UporabniskiMeni";
import IkonaPisalo from "../vizualizacije/IkonaPisalo";
import "./GlavaOmrezja.css";

export type StanjeShranjevanja = "mirovanje" | "shranjujem" | "shranjeno" | "napaka";

interface GlavaOmrezjaProps {
  naslov: string;
  naslovRef?: RefObject<HTMLInputElement | null>;
  priSpremembiNaslova: (naslov: string) => void;
  priShranjevanju: () => void;
  priIzvozu: () => Promise<void>;
  priZgodovini?: () => void;
  stanje: StanjeShranjevanja;
  sporocilo: string;
}

function GlavaOmrezja({
  naslov,
  naslovRef,
  priSpremembiNaslova,
  priShranjevanju,
  priIzvozu,
  priZgodovini,
  stanje,
  sporocilo,
}: GlavaOmrezjaProps) {
  const [izvazam, setIzvazam] = useState(false);
  const [napakaIzvoza, setNapakaIzvoza] = useState(false);

  async function izvozi() {
    setIzvazam(true);
    setNapakaIzvoza(false);
    try {
      await priIzvozu();
    } catch {
      setNapakaIzvoza(true);
    } finally {
      setIzvazam(false);
    }
  }

  return (
    <div className="omrezje-glava">
      <label className="omrezje-naslov-vrstica" title="Kliknite za spremembo naslova">
        <span className="omrezje-naslov-ikona">
          <IkonaPisalo />
        </span>
        <span className="omrezje-naslov-okvir" data-vrednost={naslov || "Vpišite naslov omrežja"}>
          <input
            ref={naslovRef}
            className="omrezje-naslov"
            value={naslov}
            maxLength={120}
            placeholder="Vpišite naslov omrežja"
            aria-label="Naslov omrežja"
            onChange={(e) => priSpremembiNaslova(e.target.value)}
          />
        </span>
      </label>

      <div className="omrezje-glava-desno">
        {napakaIzvoza && (
          <span className="omrezje-stanje napaka" role="status">
            Izvoz ni uspel.
          </span>
        )}

        {sporocilo && (
          <span
            className={stanje === "napaka" ? "omrezje-stanje napaka" : "omrezje-stanje"}
            role="status"
          >
            {sporocilo}
          </span>
        )}

        {priZgodovini && (
          <button className="omrezje-gumb omrezje-gumb-izvoz" type="button" onClick={priZgodovini}>
            Zgodovina
          </button>
        )}

        <button
          className="omrezje-gumb omrezje-gumb-izvoz"
          type="button"
          disabled={izvazam}
          onClick={izvozi}
        >
          {izvazam ? "Izvažam ..." : "Izvozi PDF"}
        </button>

        <button
          className="button-primary omrezje-gumb"
          type="button"
          disabled={stanje === "shranjujem"}
          onClick={priShranjevanju}
        >
          {stanje === "shranjujem" ? "Shranjujem ..." : "Shrani"}
        </button>

        <UporabniskiMeni />
      </div>
    </div>
  );
}

export default GlavaOmrezja;
