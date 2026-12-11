import { NAJMANJSA_POVECAVA, NAJVECJA_POVECAVA } from "./povecavaPlatna";

interface KontrolePovecaveProps {
  povecava: number;
  priPovecavi: (nova: number) => void;
}

const KORAK = 0.25;

function KontrolePovecave({ povecava, priPovecavi }: KontrolePovecaveProps) {
  const vecje = (Math.floor(povecava / KORAK + 1e-6) + 1) * KORAK;
  const manjse = (Math.ceil(povecava / KORAK - 1e-6) - 1) * KORAK;

  return (
    <div className="omrezje-povecava" role="group" aria-label="Povečava platna">
      <button
        type="button"
        aria-label="Oddalji"
        title="Oddalji (Ctrl + kolesce)"
        disabled={povecava <= NAJMANJSA_POVECAVA}
        onClick={() => priPovecavi(manjse)}
      >
        −
      </button>
      <button
        className="omrezje-povecava-odstotek"
        type="button"
        aria-label={`Povečava ${Math.round(povecava * 100)} %, ponastavi na 100 %`}
        title="Ponastavi na 100 %"
        onClick={() => priPovecavi(1)}
      >
        {Math.round(povecava * 100)} %
      </button>
      <button
        type="button"
        aria-label="Približaj"
        title="Približaj (Ctrl + kolesce)"
        disabled={povecava >= NAJVECJA_POVECAVA}
        onClick={() => priPovecavi(vecje)}
      >
        +
      </button>
    </div>
  );
}

export default KontrolePovecave;
