import { useEffect, useRef } from "react";
import PovezavaVAplikacijo from "../avtentikacija/PovezavaVAplikacijo";
import OmrezjeVizual from "../vizualizacije/OmrezjeVizual";
import "./Junak.css";

function Junak() {
  const razdelek = useRef<HTMLElement>(null);
  const balon = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ovoj = razdelek.current;
    const krog = balon.current;
    if (!ovoj || !krog) return;

    const dovoljeno = window.matchMedia(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)"
    );
    if (!dovoljeno.matches) return;

    const okvir = ovoj.getBoundingClientRect();
    let ciljX = okvir.width * 0.7;
    let ciljY = okvir.height * 0.4;
    let x = ciljX;
    let y = ciljY;
    let okvirId = 0;

    const premakni = () => {
      x += (ciljX - x) * 0.08;
      y += (ciljY - y) * 0.08;
      krog.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
      okvirId = requestAnimationFrame(premakni);
    };

    const priPremiku = (dogodek: PointerEvent) => {
      const r = ovoj.getBoundingClientRect();
      ciljX = dogodek.clientX - r.left;
      ciljY = dogodek.clientY - r.top;
    };

    ovoj.classList.add("balon-aktiven");
    ovoj.addEventListener("pointermove", priPremiku);
    okvirId = requestAnimationFrame(premakni);

    return () => {
      ovoj.removeEventListener("pointermove", priPremiku);
      ovoj.classList.remove("balon-aktiven");
      cancelAnimationFrame(okvirId);
    };
  }, []);

  return (
    <section className="hero-ovoj temno" id="home" ref={razdelek}>
      <div className="hero-balon" ref={balon} aria-hidden="true" />
      <div className="hero-mreza" aria-hidden="true" />

      <div className="hero section-container">
        <div className="hero-content">
          <span className="eyebrow hero-eyebrow">Javni podatki · Povezave · Omrežja</span>

          <h1>
            Odkrijte povezave.
            <br />
            <span>Ustvarite svoje povezave.</span>
          </h1>

          <p className="hero-description">
            Povezava.si združuje javno dostopne podatke o podjetjih in osebah ter
            jih spreminja v pregledno mrežo informacij in povezav.
          </p>

          <div className="hero-actions">
            <PovezavaVAplikacijo className="button-lime">
              Raziščite povezave <span>↗</span>
            </PovezavaVAplikacijo>
          </div>

          <div className="hero-note">
            <span className="hero-note-icon">✓</span>
            Temelji na javno dostopnih podatkih
          </div>
        </div>

        <div className="hero-visual">
          <OmrezjeVizual />
        </div>
      </div>

      <div className="hero-skrol section-container" aria-hidden="true">
        <span className="hero-skrol-ikona">↓</span>
        Odkrijte več
      </div>
    </section>
  );
}

export default Junak;
