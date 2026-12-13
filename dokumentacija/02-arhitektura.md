# 2 Arhitektura

## 2.1 Namen sistema

Povezava.si združi javne podatke o slovenskih podjetjih, podjetnikih in politikih v eno bazo. Prijavljeni uporabnik iz njih gradi omrežja povezav, ki jih lahko deli z drugimi. Sistem mora:

- redno in samodejno osveževati podatke iz treh virov z različnimi oblikami (CSV, XML, spletne strani),
- hraniti surove zajeme, da lahko čiščenje ponovimo brez ponovnega zajema,
- zagotoviti, da uporabnik vidi in ureja samo svoja zasebna omrežja in vnose,
- delovati brez lastnega strežnika, ki bi ga morali vzdrževati.

## 2.2 Pregled

```
                    ┌──────────────────┐
                    │  Firebase Auth   │◄─────────── preverjanje ID žetona
                    └────────▲─────────┘             (firebase-admin)
                             │ prijava, JWT                 │
┌────────────┐  HTTPS   ┌────┴─────────────┐  REST+JWT  ┌───┴──────────────┐
│ Uporabnik  ├─────────►│ React SPA        ├───────────►│ Express API      │
│ (brskalnik)│          │ (Vercel)         │            │ (Render)         │
└────────────┘          └────┬─────────────┘            └───┬──────────────┘
                             │ REST + JWT (branje)          │ REST + JWT uporabnika
                             │                              │ service_role le za register
                             ▼                              ▼
                    ┌──────────────────────────────────────────────┐
                    │ Supabase: PostgREST · PostgreSQL · Storage   │
                    │ bronze → silver → gold, RLS                  │
                    └──────────────────────▲───────────────────────┘
                                           │ PostgreSQL (TLS)
                    ┌──────────────────────┴───────┐   HTTPS   ┌─────────────────┐
                    │ GitHub Actions (Python, ETL) ├──────────►│ AJPES·OPSI·DZ   │
                    └──────────────────────────────┘           └─────────────────┘
```

Diagram namestitve: [diagrami/Diagram_namestitve.drawio](diagrami/Diagram_namestitve.drawio).

## 2.3 Gradniki

| Gradnik | Tehnologija | Odgovornost |
|---|---|---|
| Frontend | React 19, TypeScript, Vite, React Router 7, jsPDF | uporabniški vmesnik, platno omrežja, izvoz PDF, neposredno branje iz Supabase |
| Express API | Node.js 22, Express 5, TypeScript, firebase-admin, zod, helmet, pino, express-rate-limit | preverjanje žetona, validacija vhoda, omejevanje hitrosti, shranjevanje omrežij, iskanje, podrobnosti registra, prijave |
| Baza | Supabase PostgreSQL | podatki v treh slojih, pravila RLS, omejitve CHECK, sprožilci, funkcije za iskanje in osveževanje |
| Shramba | Supabase Storage | vedri `profilne-slike` in `slike-oseb` (največ 2 MB, JPEG, PNG, WebP) |
| Avtentikacija | Firebase Authentication | registracija in prijava (e-pošta in geslo, Google), izdaja ID žetonov |
| Zajem | Python 3.12, Playwright, psycopg, BeautifulSoup, GitHub Actions | zajem iz AJPES, OPSI in DZ po urniku, osvežitev slojev |

### Struktura backenda

```
backend/src/
  streznik.ts        zagon: konfiguracija, odvisnosti, app.listen
  app.ts             sestava aplikacije: vmesna programska oprema in poti
  konfiguracija.ts   spremenljivke okolja (zod)
  poti/              usmerjevalniki Express (zdravje, jaz, omrezja, iskanje, register)
  sheme/             sheme zod za vhodne podatke
  storitve/          dostop do Supabase in Firebase, poslovna logika
  vmesna/            preverjanje žetona, validacija, omejitve, napake, beleženje
```

Odvisnosti (preverjanje žetona, odjemalec Supabase, register, dnevnik) se v `ustvariAplikacijo` podajo od zunaj. Aplikacijo je zato mogoče testirati z nadomestnimi odvisnostmi brez pravega Firebase in Supabase.

### Struktura frontenda

```
frontend/src/
  strani/            Domov, Prijava, Registracija, Profil, NastavitveProfila,
                     Omrezje, PodrobnostiOmrezja, JavnaOmrezja
  komponente/        avtentikacija, omrezje (platno, iskalnik, opombe, zgodovina …),
                     postavitev, profil, razdelki, vizualizacije
  storitve/          api.ts (klici API z žetonom), avtentikacija, omrezje,
                     javnaOmrezja, profil, razliciceOmrezja, izvozPdf …
  podatki/           statična besedila in nastavitve
```

