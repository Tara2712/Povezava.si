import type { ReactElement } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAvtentikacija } from "./AvtentikacijaKontekst";

interface ZascitenaPotProps {
  children: ReactElement;
}

function ZascitenaPot({ children }: ZascitenaPotProps) {
  const { uporabnik, nalaganje } = useAvtentikacija();
  const lokacija = useLocation();

  if (nalaganje) return null;
  if (!uporabnik) {
    return <Navigate to="/prijava" replace state={{ od: lokacija.pathname + lokacija.search }} />;
  }

  return children;
}

export default ZascitenaPot;
