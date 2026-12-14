# ADR 0006: Omrežje kot dokument JSONB z validacijo v bazi

- **Stanje:** sprejeto
- **Datum:** december 2026

## Kontekst

Omrežje sestavljajo vozlišča (s položajem, barvo, sliko), povezave z oznakami in opombe. Vedno se nalaga in shranjuje v celoti. Vozlišča se sklicujejo na subjekte iz različnih tabel (podjetja, podjetniki, politiki, lastni vnosi).

## Odločitev

Omrežje hranimo kot eno vrstico v `gold.omrezja` s stolpci JSONB `vozlisca`, `povezave` in `opombe`. Vozlišče se na subjekt sklicuje z ID-jem s predpono (`podjetje-<matična>`, `podjetnik-<id>`, `politik-<šifra>`, `uporabnik-<id>`, `uporabnik-podjetje-<id>`). Obliko preverjata shema zod v API-ju in funkcije `gold.preveri_vozlisca`, `preveri_povezave` in `preveri_opombe` v omejitvah CHECK. Sprožilec ob vsakem shranjevanju zapiše različico v `gold.omrezja_razlicice`.

## Posledice

- (+) Shranjevanje je ena operacija, brez usklajevanja več tabel.
- (+) Preprosta zgodovina različic in obnova.
- (+) Baza zavrne neveljavno omrežje, tudi če bi kdo obšel API.
- (−) Sklici na subjekte niso tuji ključi; izbrisan subjekt lahko ostane v omrežju.
- (−) Iskanje po vsebini omrežij potrebuje indeks GIN (`ix_gold_omrezja_javna_vozlisca`).

## Zavrnjene možnosti

Normalizirane tabele vozlišč in povezav (več poizvedb ob vsakem shranjevanju, zahtevnejša zgodovina).
