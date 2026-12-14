# 8 Testiranje

> Stanje: 15. 12. 2026, veja `development`, commit `99e2739`. Vsi samodejni testi uspejo: **85 testov** (backend 35, frontend 24, ETL 26).

## 8.1 Pregled

| Del | Ogrodje | Mapa | Testne datoteke | Testi | Pokritost vrstic |
|---|---|---|---|---|---|
| backend | Vitest 5, Supertest | `backend/tests/` | 5 | 35 | 83 % |
| frontend | Vitest 5, Testing Library, jsdom | `frontend/tests/` | 5 | 24 | api.ts 90 %, celota 3 % |
| zajem (ETL) | pytest 8, pytest-cov | `etl/tests/` | 3 | 26 | 46 % |
| baza (RLS, CHECK) | – | – | – | – | – |
| od konca do konca | – | – | – | – | – |

Testi so enotski in integracijski. Nobeden ne kliče pravih storitev: Firebase, Supabase, `fetch` in povezava do baze so nadomeščeni z lažnimi objekti, zato testi ne potrebujejo `.env`, interneta ali prijave in trajajo nekaj sekund.

## 8.2 Zagon

### Backend

```bash
cd backend
npm ci
npm test                    # vsi testi enkrat
npm run test:watch          # ob vsaki spremembi znova
npx vitest run tests/api.test.ts        # ena datoteka
npx vitest run -t "MANJKA_ZETON"        # testi z določenim imenom
```

### Frontend

```bash
cd frontend
npm ci
npm test
npm run test:watch
```

### Zajem

```bash
cd etl
python -m venv .venv && source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
pytest                      # vsi testi (nastavitve v pytest.ini)
pytest -k sha256            # testi z določenim imenom
```

### Pokritost kode

```bash
# backend ali frontend (paket za pokritost še ni med odvisnostmi)
npm install -D @vitest/coverage-v8@5
npx vitest run --coverage            # poročilo v terminalu in coverage/lcov.info

# zajem
pytest --cov=. --cov-report=term-missing
```

Mapo `coverage/` dodajte v `.gitignore`.

## 8.3 Nastavitve

| Datoteka | Namen |
|---|---|
| `backend/vitest.config.ts` | okolje `node`, testi `tests/**/*.test.ts`, pokritost za `src/**/*.ts` brez `streznik.ts` |
| `backend/tsconfig.test.json` | preverjanje tipov za `src` in `tests` skupaj |
| `backend/tests/pomocniki.ts` | testna konfiguracija, lažni Supabase, prazen register, `ustvariTestnoAplikacijo`, `veljavnoOmrezje` |
| `frontend/vitest.config.ts` | okolje `jsdom`, testi `tests/**/*.test.{ts,tsx}`, `VITE_API_URL=https://api.test/`, priprava `tests/priprava.ts` |
| `frontend/tsconfig.test.json` | tipi za Vitest in `jest-dom` |
| `frontend/tests/priprava.ts` | ujemalniki `jest-dom` (`toBeInTheDocument` …) in `cleanup()` po vsakem testu |
| `etl/pytest.ini` | `pythonpath = .`, `testpaths = tests` |
| `etl/requirements-dev.txt` | pytest, pytest-cov, ruff |

### Kako so zunanje storitve nadomeščene

| Storitev | Backend | Frontend | ETL |
|---|---|---|---|
| Firebase | `preveriIdZeton` sprejme samo `VELJAVEN_ZETON` in vrne `uid: "uporabnik-1"` | `vi.mock("../src/firebase")` z nastavljivim `currentUser` | – |
| Supabase | `lazniSupabase()`: Proxy, ki zabeleži verigo klicev (`from(…)`, `rpc(…)`) in žeton, ter vrne vnaprej določen odgovor | `vi.mock("../src/supabase")` | – |
| register (`service_role`) | objekt `Register` z lažnimi funkcijami | – | – |
| HTTP | Supertest kliče aplikacijo Express v pomnilniku | `vi.stubGlobal("fetch", …)` | – |
| PostgreSQL | – | – | razred `LaznaPovezava` zabeleži poizvedbe SQL |

Ker `ustvariAplikacijo` prejme vse odvisnosti od zunaj, backend testiramo skozi prave poti, vmesno programsko opremo in validacijo, brez sprememb kode za teste.

## 8.4 Samodejni testi

### Backend (35 testov)

