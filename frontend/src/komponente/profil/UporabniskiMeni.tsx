import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAvtentikacija } from "../avtentikacija/AvtentikacijaKontekst";
import { odjava } from "../../storitve/avtentikacija";
import Avatar from "./Avatar";
import "./UporabniskiMeni.css";

function UporabniskiMeni() {
  const { uporabnik } = useAvtentikacija();
  const navigiraj = useNavigate();
  const [odprt, setOdprt] = useState(false);
  const ovoj = useRef<HTMLDivElement>(null);
  const gumb = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!odprt) return;

    const priKliku = (dogodek: PointerEvent) => {
      if (!ovoj.current?.contains(dogodek.target as Node)) setOdprt(false);
    };
    const priTipki = (dogodek: KeyboardEvent) => {
      if (dogodek.key === "Escape") {
        setOdprt(false);
        gumb.current?.focus();
      }
    };

    document.addEventListener("pointerdown", priKliku);
    document.addEventListener("keydown", priTipki);
    return () => {
      document.removeEventListener("pointerdown", priKliku);
      document.removeEventListener("keydown", priTipki);
    };
  }, [odprt]);

  if (!uporabnik) return null;

  async function klikOdjava() {
    setOdprt(false);
    navigiraj("/");
    await odjava();
  }

  return (
    <div className="uporabniski-meni" ref={ovoj}>
      <button
        ref={gumb}
        className="uporabniski-meni-gumb"
        type="button"
        aria-haspopup="menu"
        aria-expanded={odprt}
        aria-label="Uporabniški meni"
        onClick={() => setOdprt((v) => !v)}
      >
        <Avatar uporabnik={uporabnik} velikost={40} />
      </button>

      {odprt && (
        <div className="uporabniski-meni-seznam" role="menu">
          <div className="uporabniski-meni-glava">
            <Avatar uporabnik={uporabnik} velikost={42} />
            <div>
              <strong>{uporabnik.displayName || "Uporabnik"}</strong>
              <small>{uporabnik.email}</small>
            </div>
          </div>

          <Link role="menuitem" to="/profil" onClick={() => setOdprt(false)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="9.5" />
              <circle cx="12" cy="10" r="3.2" />
              <path d="M6.2 18.4c1.3-2.2 3.4-3.4 5.8-3.4s4.5 1.2 5.8 3.4" />
            </svg>
            Ogled profila
          </Link>

          <Link role="menuitem" to="/profil/nastavitve" onClick={() => setOdprt(false)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
            </svg>
            Nastavitve profila
          </Link>

          <div className="uporabniski-meni-crta" />

          <button
            role="menuitem"
            type="button"
            className="uporabniski-meni-odjava"
            onClick={klikOdjava}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" />
              <path d="M15 16l4-4-4-4" />
              <path d="M19 12H9" />
            </svg>
            Odjava
          </button>
        </div>
      )}
    </div>
  );
}

export default UporabniskiMeni;
