import type { CSSProperties } from "react";
import "./IzometricnePloscice.css";

interface IzometricnePlosciceProps {
  ploscice: string[];
  aktivna: number;
}

const OZNAKE = ["⌕", "◎", "⌘", "↗"];

function IzometricnePloscice({ ploscice, aktivna }: IzometricnePlosciceProps) {
  const skupaj = ploscice.length;

  return (
    <div className="iso-oder" aria-hidden="true">
      <div className="iso-senca" />
      <div className="iso-sklad">
        {ploscice.map((naslov, indeks) => {
          const stanje =
            indeks < aktivna ? "mimo" : indeks === aktivna ? "aktivna" : "caka";

          return (
            <div
              key={naslov}
              className={`iso-ploscica iso-${stanje}`}
              style={{ "--nivo": skupaj - 1 - indeks } as CSSProperties}
            >
              <div className="iso-povrsina">
                <span className="iso-stevilka">
                  {String(indeks + 1).padStart(2, "0")}
                </span>
                <span className="iso-ikona">{OZNAKE[indeks % OZNAKE.length]}</span>
                <span className="iso-naslov">{naslov}</span>
                <span className="iso-mreza" />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default IzometricnePloscice;
