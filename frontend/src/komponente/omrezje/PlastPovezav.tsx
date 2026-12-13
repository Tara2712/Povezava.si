import type { OpombaOmrezja, PovezavaOmrezja, Vozlisce } from "../../podatki/omrezje";
import type { Tocka } from "../../hooks/useMereGrafa";
import type { Povlek } from "../../hooks/usePovezovanje";

interface PlastPovezavProps {
  povezave: PovezavaOmrezja[];
  opombe: OpombaOmrezja[];
  povlek: Povlek | null;
  najdiVozlisce: (id: string) => Vozlisce | undefined;
  vOdstotkih: (x: number, y: number) => Tocka;
  sredisce: (vozlisce: Vozlisce) => Tocka;
  rob: (od: Vozlisce, do_: Tocka) => Tocka;
  jePovezavaZbledela: (povezava: PovezavaOmrezja) => boolean;
  jeOpombaZbledela: (opomba: OpombaOmrezja) => boolean;
}

function PlastPovezav({
  povezave,
  opombe,
  povlek,
  najdiVozlisce,
  vOdstotkih,
  sredisce,
  rob,
  jePovezavaZbledela,
  jeOpombaZbledela,
}: PlastPovezavProps) {
  const vlecenoVozlisce = povlek ? najdiVozlisce(povlek.izId) : undefined;

  return (
    <svg className="omrezje-povezave" aria-hidden="true">
      <defs>
        <marker
          id="omrezje-puscica"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="9"
          markerHeight="9"
          markerUnits="userSpaceOnUse"
          orient="auto"
        >
          <path d="M1 1 L9 5 L1 9 Z" className="omrezje-puscica-glava" />
        </marker>
      </defs>

      {povezave.map((povezava) => {
        const izVozlisca = najdiVozlisce(povezava.izVozliscaId);
        const vVozlisce = najdiVozlisce(povezava.vVozlisceId);
        if (!izVozlisca || !vVozlisce) return null;

        const zacetek = rob(izVozlisca, sredisce(vVozlisce));
        const konec = rob(vVozlisce, sredisce(izVozlisca));

        return (
          <line
            key={povezava.id}
            className={jePovezavaZbledela(povezava) ? "zbledelo" : undefined}
            x1={zacetek.x}
            y1={zacetek.y}
            x2={konec.x}
            y2={konec.y}
            markerEnd="url(#omrezje-puscica)"
          />
        );
      })}

      {opombe.map((opomba) => {
        const vozlisce = najdiVozlisce(opomba.vozlisceId);
        if (!vozlisce) return null;

        const sredinaOpombe = vOdstotkih(opomba.x, opomba.y);
        const zacetek = rob(vozlisce, sredinaOpombe);

        return (
          <line
            className={
              jeOpombaZbledela(opomba)
                ? "omrezje-povezava-opomba zbledelo"
                : "omrezje-povezava-opomba"
            }
            key={opomba.id}
            x1={zacetek.x}
            y1={zacetek.y}
            x2={sredinaOpombe.x}
            y2={sredinaOpombe.y}
          />
        );
      })}

      {povlek && vlecenoVozlisce && (
        <line
          className="omrezje-povezava-povlek"
          x1={rob(vlecenoVozlisce, povlek).x}
          y1={rob(vlecenoVozlisce, povlek).y}
          x2={povlek.x}
          y2={povlek.y}
          markerEnd="url(#omrezje-puscica)"
        />
      )}
    </svg>
  );
}

export default PlastPovezav;