**`api.test.ts`** – poti in vmesna programska oprema (12)

| Skupina | Kaj preverja |
|---|---|
| splošno | `GET /api/zdravje` vrne `ok`; neznana pot vrne 404 |
| prijava | brez žetona `401 MANJKA_ZETON`; neveljaven žeton `401 NEVELJAVEN_ZETON`; veljaven žeton vrne `uid` in e-pošto |
| `POST /api/omrezja` | shrani omrežje z žetonom uporabnika (ne s `service_role`) in vrne 201; brez prijave baze ne kliče |
| `PUT /api/omrezja/:id` | ID, ki ni UUID, vrne 400; tuje ali neobstoječe omrežje vrne 404; lastno omrežje se posodobi |
| `POST /api/omrezja/:id/prijava` | ponovna prijava vrne `409`; prazen razlog vrne 400 |

**`iskanje.test.ts`** – iskanje in register (6)

| Skupina | Kaj preverja |
|---|---|
| `GET /api/iskanje` | osebe združi lastne osebe, politike in podjetnike v pravem vrstnem redu in z ID-ji s predpono; podjetja združi lastna podjetja in register; zahteva prijavo |
| `POST /api/register/podrobnosti` | zavrne negativne matične številke |
| `GET /api/omrezja/:id/podrobnosti` | javno omrežje prebere brez žetona in iz vozlišč sestavi zahtevo (le številčni ID-ji); zasebno ali neobstoječe vrne 404 |

**`shemaOmrezja.test.ts`** – shema zod za omrežje (5): veljavno omrežje, odrezani presledki in prazen naslov, neznana polja (`strictObject`), več kot 300 vozlišč, ID samo kot UUID.

**`preveriSlike.test.ts`** – slike v vozliščih (7): brez slike in slika iz lastne mape sta dovoljeni; zavrnjene so tuja domena, mapa drugega uporabnika, podmapa, poizvedba v naslovu in prazno ime datoteke.

**`napakeBaze.test.ts`** – preslikava napak PostgreSQL (5): `23514` in `22023` → `400 ZAVRNILA_BAZA`, `22P02` → `400 NEVELJAVNI_PODATKI`, `42501` → `403 NI_DOVOLJENJA`; neznana napaka postane `500` brez podrobnosti baze.

### Frontend (24 testov)

| Datoteka | Testi | Kaj preverja |
|---|---|---|
| `api.test.ts` | 4 | `klicApi` pošlje žeton in JSON na `VITE_API_URL`; brez prijave ne kliče strežnika; 401 in 404 dobita kodi `PGRST301` in `PGRST116`, ki ju pričakuje obstoječa koda; izpad omrežja vrne `NI_POVEZAVE` |
| `besediloNapake.test.ts` | 7 | slovenska sporočila za napake Firebase (napačno geslo, obstoječa e-pošta, kratko geslo, prekinjena prijava); neznana napaka ne razkrije podrobnosti; napaka nalaganja slike |
| `profil.test.ts` | 5 | `zacetnice` iz imena ali e-pošte (tudi s presledki in brez podatkov); `imaGeslo` loči prijavo z geslom od prijave z Googlom |
| `povecava.test.ts` | 6 | `omejiPovecavo` zaokroži in omeji med 0,5 in 2; `robPlatna` doda rob samo pri pomanjšanju |
| `KontrolePovecave.test.tsx` | 2 | komponenta prikaže odstotek, ob kliku pošlje naslednji korak in onemogoči gumba na mejah |

### Zajem (26 testov)

| Datoteka | Testi | Kaj preverja |
|---|---|---|
| `test_ajpes.py` | 14 | `razvrsti_pare` preslika oznake z AJPES v stolpce in nadaljuje vrednost brez oznake; `razvrsti_kontakte` preskoči nepravilne vrstice (5 primerov); SHA-256 je stabilen in zazna spremembo; prazna polja postanejo `null`; `oblikuj_cas`; `shrani_zajem` doda vrstico ob prvem zajemu in **ne podvoji nespremenjenega zajema**, a vseeno zapiše preverjanje |
| `test_drzavni_zbor.py` | 7 | čiščenje vrednosti, primerjava imen ne glede na velike črke, pike in vezaje, iskanje poslanca zahteva datum nastopa, sestava profila iz strani, ubežanje HTML v podatkih |
| `test_opsi.py` | 5 | razčlenjevanje oseb iz XML šifranta (jeziki, ponovljena polja); `to_bytes` za niz, bajte in zapis `\x…` ter zavrnitev neznanega tipa |


