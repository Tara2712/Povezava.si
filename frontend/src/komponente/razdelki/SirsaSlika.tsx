import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import PovezavaVAplikacijo from "../avtentikacija/PovezavaVAplikacijo";
import IzometricnePloscice from "../vizualizacije/IzometricnePloscice";
import { TOCKE_SIRSE_SLIKE } from "../../podatki/sirsaSlika";
import "./SirsaSlika.css";

const KORAKOV = TOCKE_SIRSE_SLIKE.length;

function SirsaSlika() {
  const razdelek = useRef<HTMLElement>(null);
  const [aktivna, setAktivna] = useState(0);

  
  useEffect(() => {
    const ovoj = razdelek.current;
    if (!ovoj) return;

    const namizje = window.matchMedia(
      "(min-width: 701px) and (prefers-reduced-motion: no-preference)"
    );
    let okvirId = 0;

    const izracunaj = () => {
      okvirId = 0;
      if (!namizje.matches) return;

      const r = ovoj.getBoundingClientRect();
      const pot = r.height - window.innerHeight;
      if (pot <= 0) return;

      const napredek = Math.min(Math.max(-r.top / pot, 0), 0.9999);
      setAktivna(Math.floor(napredek * KORAKOV));
    };

    const priSkrolu = () => {
      if (!okvirId) okvirId = requestAnimationFrame(izracunaj);
    };

    izracunaj();
    window.addEventListener("scroll", priSkrolu, { passive: true });
    window.addEventListener("resize", priSkrolu);
    namizje.addEventListener("change", priSkrolu);

    return () => {
      window.removeEventListener("scroll", priSkrolu);
      window.removeEventListener("resize", priSkrolu);
      namizje.removeEventListener("change", priSkrolu);
      cancelAnimationFrame(okvirId);
    };
  }, []);

  function skociNaKorak(indeks: number) {
    const ovoj = razdelek.current;
    if (!ovoj) return;

    const pot = ovoj.offsetHeight - window.innerHeight;
    if (pot <= 0) return;

    const zacetek = ovoj.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({
      top: zacetek + ((indeks + 0.5) / KORAKOV) * pot,
      behavior: "smooth",
    });
  }

  return (
    <section
      className="big-picture-section temno"
      id="platforma"
      ref={razdelek}
      style={{ "--koraki": KORAKOV } as CSSProperties}
    >
      <div className="big-picture-sticky">
        <div className="section-container big-picture-grid">
          <div className="big-picture-visual">
            <IzometricnePloscice
              ploscice={TOCKE_SIRSE_SLIKE.map((t) => t.naslov)}
              aktivna={aktivna}
            />

            <div className="floating-note">
              <span className="floating-note-icon">✳</span>
              <div>
                <strong>Celovit pregled</strong>
                <small>Podatki na enem mestu</small>
              </div>
            </div>
          </div>

          <div className="big-picture-content">
            <span className="eyebrow">Povezani podatki</span>
            <h2>
              Poglejte širšo
              <br />
              <span>sliko.</span>
            </h2>
            <p>
              Posamezen podatek pove le del zgodbe. Ko jih povežemo, dobimo boljši
              vpogled v odnose med podjetji, osebami in poslovnim okoljem.
            </p>

            <div className="big-picture-stevec" aria-hidden="true">
              <span>{String(aktivna + 1).padStart(2, "0")}</span>
              <span className="big-picture-progres">
                <span style={{ width: `${((aktivna + 1) / KORAKOV) * 100}%` }} />
              </span>
              <span>{String(KORAKOV).padStart(2, "0")}</span>
            </div>

            <ol className="numbered-points">
              {TOCKE_SIRSE_SLIKE.map((tocka, indeks) => (
                <li key={tocka.stevilka}>
                  <button
                    type="button"
                    className={indeks === aktivna ? "aktivna" : undefined}
                    aria-current={indeks === aktivna ? "step" : undefined}
                    onClick={() => skociNaKorak(indeks)}
                  >
                    <span className="tocka-ploscica" aria-hidden="true" />
                    <span className="tocka-stevilka">{tocka.stevilka}</span>
                    <p>
                      <strong>{tocka.naslov}</strong> – {tocka.opis}
                    </p>
                  </button>
                </li>
              ))}
            </ol>

            <PovezavaVAplikacijo className="text-link" gostPot="/javna-omrezja">
              Preizkusite platformo <span>↗</span>
            </PovezavaVAplikacijo>
          </div>
        </div>
      </div>
    </section>
  );
}

export default SirsaSlika;
