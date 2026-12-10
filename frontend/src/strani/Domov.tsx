import Glava from "../komponente/postavitev/Glava";
import Junak from "../komponente/razdelki/Junak";
import TrakVirov from "../komponente/razdelki/TrakVirov";
import Prednosti from "../komponente/razdelki/Prednosti";
import SirsaSlika from "../komponente/razdelki/SirsaSlika";
import Noga from "../komponente/postavitev/Noga";
import { usePojavljanje } from "../hooks/usePojavljanje";

function Domov() {
  usePojavljanje();

  return (
    <main>
      <Glava />
      <Junak />
      <TrakVirov />
      <Prednosti />
      <SirsaSlika />
      <Noga />
    </main>
  );
}

export default Domov;
