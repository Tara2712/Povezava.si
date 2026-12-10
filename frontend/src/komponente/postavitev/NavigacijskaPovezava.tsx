import { Link } from "react-router-dom";
import PovezavaVAplikacijo from "../avtentikacija/PovezavaVAplikacijo";
import type { NavigacijskaPovezava as Povezava } from "../../podatki/navigacija";

interface NavigacijskaPovezavaProps {
  povezava: Povezava;
}

function NavigacijskaPovezava({ povezava }: NavigacijskaPovezavaProps) {
  if (povezava.vAplikacijo) {
    return <PovezavaVAplikacijo>{povezava.oznaka}</PovezavaVAplikacijo>;
  }

  if (povezava.href?.startsWith("/")) {
    return <Link to={povezava.href}>{povezava.oznaka}</Link>;
  }

  return <a href={povezava.href}>{povezava.oznaka}</a>;
}

export default NavigacijskaPovezava;
