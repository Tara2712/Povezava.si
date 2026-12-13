import { useRef, useState } from "react";
import type { PointerEvent, RefObject } from "react";

interface Zacetek {
  x: number;
  y: number;
  levo: number;
  zgoraj: number;
}

export function usePremikPlatna(
  oknoRef: RefObject<HTMLDivElement | null>,
  grafRef: RefObject<HTMLDivElement | null>,
) {
  const premikPlatna = useRef<Zacetek | null>(null);
  const [premikamPlatno, setPremikamPlatno] = useState(false);

  function zacniPremikPlatna(dogodek: PointerEvent<HTMLDivElement>) {
    const okno = oknoRef.current;
    if (!okno) return;
    const cilj = dogodek.target;
    const jePrazno =
      cilj === okno || cilj === okno.firstElementChild || cilj === grafRef.current;
    if (dogodek.button !== 0 || !jePrazno) return;
    if (okno.scrollWidth <= okno.clientWidth && okno.scrollHeight <= okno.clientHeight) return;

    dogodek.currentTarget.setPointerCapture(dogodek.pointerId);
    premikPlatna.current = {
      x: dogodek.clientX,
      y: dogodek.clientY,
      levo: okno.scrollLeft,
      zgoraj: okno.scrollTop,
    };
    setPremikamPlatno(true);
  }

  function premakniPlatno(dogodek: PointerEvent<HTMLDivElement>) {
    const okno = oknoRef.current;
    const z = premikPlatna.current;
    if (!okno || !z) return;
    okno.scrollLeft = z.levo - (dogodek.clientX - z.x);
    okno.scrollTop = z.zgoraj - (dogodek.clientY - z.y);
  }

  function koncajPremikPlatna() {
    premikPlatna.current = null;
    setPremikamPlatno(false);
  }

  return { premikamPlatno, zacniPremikPlatna, premakniPlatno, koncajPremikPlatna };
}