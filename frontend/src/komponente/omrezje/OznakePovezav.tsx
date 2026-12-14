import OznakaPovezave from "./OznakaPovezave";
import type { PovezavaOmrezja, Vozlisce } from "../../podatki/omrezje";
import type { Tocka } from "../../hooks/useMereGrafa";

interface OznakePovezavProps {
  povezave: PovezavaOmrezja[];
  urejanjeId: string | null;
  najdiVozlisce: (id: string) => Vozlisce | undefined;
  sredisce: (vozlisce: Vozlisce) => Tocka;
  rob: (od: Vozlisce, do_: Tocka) => Tocka;
  jePovezavaZbledela: (povezava: PovezavaOmrezja) => boolean;
  priUrejanju: (povezavaId: string | null) => void;
  priOznaki: (povezavaId: string, oznaka: string) => void;
  priBrisanjuPovezave: (povezavaId: string) => void;
}

function OznakePovezav({
  povezave,
  urejanjeId,
  najdiVozlisce,
  sredisce,
  rob,
  jePovezavaZbledela,
  priUrejanju,
  priOznaki,
  priBrisanjuPovezave,
}: OznakePovezavProps) {
  return povezave.map((povezava) => {
    const izVozlisca = najdiVozlisce(povezava.izVozliscaId);
    const vVozlisce = najdiVozlisce(povezava.vVozlisceId);
    if (!izVozlisca || !vVozlisce) return null;
    const zacetek = rob(izVozlisca, sredisce(vVozlisce));
    const konec = rob(vVozlisce, sredisce(izVozlisca));

    return (
      <OznakaPovezave
        key={povezava.id}
        oznaka={povezava.oznaka}
        x={(zacetek.x + konec.x) / 2}
        y={(zacetek.y + konec.y) / 2}
        urejanje={urejanjeId === povezava.id}
        priZacetkuUrejanja={() => priUrejanju(povezava.id)}
        priShranitvi={(besedilo) => {
          priOznaki(povezava.id, besedilo);
          priUrejanju(null);
        }}
        priPreklicu={() => priUrejanju(null)}
        priBrisanju={() => priBrisanjuPovezave(povezava.id)}
        zbledelo={jePovezavaZbledela(povezava)}
      />
    );
  });
}

export default OznakePovezav;