## 8.5 Neprekinjena integracija

Workflow `ci.yml` ob vsakem pull requestu in pushu v `development` ali `main` (in ročno) zažene tri posle:

| Posel | Datoteka | Koraki |
|---|---|---|
| Frontend | `frontend.yml` | `npm ci`, lint, preverjanje tipov in build |
| Backend | `backend.yml` | `npm ci`, lint, preverjanje tipov, build |
| ETL | `etl.yml` | odvisnosti iz `requirements-ci.txt` (s preverjanjem zgoščenih vrednosti), `ruff check etl`, `compileall` |

Dependabot (`.github/dependabot.yml`) predlaga posodobitve odvisnosti.

## 8.6 Testno okolje za ročno testiranje

- lokalni Supabase (`npx supabase start`, `npx supabase db reset`) z manjšim zajemom ([01-namestitev.md](01-namestitev.md), 1.6) ali produkcijsko okolje,
- dva testna uporabnika (A in B) in neprijavljen brskalnik (zasebno okno),
- za API: `curl` z žetonom iz brskalnika (`await avtentikacija.currentUser.getIdToken()`).

## 8.7 Ročni testni primeri

Primeri pokrivajo, česar samodejni testi ne: uporabniški vmesnik, pravo avtentikacijo, pravila v bazi in zajem. Stolpec »Samodejno« pri API-ju pove, kateri samodejni test preverja isto.

Oznake PU se nanašajo na diagram primerov uporabe ([diagrami/DPU-Primeri-uporabe.drawio.png](diagrami/DPU-Primeri-uporabe.drawio.png)).

| ID | PU | Predpogoj | Koraki | Pričakovani rezultat | Rezultat |
|---|---|---|---|---|---|
| T01 | Registracija | ni računa | registracija z imenom, e-pošto, geslom »12345« | napaka »Geslo mora imeti najmanj 6 znakov.« | |
| T02 | Registracija | ni računa | gesli se ne ujemata | napaka »Gesli se ne ujemata.« | |
| T03 | Registracija | ni računa | veljavni podatki | račun ustvarjen, preusmeritev na domačo stran | |
| T04 | Registracija | račun obstaja | registracija z isto e-pošto | napaka, da e-pošta že obstaja | |
| T05 | Prijava | račun obstaja | prijava z Googlom | prijavljen, ime in slika v meniju | |
| T06 | Prijava | neprijavljen | odpri `/profil` | preusmeritev na `/prijava`, po prijavi nazaj na `/profil` | |
| T07 | Iskanje | prijavljen | iskanje osebe z 1 znakom | iskanje se ne izvede ali sporočilo o prekratkem nizu | |
| T08 | Iskanje | podatki zajeti | iskanje znanega podjetja po imenu | podjetje med zadetki z naseljem in matično številko | |
| T09 | Iskanje | podatki zajeti | iskanje imena brez šumnikov (npr. »Zuzek«) | najdena oseba »Žužek« | |
| T10 | Ustvarjanje omrežja | prijavljen | dodaj podjetje in osebo, poveži, vnesi oznako, shrani | sporočilo »Shranjeno ob …«; omrežje na profilu | |
| T11 | Ustvarjanje omrežja | omrežje odprto | isto vozlišče dodaj drugič | vozlišče se ne podvoji | |
| T12 | Ustvarjanje omrežja | dve vozlišči povezani | poveži ju znova | druga povezava se ne doda | |
| T13 | Lastni subjekti | prijavljen | dodaj lastno osebo s sliko (PNG < 2 MB) | oseba na platnu s sliko | |
| T14 | Lastni subjekti | prijavljen | naloži sliko > 2 MB ali GIF | zavrnjeno s sporočilom | |
| T15 | Opombe | omrežje odprto | pripni opombo, spremeni barvo, shrani, osveži stran | opomba ostane z barvo | |
| T16 | Zgodovina | omrežje shranjeno 3-krat | odpri zgodovino, obnovi drugo različico | vsebina obnovljena | |
| T17 | Javno/zasebno | uporabnik A ima zasebno omrežje | uporabnik B odpre `/omrezje/<id>` | omrežje ni dostopno | |
| T18 | Javna omrežja | A objavi omrežje | neprijavljen odpre »Omrežja« | omrežje vidno | |
| T19 | Filtriranje | več javnih omrežij | filtriraj po imenu vozlišča in vrsti »podjetje« | samo omrežja s takim vozliščem | |
| T20 | Filtriranje | filter brez zadetkov | klikni »Ponastavi« | vsi zadetki | |
| T21 | Izvoz PDF | omrežje odprto | izvozi v PDF | PDF z naslovom in omrežjem | |
| T22 | Profil | prijavljen z geslom | spremeni geslo z napačnim trenutnim geslom | napaka | |
| T23 | Profil | prijavljen | naloži in odstrani profilno sliko | sporočili »Profilna slika je posodobljena.« in »… odstranjena.« | |
| T24 | Zasebnost | A ima lastno osebo v zasebnem omrežju | B išče to osebo | ni zadetka | |
| T25 | Zasebnost | A osebo uporabi v javnem omrežju | B odpre javno omrežje | oseba vidna v omrežju | |

