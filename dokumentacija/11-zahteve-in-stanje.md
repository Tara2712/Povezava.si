# 12 Funkcionalne zahteve in stanje

## Računi

| # | Zahteva | Vizija | Kdo | Kje | Stanje |
|---|---|---|---|---|---|---|
| 1 | registracija z e-pošto in geslom | | obiskovalec | `/registracija` | narejeno |
| 2 | prijava z e-pošto ali Googlom | | obiskovalec | `/prijava` | narejeno |
| 3 | sprememba e-pošte in gesla | | uporabnik | `/profil/nastavitve` | narejeno |
| 4 | profilna slika | | uporabnik | `/profil/nastavitve` | narejeno |

## Iskanje in podatki

| # | Zahteva | Vizija | Kdo | Kje | Stanje |
|---|---|---|---|---|---|---|
| 5 | iskanje podjetij po imenu ali matični številki | | uporabnik | `/omrezje`, `GET /api/iskanje` | narejeno |
| 6 | iskanje politikov in podjetnikov | | uporabnik | `/omrezje`, `GET /api/iskanje` | narejeno |
| 7 | iskanje brez šumnikov | | uporabnik | `gold.iskalni_kljuc` | narejeno |
| 8 | podrobnosti vozlišča iz registra (ustanovitelji, vloge) | | uporabnik, obiskovalec | `/api/register/podrobnosti`, `/api/omrezja/:id/podrobnosti` | ročno; `backend/src/storitve/podrobnosti.ts` | narejeno |
| 9 | podatki o podjetjih (OPSI, AJPES) | | sistem | `zajem-register.yml`, `zajem-podjetja.yml` | narejeno |
| 10 | podatki o poslancih (DZ) | | sistem | `zajem-politiki.yml` | narejeno |

## Omrežja

| # | Zahteva | Vizija | Kdo | Kje | Stanje |
|---|---|---|---|---|---|---|
| 11 | dodajanje vozlišč na platno | | uporabnik | `/omrezje` | narejeno |
| 12 | povezave z oznakami | | uporabnik | `/omrezje` | narejeno |
| 13 | opombe, barve, zapiski | | uporabnik | `/omrezje` | narejeno |
| 14 | lastne osebe in podjetja s sliko | | uporabnik | `/omrezje` | narejeno |
| 15 | shranjevanje (zasebno ali javno) | | uporabnik | `POST`/`PUT /api/omrezja` | narejeno |
| 16 | zgodovina različic in obnova | | uporabnik | `/omrezje`, `gold.omrezja_razlicice` | narejeno |
| 17 | izvoz v PDF | | uporabnik, obiskovalec | urejevalnik, profil, javna omrežja | narejeno |
| 18 | seznam lastnih omrežij s filtri | | uporabnik | `/profil` | – | narejeno |

## Javna omrežja

| # | Zahteva | Vizija | Kdo | Kje | Stanje |
|---|---|---|---|---|---|---|
| 19 | ogled javnih omrežij brez prijave | | obiskovalec | `/javna-omrezja` | narejeno |
| 20 | filtriranje po naslovu, avtorju, vozlišču, vrsti; razvrščanje | | obiskovalec | `/javna-omrezja` | narejeno |
| 21 | zasebnost lastnih vnosov, dokler niso v javnem omrežju | | sistem | RLS | narejeno |
| 22 | prijava neprimernega omrežja | | uporabnik | `POST /api/omrezja/:id/prijava` | delno (API in baza, brez gumba v vmesniku; glej [13-omejitve.md](13-omejitve.md)) |
