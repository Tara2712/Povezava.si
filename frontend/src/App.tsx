import { Routes, Route, Navigate } from "react-router-dom";

import "./style/spremenljivke.css";
import "./style/osnova.css";
import "./style/gumbi.css";
import "./style/naslovi.css";
import "./style/navPovezave.css";

import Domov from "./strani/Domov";
import Prijava from "./strani/Prijava";
import Registracija from "./strani/Registracija";
import Profil from "./strani/Profil";
import NastavitveProfila from "./strani/NastavitveProfila";
import Omrezje from "./strani/Omrezje";
import JavnaOmrezja from "./strani/JavnaOmrezja";
import PodrobnostiOmrezja from "./strani/PodrobnostiOmrezja";
import ZascitenaPot from "./komponente/avtentikacija/ZascitenaPot";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Domov />} />
      <Route path="/prijava" element={<Prijava />} />
      <Route path="/registracija" element={<Registracija />} />
      <Route path="/app" element={<Navigate to="/profil" replace />} />
      <Route
        path="/profil"
        element={
          <ZascitenaPot>
            <Profil />
          </ZascitenaPot>
        }
      />
      <Route
        path="/profil/nastavitve"
        element={
          <ZascitenaPot>
            <NastavitveProfila />
          </ZascitenaPot>
        }
      />
      <Route
        path="/omrezje"
        element={
          <ZascitenaPot>
            <Omrezje />
          </ZascitenaPot>
        }
      />
      <Route
        path="/omrezje/:id"
        element={
          <ZascitenaPot>
            <PodrobnostiOmrezja />
          </ZascitenaPot>
        }
      />
      <Route
        path="/javna-omrezja"
        element={
          <ZascitenaPot>
            <JavnaOmrezja />
          </ZascitenaPot>
        }
      />
    </Routes>
  );
}

export default App;
