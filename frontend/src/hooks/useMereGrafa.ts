import { useLayoutEffect, useState } from "react";
import type { RefObject } from "react";
import type { Vozlisce } from "../../../podatki/omrezje";

export interface Tocka {
  x: number;
  y: number;
}

interface Mere {
  sirina: number;
  visina: number;
  vozlisca: Record<string, { sirina: number; visina: number }>;
}

const PRAZNE_MERE: Mere = { sirina: 0, visina: 0, vozlisca: {} };
const REZA_OB_ROBU = 3;

function robVozlisca(od: Tocka, do_: Tocka, polSirine: number, polVisine: number): Tocka {
  const dx = do_.x - od.x;
  const dy = do_.y - od.y;
  if (dx === 0 && dy === 0) return od;

  const t = Math.min(
    dx === 0 ? Infinity : (polSirine + REZA_OB_ROBU) / Math.abs(dx),
    dy === 0 ? Infinity : (polVisine + REZA_OB_ROBU) / Math.abs(dy),
  );

  return { x: od.x + dx * t, y: od.y + dy * t };
}

export function useMereGrafa(grafRef: RefObject<HTMLDivElement | null>, vozlisca: Vozlisce[]) {
  const [mere, setMere] = useState<Mere>(PRAZNE_MERE);

  useLayoutEffect(() => {
    const graf = grafRef.current;
    if (!graf) return;

    const izmeri = () => {
      const naslednje: Mere = {
        sirina: graf.clientWidth,
        visina: graf.clientHeight,
        vozlisca: {},
      };

      graf.querySelectorAll<HTMLElement>("[data-vozlisce-id]").forEach((element) => {
        const id = element.dataset.vozlisceId;
        if (id) {
          naslednje.vozlisca[id] = {
            sirina: element.offsetWidth,
            visina: element.offsetHeight,
          };
        }
      });

      setMere((prejsnje) =>
        JSON.stringify(prejsnje) === JSON.stringify(naslednje) ? prejsnje : naslednje,
      );
    };

    const opazovalec = new ResizeObserver(izmeri);
    opazovalec.observe(graf);
    graf
      .querySelectorAll("[data-vozlisce-id]")
      .forEach((element) => opazovalec.observe(element));

    return () => opazovalec.disconnect();
  }, [grafRef, vozlisca]);

  function vOdstotkih(x: number, y: number): Tocka {
    return { x: (x / 100) * mere.sirina, y: (y / 100) * mere.visina };
  }

  function sredisce(vozlisce: Vozlisce): Tocka {
    return vOdstotkih(vozlisce.x, vozlisce.y);
  }

  function rob(od: Vozlisce, do_: Tocka): Tocka {
    const velikost = mere.vozlisca[od.id] ?? { sirina: 0, visina: 0 };
    return robVozlisca(sredisce(od), do_, velikost.sirina / 2, velikost.visina / 2);
  }

  return { vOdstotkih, sredisce, rob };
}
