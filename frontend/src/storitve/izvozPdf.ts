import type { jsPDF } from "jspdf";
import type { PodatkiOmrezja, Vozlisce } from "../podatki/omrezje";

const SIRINA = 297;
const VISINA = 210;
const ROB = 14;

const BARVA_TEKST: [number, number, number] = [20, 26, 22];
const BARVA_SIVA: [number, number, number] = [104, 112, 106];
const BARVA_ZELENA: [number, number, number] = [44, 90, 66];
const BARVA_CRTA: [number, number, number] = [224, 218, 205];
const BARVA_KREMNA: [number, number, number] = [242, 238, 230];
const BARVA_OPOMBA: [number, number, number] = [255, 248, 214];

const SIRINA_VOZLISCA = 46;
const VISINA_VOZLISCA = 13;

async function naloziPisavo(url: string): Promise<string> {
  const odgovor = await fetch(url);
  const bajti = new Uint8Array(await odgovor.arrayBuffer());
  let niz = "";
  for (let i = 0; i < bajti.length; i += 0x8000) {
    niz += String.fromCharCode(...bajti.subarray(i, i + 0x8000));
  }
  return btoa(niz);
}


async function ustvariDokument(): Promise<jsPDF> {
  const [{ jsPDF }, navadna, krepka] = await Promise.all([
    import("jspdf"),
    import("@expo-google-fonts/dm-sans/400Regular/DMSans_400Regular.ttf?url"),
    import("@expo-google-fonts/dm-sans/700Bold/DMSans_700Bold.ttf?url"),
  ]);
  const [navadnaB64, krepkaB64] = await Promise.all([
    naloziPisavo(navadna.default),
    naloziPisavo(krepka.default),
  ]);

  const dokument = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  dokument.addFileToVFS("DMSans-Regular.ttf", navadnaB64);
  dokument.addFont("DMSans-Regular.ttf", "DMSans", "normal");
  dokument.addFileToVFS("DMSans-Bold.ttf", krepkaB64);
  dokument.addFont("DMSans-Bold.ttf", "DMSans", "bold");
  dokument.setFont("DMSans", "normal");
  return dokument;
}

function skrajsaj(dokument: jsPDF, besedilo: string, najvec: number) {
  if (dokument.getTextWidth(besedilo) <= najvec) return besedilo;
  let rez = besedilo;
  while (rez.length > 1 && dokument.getTextWidth(`${rez}…`) > najvec) rez = rez.slice(0, -1);
  return `${rez}…`;
}

function pisava(dokument: jsPDF, velikost: number, krepko = false, barva = BARVA_TEKST) {
  dokument.setFont("DMSans", krepko ? "bold" : "normal");
  dokument.setFontSize(velikost);
  dokument.setTextColor(...barva);
}

function opisVrste(vozlisce: Vozlisce) {
  return vozlisce.vrsta === "oseba" ? "Oseba" : "Podjetje";
}


