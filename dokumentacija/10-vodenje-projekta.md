# 10 Vodenje projekta

## 10.1 Ekipa

| Vloga | Oseba |
|---|---|
| članica | Sanja Muršič |
| članica | Tara Sedovšek |
| skrbnik projekta | Domen Veber |

## 10.2 Metodologija

- **Kanban v Jiri** (projekt `KAN`): stolpci [Za narediti → V delu → V pregledu → Končano].
- Vsaka naloga ima svojo vejo, `feat/KAN-xx-opis` za novo funkcionalnost ali `fix/KAN-xx-opis` za popravek; oznaka naloge je tudi v sporočilih commitov.
- Vsaka sprememba gre prek pull requesta v `development`; `main` je veja za izdaje.
- Spremembe baze so vedno nova migracija.
- Pogostost konzultacij s skrbnikom je potekalo tedensko.

Podrobna pravila: [CONTRIBUTING.md](../CONTRIBUTING.md).

## 10.3 Časovnica

Iz zgodovine gita (veja `development`):

| Obdobje | Faza | Glavni rezultati |
|---|---|---|
| avgust 2026 | priprava | repozitorij, dogovor o standardih kodiranja |
| 22. 10. | postavitev | ogrodje frontenda in backenda (KAN-1, KAN-2) |
| 6.–11. 11. | baza | Supabase in medaljonska arhitektura (KAN-3) |
| 23.–27. 11. | zajem in osnova aplikacije | zajem AJPES (KAN-4), podatki DZ (KAN-5), osnova frontenda (KAN-17), registracija in prijava (KAN-7, KAN-8) |
| 1.–8. 12. | podatkovni sloji in cevovodi | lastne osebe in podjetja (KAN-18, KAN-19), sloji silver in gold (KAN-20), popravki podatkov (KAN-21, KAN-22), cevovodi GitHub Actions (KAN-23), interaktivni graf (KAN-11) |
| 9.–11. 12. | funkcionalnosti in videz | ogled grafa (KAN-12), javna omrežja in filtriranje (KAN-13, KAN-14), nov videz in izvoz PDF (KAN-27), zgodovina različic in popravki (KAN-28), struktura in dovoljenja baze (KAN-29, KAN-30) |
| 12.–13. 12. | varnost in API | Express API v TypeScriptu (KAN-31), varnost API-ja (KAN-32), omrežja in iskanje prek API-ja (KAN-33), prijave omrežij (KAN-35), hibridni dostop (KAN-38), odvzem dostopa `anon` (KAN-30) |

## 10.4 Naloge

Naloge se identificirajo z Jira oznako 'KAN-xx'. Številke, ki manjkajo, so naloge brez lastne veje (analiza, sestanki,..).

| Naloga | Opis | Nosilka | Zaključeno |
|---|---|---|---|
| KAN-1 | ogrodje frontenda | Tara | 22. 10. |
| KAN-2 | ogrodje backenda | Tara | 22. 10. |
| KAN-3 | Supabase, medaljonska arhitektura | Sanja | 11. 11. |
| KAN-4 | zajem podjetij iz AJPES | Tara | 25. 11. |
| KAN-5 | pridobitev podatkov o politikih | Sanja | 3. 12. |
| KAN-7 | registracija | Tara | 27. 11. |
| KAN-8 | prijava | Tara | 27. 11. |
| KAN-11 | interaktivni graf | Sanja | 10. 12. |
| KAN-12 | ogled posameznega grafa | Sanja | 10. 12. |
| KAN-13 | ogled vseh javnih grafov | Sanja | 11. 12. |
| KAN-14 | filtriranje javnih grafov | Sanja | 11. 12. |
| KAN-17 | osnova frontenda | Tara | 27. 11. |
| KAN-18 | uporabnik doda osebe | Sanja | 9. 12. |
| KAN-19 | uporabnik doda podjetja | Sanja | 9. 12. |
| KAN-20 | sloji baze (silver, gold) | Tara + Sanja | 3. 12. |
| KAN-21 | popravki podatkov v bazi | Tara | 6. 12. |
| KAN-22 | popravki skript Python | Tara | 6. 12. |
| KAN-23 | priprava cevovodov | Tara | 8. 12. |
| KAN-27 | nov videz frontenda, profil, izvoz PDF | Tara | 10. 12. |
| KAN-28 | popravki, zgodovina različic | Tara | 11. 12. |
| KAN-29 | popravek strukture repozitorija | Sanja | 11. 12. |
| KAN-24 | diagrami | Sanja | 11. 12. |
| KAN-30 | dovoljenja baze, odvzem dostopa `anon` | Sanja, Tara | 13. 12. |
| KAN-31 | postavitev Express API v TypeScriptu | Tara | 12. 12. |
| KAN-33 | omrežja in iskanje prek API-ja | Tara | 13. 12. |
| KAN-35 | prijava omrežij | Tara | 13. 12. |
| KAN-38 | hibridni dostop | Tara | 13. 12. |
| KAN-24 | dokumentacija | Sanja + Tara | 13. 12. |

## 10.5 Delitev dela

Delitev dela je potekala z pomočjo Kanban tabele v Jira. Vsak član je dodajal nove taske in se dodelil k tistim, ki jih je opravljal kar je razvidno v zgornji točki in po git coommitih. Delo sve si razdelile čim bolj enakopravno. 

## 10.6 Tveganja

| Tveganje | Verjetnost | Vpliv | Ukrep | Stanje |
|---|---|---|---|---|
| AJPES blokira ali spremeni stran | srednja | visok | diagnostika, kontrola kakovosti, nadaljevanje zajema; možnost restPrsInfo | ukrepi uvedeni |
| pravna nejasnost zajema osebnih podatkov | srednja | visok | preverba z AJPES in skrbnikom ([07](07-pravno-in-zasebnost.md)) | odprto |
| uhajanje ključa `service_role` | nizka | visok | samo v backendu, skrivnosti zunaj gita | ukrepi uvedeni |
| omejitve brezplačnih paketov (Render zaspi, Supabase velikost baze) | srednja | srednji | zmeren zajem, hramba le sprememb | spremljamo |
| pomanjkanje časa pred zagovorom | srednja | srednji | prednostna lista, Kanban | spremljamo |
| ni samodejnih testov | visoka | srednji | testni načrt ([08](08-testiranje.md)) | odprto |
| odvisnost od ene osebe za del sistema | srednja | srednji | pregled pull requestov, dokumentacija | delno |