### API in varnost

| ID | Koraki | Pričakovani rezultat | Samodejno | Rezultat |
|---|---|---|---|---|
| A01 | `GET /api/zdravje` | 200, `stanje: "ok"` | `api.test.ts` | |
| A02 | `GET /api/jaz` brez glave | 401 `MANJKA_ZETON` | `api.test.ts` | |
| A03 | `PUT /api/omrezja/<tuj id>` z žetonom B | 404 `NI_NAJDENO` | `api.test.ts` (z lažno bazo; pravo pravilo RLS samo ročno) | |
| A04 | `POST /api/omrezja` z dodatnim poljem `avtor_id` | 400 `NEVELJAVNI_PODATKI` | `shemaOmrezja.test.ts` | |
| A05 | `POST /api/omrezja` z 301 vozliščem | 400 | `shemaOmrezja.test.ts` | |
| A06 | 21 shranjevanj v minuti | 21. vrne 429 `PREVEC_ZAHTEV` | – | |
| A07 | `POST /api/omrezja/<javno tuje>/prijava` | 201 | – (preveri vlogo `anon`, glej 8.5) | |
| A08 | ista prijava drugič | 409 `ZE_PRIJAVLJENO` | `api.test.ts` | |
| A09 | prijava lastnega omrežja | 404 | – | |
| A10 | neposredno v Supabase z javnim ključem: `select` iz `gold.podjetniki` | napaka dovoljenja | – | |
| A11 | neposredno v Supabase: `rpc('osvezi_podjetja')` | napaka dovoljenja | – | |
| A12 | zahteva iz izvora, ki ni v `CORS_IZVORI` | brskalnik jo zavrne (CORS) | – | |

### Zajem

| ID | Koraki | Pričakovani rezultat | Rezultat |
|---|---|---|---|
| E01 | ročni zagon »Posodobitev poslovnega registra« | uspešen; izpis posodobljenih in dodanih | |
| E02 | ročni zagon »Mesečna posodobitev podjetij« z omejitvijo 20 | uspešen; 20 novih zapisov v `bronze.preverjanja` | |
| E03 | lokalno `python zajem_politikov.py` (workflow za politike je bil odstranjen v #64) | uspešen; `gold.politiki` ima poslance | |
| E04 | zagon brez skrivnosti `SUPABASE_DB_URL` (v vilici repozitorija) | ustavi se s sporočilom o manjkajoči skrivnosti | |


## 8.8 Poročilo o testiranju

| Postavka | Vrednost |
|---|---|
| datum | 15. 12. 2026 |
| različica | `development`, commit `99e2739` |
| samodejni testi | 85 izvedenih, 85 uspešnih (backend 35/35, frontend 24/24, ETL 26/26) |
| pokritost | backend 83 % vrstic, ETL 46 %, frontend `api.ts` 90 % |
| ročni testi (8.8) | [izvedenih / uspešnih / neuspešnih] |
| CI | lint, tipi in build uspejo; testi v CI še niso vključeni; posel ETL pade zaradi `F401` v `tests/test_opsi.py` (8.6) |

**Najdene napake**

| # | Opis | Naloga v Jiri | Stanje |
|---|---|---|---|
| 1 | neuporabljen uvoz v `etl/tests/test_opsi.py` ustavi posel ETL v CI | [KAN-…] | odprto |
| 2 | neuporabljen uvoz `NapakaApi` v `frontend/tests/api.test.ts` | [KAN-…] | odprto |