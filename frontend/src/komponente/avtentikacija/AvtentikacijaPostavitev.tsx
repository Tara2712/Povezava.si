import type { ReactNode } from "react";
import Logotip from "../postavitev/Logotip";
import OmrezjeVizual from "../vizualizacije/OmrezjeVizual";
import "../../strani/Avtentikacija.css";

interface AvtentikacijaPostavitevProps {
  children: ReactNode;
}

function AvtentikacijaPostavitev({ children }: AvtentikacijaPostavitevProps) {
  return (
    <main className="avt-razdeljeno">
      <aside className="avt-plosca temno">
        <Logotip href="/" ariaOznaka="Povezava.si domov" />

        <div className="avt-plosca-besedilo">
          <h2>
            Odkrijte povezave.
            <br />
            <span>Ustvarite svoje povezave.</span>
          </h2>
          <p>
            Javno dostopni podatki o podjetjih in osebah, povezani v pregledno
            mrežo.
          </p>
        </div>

        <div className="avt-plosca-vizual">
          <OmrezjeVizual />
        </div>
      </aside>

      <section className="avt-obrazec-stran">{children}</section>
    </main>
  );
}

export default AvtentikacijaPostavitev;