function narisiGraf(dokument: jsPDF, podatki: PodatkiOmrezja) {
  pisava(dokument, 20, true);
  dokument.text(podatki.naslov || "Omrežje", ROB, ROB + 6);

  const okvir = { x: ROB, y: ROB + 14, w: SIRINA - 2 * ROB, h: VISINA - 2 * ROB - 14 };
  dokument.setFillColor(...BARVA_KREMNA);
  dokument.setDrawColor(...BARVA_CRTA);
  dokument.setLineWidth(0.3);
  dokument.roundedRect(okvir.x, okvir.y, okvir.w, okvir.h, 4, 4, "FD");

  if (podatki.vozlisca.length === 0) {
    pisava(dokument, 11, false, BARVA_SIVA);
    dokument.text("Omrežje nima vozlišč.", SIRINA / 2, okvir.y + okvir.h / 2, { align: "center" });
    return;
  }

  const notranjiX = okvir.x + SIRINA_VOZLISCA / 2 + 4;
  const notranjiY = okvir.y + VISINA_VOZLISCA / 2 + 4;
  const notranjaW = okvir.w - SIRINA_VOZLISCA - 8;
  const notranjaH = okvir.h - VISINA_VOZLISCA - 8;
  const tocka = (x: number, y: number) => ({
    x: notranjiX + (Math.min(Math.max(x, 0), 100) / 100) * notranjaW,
    y: notranjiY + (Math.min(Math.max(y, 0), 100) / 100) * notranjaH,
  });

  const poId = new Map(podatki.vozlisca.map((v) => [v.id, v]));

  // Povezave
  dokument.setDrawColor(...BARVA_ZELENA);
  dokument.setLineWidth(0.5);
  for (const povezava of podatki.povezave) {
    const iz = poId.get(povezava.izVozliscaId);
    const v = poId.get(povezava.vVozlisceId);
    if (!iz || !v) continue;
    const a = tocka(iz.x, iz.y);
    const b = tocka(v.x, v.y);
    dokument.line(a.x, a.y, b.x, b.y);
  }

  // Opombe (črtkana črta do vozlišča)
  for (const opomba of podatki.opombe) {
    const vozlisce = poId.get(opomba.vozlisceId);
    if (!vozlisce) continue;
    const a = tocka(vozlisce.x, vozlisce.y);
    const b = tocka(opomba.x, opomba.y);
    dokument.setDrawColor(...BARVA_SIVA);
    dokument.setLineWidth(0.3);
    dokument.setLineDashPattern([1.5, 1.5], 0);
    dokument.line(a.x, a.y, b.x, b.y);
    dokument.setLineDashPattern([], 0);
  }

  // Oznake povezav na sredini črte
  pisava(dokument, 7, false, BARVA_ZELENA);
  for (const povezava of podatki.povezave) {
    const iz = poId.get(povezava.izVozliscaId);
    const v = poId.get(povezava.vVozlisceId);
    if (!iz || !v || !povezava.oznaka.trim()) continue;
    const a = tocka(iz.x, iz.y);
    const b = tocka(v.x, v.y);
    const oznaka = skrajsaj(dokument, povezava.oznaka.trim(), 40);
    const w = dokument.getTextWidth(oznaka) + 4;
    const sx = (a.x + b.x) / 2;
    const sy = (a.y + b.y) / 2;
    dokument.setFillColor(255, 255, 255);
    dokument.setDrawColor(...BARVA_ZELENA);
    dokument.setLineWidth(0.25);
    dokument.roundedRect(sx - w / 2, sy - 2.6, w, 5.2, 2.6, 2.6, "FD");
    dokument.text(oznaka, sx, sy + 0.9, { align: "center" });
  }

  // Vozlišča
  for (const vozlisce of podatki.vozlisca) {
    const { x, y } = tocka(vozlisce.x, vozlisce.y);
    const levo = x - SIRINA_VOZLISCA / 2;
    const zgoraj = y - VISINA_VOZLISCA / 2;

    dokument.setFillColor(255, 255, 255);
    dokument.setDrawColor(...(vozlisce.izvor === "uporabnik" ? BARVA_ZELENA : BARVA_CRTA));
    dokument.setLineWidth(0.35);
    if (vozlisce.izvor === "uporabnik") dokument.setLineDashPattern([1.2, 1], 0);
    dokument.roundedRect(levo, zgoraj, SIRINA_VOZLISCA, VISINA_VOZLISCA, 2.5, 2.5, "FD");
    dokument.setLineDashPattern([], 0);

    // Ikona: krog z začetnico vrste
    dokument.setFillColor(227, 235, 216);
    dokument.circle(levo + 6, y, 3.6, "F");
    pisava(dokument, 7.5, true, BARVA_ZELENA);
    dokument.text(vozlisce.vrsta === "oseba" ? "O" : "P", levo + 6, y + 1.2, { align: "center" });

    pisava(dokument, 8, true);
    dokument.text(skrajsaj(dokument, vozlisce.ime, SIRINA_VOZLISCA - 15), levo + 11.5, y - 0.6);
    pisava(dokument, 6.5, false, BARVA_SIVA);
    dokument.text(opisVrste(vozlisce), levo + 11.5, y + 3.2);
  }

  // Kartice opomb
  for (const opomba of podatki.opombe) {
    if (!poId.has(opomba.vozlisceId) || !opomba.besedilo.trim()) continue;
    const { x, y } = tocka(opomba.x, opomba.y);
    pisava(dokument, 7);
    const vrstice = (dokument.splitTextToSize(opomba.besedilo.trim(), 38) as string[]).slice(0, 4);
    const h = vrstice.length * 3.2 + 4;
    dokument.setFillColor(...BARVA_OPOMBA);
    dokument.setDrawColor(...BARVA_CRTA);
    dokument.setLineWidth(0.25);
    dokument.roundedRect(x - 21, y - h / 2, 42, h, 2, 2, "FD");
    dokument.text(vrstice, x - 19, y - h / 2 + 4.2);
  }
}