Zaščitene poti (`/profil`, `/profil/nastavitve`, `/omrezje`, `/omrezje/:id`) ovije komponenta `ZascitenaPot`, ki neprijavljenega uporabnika preusmeri na `/prijava`. Stran `/javna-omrezja` je javna.

## 2.4 Podatkovni tok

### Zajem (paketno, po urniku)

1. Cevovod v GitHub Actions zažene skripto v `etl/`.
2. Skripta zapiše surove podatke v shemo **bronze**. Zgoščena vrednost SHA-256 prepreči podvajanje nespremenjenih zajemov.
3. Funkciji `silver.osvezi_*` podatke očistita in poenotita v shemi **silver**.
4. Funkciji `gold.osvezi_*` pripravita tabele za aplikacijo v shemi **gold**.
5. Koraka 3 in 4 tečeta v eni transakciji; ob napaki ostanejo stari podatki.

### Uporaba (sprotno)

| Dejanje | Pot |
|---|---|
| prijava, registracija, sprememba gesla | frontend → Firebase |
| iskanje subjektov | frontend → `GET /api/iskanje` → Supabase (funkcije `isci_*`, lastni vnosi z JWT, register s `service_role`) |
| shranjevanje omrežja | frontend → `POST/PUT /api/omrezja` → Supabase z JWT uporabnika |
| podrobnosti vozlišč iz registra | frontend → `POST /api/register/podrobnosti` ali `GET /api/omrezja/:id/podrobnosti` |
| branje javnih omrežij, lastnih omrežij, različic | frontend → Supabase neposredno, z JWT, varuje RLS |
| lastne osebe in podjetja | frontend → Supabase neposredno |
| profilne slike in slike oseb | frontend → Supabase Storage |

## 2.5 Varnostni model (povzetek)

- **Identiteta:** Firebase izda ID žeton (JWT). Ta pride v vsako zahtevo na API in v Supabase.
- **API:** `firebase-admin` preveri podpis in veljavnost žetona. Sledijo omejitev hitrosti, validacija zod in preverjanje naslovov slik.
- **Baza:** Supabase žeton Firebase prepozna kot zunanjega ponudnika. Pravila RLS primerjajo `auth.jwt() ->> 'sub'` z `avtor_id` oz. `uporabnik_id`.
- **API ne obide RLS:** do tabel omrežij in lastnih vnosov dostopa z žetonom uporabnika, ne s `service_role`.
- **`service_role`** se uporablja samo v `storitve/register.ts` za branje `gold.podjetniki` in funkcij registra, ki za druge vloge niso dostopne.

Podrobnosti: [06-varnost.md](06-varnost.md) in matrika pravic v [04-podatki.md](04-podatki.md).

## 2.6 Kakovostne lastnosti

| Lastnost | Kako jo dosežemo |
|---|---|
| Varnost | večplastno preverjanje (API in baza), RLS, najmanjše pravice po vlogah, skrivnosti zunaj gita |
| Celovitost podatkov | omejitve CHECK na vseh uporabniških tabelah, validacija JSON vozlišč, povezav in opomb v bazi in v API-ju |
| Sledljivost | surovi zajemi v bronze, zgodovina različic omrežij, beleženje zahtev s pino |
| Odpornost zajema | ponovni poskusi, nadaljevanje po preteku časa, kontrola kakovosti pred osvežitvijo |
| Zmogljivost | indeksi trigram in iskalni ključi za iskanje po imenih, indeks GIN za javna vozlišča, vzporedni zajem s 5 delavci |
| Vzdrževanje | vse spremembe baze kot migracije v gitu, TypeScript, ESLint, ločeni sloji v backendu |
| Stroški | storitve z brezplačnim paketom, brez lastnega strežnika |

## 2.7 Arhitekturne odločitve

Vsaka pomembna odločitev je zapisana kot ADR (Architecture Decision Record) v mapi [adr/](adr/).

| ADR | Odločitev |
|---|---|
| [0001](adr/0001-supabase-postgresql.md) | Supabase (PostgreSQL) kot baza |
| [0002](adr/0002-medaljonska-arhitektura.md) | medaljonska arhitektura podatkov |
| [0003](adr/0003-firebase-auth.md) | Firebase Authentication kot zunanji ponudnik za Supabase |
| [0004](adr/0004-github-actions-zajem.md) | zajem na GitHub Actions s Playwright |
| [0005](adr/0005-hibridni-dostop-express-api.md) | hibridni dostop: Express API za pisanje in iskanje |
| [0006](adr/0006-omrezje-kot-jsonb.md) | omrežje kot dokument JSONB z validacijo v bazi |
| [0007](adr/0007-service-role-samo-register.md) | `service_role` samo za register, odvzem dostopa `anon` |
