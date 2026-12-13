import { useLayoutEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { omejiPovecavo } from "../komponente/omrezje/povecavaPlatna";

interface Velikost {
  sirina: number;
  visina: number;
}

interface Sidro {
  x: number;
  y: number;
  prej: number;
}

export function robPlatna(osnova: Velikost, z: number) {
  return {
    x: z < 1 ? osnova.sirina * (1 - z) : 0,
    y: z < 1 ? osnova.visina * (1 - z) : 0,
  };
}

export function usePovecava(oknoRef: RefObject<HTMLDivElement | null>) {
  const [povecava, setPovecava] = useState(1);
  const povecavaRef = useRef(1);
  const [osnova, setOsnova] = useState<Velikost>({ sirina: 0, visina: 0 });
  const sidro = useRef<Sidro | null>(null);

  function nastaviPovecavo(nova: number, x?: number, y?: number) {
    const okno = oknoRef.current;
    const omejena = omejiPovecavo(nova);
    if (!okno || omejena === povecavaRef.current) return;

    sidro.current = {
      x: x ?? okno.clientWidth / 2,
      y: y ?? okno.clientHeight / 2,
      prej: povecavaRef.current,
    };
    povecavaRef.current = omejena;
    setPovecava(omejena);
  }

  const nastaviPovecavoRef = useRef(nastaviPovecavo);
  useLayoutEffect(() => {
    nastaviPovecavoRef.current = nastaviPovecavo;
  });

  useLayoutEffect(() => {
    const okno = oknoRef.current;
    const s = sidro.current;
    if (!okno || !s) return;
    sidro.current = null;
    const prejRob = robPlatna(osnova, s.prej);
    const novRob = robPlatna(osnova, povecava);
    const gx = (okno.scrollLeft + s.x - prejRob.x) / s.prej;
    const gy = (okno.scrollTop + s.y - prejRob.y) / s.prej;
    okno.scrollLeft = gx * povecava + novRob.x - s.x;
    okno.scrollTop = gy * povecava + novRob.y - s.y;
  }, [oknoRef, povecava, osnova]);

  useLayoutEffect(() => {
    const okno = oknoRef.current;
    if (!okno) return;

    const izmeri = () =>
      setOsnova((prejsnja) =>
        prejsnja.sirina === okno.offsetWidth && prejsnja.visina === okno.offsetHeight
          ? prejsnja
          : { sirina: okno.offsetWidth, visina: okno.offsetHeight },
      );
    izmeri();

    function priKolescu(dogodek: WheelEvent) {
      if (!dogodek.ctrlKey && !dogodek.metaKey) return;
      dogodek.preventDefault();
      const okvir = okno!.getBoundingClientRect();
      nastaviPovecavoRef.current(
        povecavaRef.current * Math.exp(-dogodek.deltaY * 0.0015),
        dogodek.clientX - okvir.left,
        dogodek.clientY - okvir.top,
      );
    }

    const opazovalec = new ResizeObserver(izmeri);
    opazovalec.observe(okno);
    okno.addEventListener("wheel", priKolescu, { passive: false });
    return () => {
      opazovalec.disconnect();
      okno.removeEventListener("wheel", priKolescu);
    };
  }, [oknoRef]);

  return {
    povecava,
    povecavaRef,
    osnova,
    praznRob: robPlatna(osnova, povecava),
    nastaviPovecavo,
  };
}
