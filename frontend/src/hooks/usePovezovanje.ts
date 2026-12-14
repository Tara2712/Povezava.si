import { useEffect, useState } from "react";
import type { PointerEvent, RefObject } from "react";

export interface Povlek {
  izId: string;
  x: number;
  y: number;
  ciljId: string | null;
}

function vozlisceNaKazalcu(dogodek: globalThis.PointerEvent): string | null {
  const element = document
    .elementFromPoint(dogodek.clientX, dogodek.clientY)
    ?.closest<HTMLElement>("[data-vozlisce-id]");
  return element?.dataset.vozlisceId ?? null;
}

export function usePovezovanje(
  grafRef: RefObject<HTMLDivElement | null>,
  povecavaRef: RefObject<number>,
  priPovezavi: (izId: string, vId: string) => string | null,
  priNoviPovezavi: (povezavaId: string) => void,
) {
  const [povlek, setPovlek] = useState<Povlek | null>(null);
  const izId = povlek?.izId ?? null;

  useEffect(() => {
    if (!izId) return;

    function premik(dogodek: globalThis.PointerEvent) {
      const okvir = grafRef.current?.getBoundingClientRect();
      if (!okvir) return;

      const ciljId = vozlisceNaKazalcu(dogodek);

      setPovlek((prejsnji) =>
        prejsnji
          ? {
              ...prejsnji,
              x: (dogodek.clientX - okvir.left) / povecavaRef.current,
              y: (dogodek.clientY - okvir.top) / povecavaRef.current,
              ciljId: ciljId === prejsnji.izId ? null : ciljId,
            }
          : prejsnji,
      );
    }

    function spust(dogodek: globalThis.PointerEvent) {
      const ciljId = vozlisceNaKazalcu(dogodek);

      if (ciljId && izId && ciljId !== izId) {
        const novaId = priPovezavi(izId, ciljId);
        if (novaId) priNoviPovezavi(novaId);
      }

      setPovlek(null);
    }

    function prekini() {
      setPovlek(null);
    }

    function preklic(dogodek: KeyboardEvent) {
      if (dogodek.key === "Escape") setPovlek(null);
    }

    window.addEventListener("pointermove", premik);
    window.addEventListener("pointerup", spust);
    window.addEventListener("pointercancel", prekini);
    window.addEventListener("keydown", preklic);

    return () => {
      window.removeEventListener("pointermove", premik);
      window.removeEventListener("pointerup", spust);
      window.removeEventListener("pointercancel", prekini);
      window.removeEventListener("keydown", preklic);
    };
  }, [izId, grafRef, povecavaRef, priPovezavi, priNoviPovezavi]);

  function zacniPovezavo(dogodek: PointerEvent<HTMLButtonElement>, id: string) {
    const okvir = grafRef.current?.getBoundingClientRect();
    if (!okvir) return;

    dogodek.preventDefault();
    setPovlek({
      izId: id,
      x: (dogodek.clientX - okvir.left) / povecavaRef.current,
      y: (dogodek.clientY - okvir.top) / povecavaRef.current,
      ciljId: null,
    });
  }

  return { povlek, zacniPovezavo };
}