function tabela(
  dokument: jsPDF,
  naslov: string,
  stolpci: { oznaka: string; sirina: number }[],
  vrstice: string[][],
  zacetniY: number,
) {
  let y = zacetniY;
  const novaStran = () => {
    dokument.addPage();
    y = ROB + 4;
  };
  if (y > VISINA - ROB - 30) novaStran();

  pisava(dokument, 13, true);
  dokument.text(naslov, ROB, y);
  y += 6;

  const glava = () => {
    dokument.setFillColor(...BARVA_KREMNA);
    dokument.rect(ROB, y - 4, SIRINA - 2 * ROB, 6.5, "F");
    pisava(dokument, 8, true, BARVA_SIVA);
    let x = ROB + 2;
    for (const stolpec of stolpci) {
      dokument.text(stolpec.oznaka, x, y);
      x += stolpec.sirina;
    }
    y += 6;
  };
  glava();

  if (vrstice.length === 0) {
    pisava(dokument, 9, false, BARVA_SIVA);
    dokument.text("Ni podatkov.", ROB + 2, y);
    return y + 10;
  }

  for (const vrstica of vrstice) {
    pisava(dokument, 9);
    const celice = vrstica.map(
      (besedilo, i) => dokument.splitTextToSize(besedilo || "—", stolpci[i].sirina - 4) as string[],
    );
    const visina = Math.max(...celice.map((c) => c.length)) * 4 + 2;
    if (y + visina > VISINA - ROB) {
      novaStran();
      glava();
      pisava(dokument, 9);
    }
    let x = ROB + 2;
    celice.forEach((celica, i) => {
      dokument.text(celica, x, y);
      x += stolpci[i].sirina;
    });
    y += visina;
    dokument.setDrawColor(...BARVA_CRTA);
    dokument.setLineWidth(0.2);
    dokument.line(ROB, y - 3.5, SIRINA - ROB, y - 3.5);
  }
  return y + 6;
}

function brezRobnihVezajev(niz: string): string {
  let zacetek = 0;
  let konec = niz.length;
  while (zacetek < konec && niz[zacetek] === "-") zacetek++;
  while (konec > zacetek && niz[konec - 1] === "-") konec--;
  return niz.slice(zacetek, konec);
}

function imeDatoteke(naslov: string) {
  const osnova = brezRobnihVezajev(
    (naslov || "omrezje")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-"),
  );
  return `${osnova || "omrezje"}.pdf`;
}


export async function izvoziOmrezjeVPdf(podatki: PodatkiOmrezja) {
  const dokument = await ustvariDokument();
  narisiGraf(dokument, podatki);

  dokument.addPage();
  let y = ROB + 4;
  const sirinaVsebine = SIRINA - 2 * ROB;
  const poId = new Map(podatki.vozlisca.map((v) => [v.id, v]));

  y = tabela(
    dokument,
    "Vozlišča",
    [
      { oznaka: "Ime", sirina: sirinaVsebine * 0.55 },
      { oznaka: "Vrsta", sirina: sirinaVsebine * 0.2 },
      { oznaka: "Vir", sirina: sirinaVsebine * 0.25 },
    ],
    podatki.vozlisca.map((v) => [
      v.ime,
      opisVrste(v),
      v.izvor === "uporabnik" ? "Dodal uporabnik" : "Javni podatki",
    ]),
    y,
  );

  y = tabela(
    dokument,
    "Povezave",
    [
      { oznaka: "Od", sirina: sirinaVsebine * 0.35 },
      { oznaka: "Do", sirina: sirinaVsebine * 0.35 },
      { oznaka: "Oznaka", sirina: sirinaVsebine * 0.3 },
    ],
    podatki.povezave.map((p) => [
      poId.get(p.izVozliscaId)?.ime ?? "?",
      poId.get(p.vVozlisceId)?.ime ?? "?",
      p.oznaka,
    ]),
    y,
  );

  const opombe = podatki.opombe.filter((o) => o.besedilo.trim());
  if (opombe.length > 0) {
    y = tabela(
      dokument,
      "Opombe",
      [
        { oznaka: "Vozlišče", sirina: sirinaVsebine * 0.3 },
        { oznaka: "Opomba", sirina: sirinaVsebine * 0.7 },
      ],
      opombe.map((o) => [poId.get(o.vozlisceId)?.ime ?? "?", o.besedilo.trim()]),
      y,
    );
  }

  if (podatki.zapiski.trim()) {
    if (y > VISINA - ROB - 30) {
      dokument.addPage();
      y = ROB + 4;
    }
    pisava(dokument, 13, true);
    dokument.text("Zapiski", ROB, y);
    y += 7;
    pisava(dokument, 10);
    const vrstice = dokument.splitTextToSize(podatki.zapiski.trim(), sirinaVsebine) as string[];
    for (const vrstica of vrstice) {
      if (y > VISINA - ROB) {
        dokument.addPage();
        y = ROB + 4;
        pisava(dokument, 10);
      }
      dokument.text(vrstica, ROB, y);
      y += 5;
    }
  }

  dokument.save(imeDatoteke(podatki.naslov));
}
