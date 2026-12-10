import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAvtentikacija } from "./AvtentikacijaKontekst";

interface PovezavaVAplikacijoProps {
  children: ReactNode;
  className?: string;
}

function PovezavaVAplikacijo({ children, className }: PovezavaVAplikacijoProps) {
  const { uporabnik } = useAvtentikacija();

  return (
    <Link className={className} to={uporabnik ? "/omrezje" : "/prijava"}>
      {children}
    </Link>
  );
}

export default PovezavaVAplikacijo;
