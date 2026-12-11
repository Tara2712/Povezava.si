import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAvtentikacija } from "./AvtentikacijaKontekst";

interface PovezavaVAplikacijoProps {
  children: ReactNode;
  className?: string;
  gostPot?: string;
}

function PovezavaVAplikacijo({ children, className, gostPot }: PovezavaVAplikacijoProps) {
  const { uporabnik } = useAvtentikacija();

  if (!uporabnik && gostPot) {
    return (
      <Link className={className} to={gostPot}>
        {children}
      </Link>
    );
  }

  return (
    <Link
      className={className}
      to={uporabnik ? "/omrezje" : "/prijava"}
      state={uporabnik ? undefined : { od: "/omrezje" }}
    >
      {children}
    </Link>
  );
}

export default PovezavaVAplikacijo;
