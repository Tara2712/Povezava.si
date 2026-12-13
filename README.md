<p align="center">
  <img src="frontend/public/Povezava.si.png" alt="Povezava.si" width="180">
</p>

Spletna platforma za raziskovanje, iskanje in vizualizacijo poslovnih povezav med podjetji, podjetniki in politiki v Sloveniji. Podatki se samodejno zajemajo iz javnih virov (AJPES, OPSI, Državni zbor RS). Uporabnik iz njih gradi interaktivna omrežja, dodaja svoje osebe in podjetja, omrežja shrani zasebno ali javno in jih izvozi v PDF.

- **Aplikacija:** https://povezava-si-2ud5.vercel.app/

## Glavne funkcionalnosti

- iskanje po podjetjih, podjetnikih, politikih in lastnih vnosih,
- gradnja omrežja na platnu: vozlišča, povezave z oznakami, opombe in zapiski,
- dodajanje lastnih oseb in podjetij, ki jih v javnih virih ni,
- zgodovina različic omrežja,
- javna omrežja s filtriranjem po subjektih in razvrščanjem,
- prijava neprimernega javnega omrežja,
- izvoz omrežja v PDF,
- uporabniški profil s profilno sliko.

## Arhitektura

| Del | Tehnologije | Gostovanje |
|---|---|---|
| `frontend/` | React 19, TypeScript, Vite, React Router, jsPDF | Vercel |
| `backend/` | Node.js 22, Express 5, TypeScript, firebase-admin, zod, helmet, pino, express-rate-limit | Render |
| `supabase/` | PostgreSQL (sheme bronze, silver, gold), RLS, Storage, migracije | Supabase |
| `etl/` | Python 3.12, Playwright, psycopg, BeautifulSoup | GitHub Actions |
| Avtentikacija | Firebase Authentication (e-pošta in geslo, Google) | Firebase |

**Tok podatkov:** viri → `bronze` (surovi zajem, SHA-256 za zaznavo sprememb) → `silver` (očiščeno) → `gold` (podatki za aplikacijo).

**Dostop do podatkov je hibriden:**
- Shranjevanje omrežij, iskanje, podrobnosti registra in prijave gredo prek **Express API**. Ta preveri Firebase ID žeton, omeji število zahtev in preveri vhod s shemami zod.
- Branje javnih omrežij, profila, različic in slik gre neposredno v **Supabase** z žetonom uporabnika.
- Pravice v obeh primerih uveljavlja baza s pravili RLS. Ključ `service_role` se uporablja samo v `backend/src/storitve/register.ts`.

Diagrami (primeri uporabe, ER, zaporedje, aktivnost, namestitev) so v mapi [`dokumentacija/diagrami/`](dokumentacija/diagrami/).

## Struktura repozitorija

```
.github/workflows/   cevovodi za zajem podatkov (zajem-podjetja, zajem-register, zajem-politiki)
backend/             Express API (src/poti, src/storitve, src/vmesna, src/sheme)
etl/                 skripte za zajem iz AJPES, OPSI in Državnega zbora
frontend/            React aplikacija (src/strani, src/komponente, src/storitve)
supabase/            config.toml in migracije baze
```

## Lokalni zagon

### Predpogoji

- Node.js 22 ali novejši
- Python 3.12
- Supabase CLI (namesti se kot razvojna odvisnost v korenu: `npm install`)
- Docker (za lokalni Supabase)
- projekt v Firebase z omogočeno prijavo z e-pošto in Googlom

### 1. Baza (Supabase)

```bash
npm install
cp supabase/.env.example supabase/.env      # vpiši FIREBASE_PROJECT_ID
npx supabase start                          # lokalni Supabase v Dockerju
npx supabase db reset                       # uporabi vse migracije
```

Za oddaljeni projekt: `npx supabase link --project-ref <projekt>` in nato `npx supabase db push`.

Firebase je v Supabase nastavljen kot zunanji ponudnik avtentikacije (`[auth.third_party.firebase]` v `supabase/config.toml`). V oddaljenem projektu ga vklopi v nadzorni plošči pod Authentication → Third-party auth.

### 2. Backend (Express API)

```bash
cd backend
npm install
cp .env.example .env    # vpiši vrednosti, glej tabelo spodaj
npm run dev             # http://localhost:3000, preverjanje: GET /api/zdravje
```

Drugi ukazi: `npm run build`, `npm start`, `npm run lint`, `npm run typecheck`.

### 3. Frontend

```bash
cd frontend
npm install
cp .env.example .env    # vpiši vrednosti, glej tabelo spodaj
npm run dev             # http://localhost:5173
```

### 4. Zajem podatkov (neobvezno)

```bash
cd etl
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
playwright install chromium
cp .env.example .env    # SUPABASE_DB_URL

python uvoz_opsi_podjetja.py --vsa                       # poslovni register (OPSI)
python ajpes_delavci.py --limit 50                       # ustanovitelji in zastopniki (AJPES)
python uvoz_poslanci_dz.py && python opsi_politiki.py && python scraping_drzavi_zbor.py   # politiki (DZ)
```

Po zajemu osveži sloja silver in gold s klici `silver.osvezi_podjetja()`, `gold.osvezi_podjetja()`, `silver.osvezi_poslance()` in `gold.osvezi_politike()`.

## Okoljske spremenljivke

| Datoteka | Spremenljivka | Opis |
|---|---|---|
| `frontend/.env` | `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID` | nastavitve spletne aplikacije v Firebase |
| | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | naslov in javni ključ projekta Supabase |
| | `VITE_API_URL` | naslov Express API (lokalno `http://localhost:3000`) |
| `backend/.env` | `NODE_ENV`, `PORT` | okolje in vrata strežnika |
| | `SUPABASE_URL`, `SUPABASE_ANON_KEY` | dostop do Supabase z žetonom uporabnika |
| | `SUPABASE_SERVICE_ROLE_KEY` | samo za branje registra; **nikoli v frontend** |
| | `FIREBASE_PROJECT_ID` | projekt, katerega ID žetone API sprejema |
| | `CORS_IZVORI` | dovoljeni izvori, npr. `http://localhost:5173` |
| | `ZAUPAJ_PROXYJU` | `1`, če API teče za posredniškim strežnikom (Render) |
| `etl/.env` | `SUPABASE_DB_URL` | povezava do baze; v GitHub Actions skrivnost z istim imenom |
| `supabase/.env` | `FIREBASE_PROJECT_ID` | za lokalni Supabase |

Datoteke `.env` niso v repozitoriju; predloge so v `.env.example`.

## API

| Metoda | Pot | Prijava | Opis |
|---|---|---|---|
| GET | `/api/zdravje` | ne | stanje strežnika |
| GET | `/api/jaz` | da | podatki prijavljenega uporabnika |
| GET | `/api/iskanje?q=&vrsta=` | da | združeno iskanje subjektov |
| POST | `/api/register/podrobnosti` | da | podrobnosti iz poslovnega registra |
| POST | `/api/omrezja` | da | ustvari omrežje |
| PUT | `/api/omrezja/:id` | da | posodobi lastno omrežje |
| GET | `/api/omrezja/:id/podrobnosti` | neobvezno | podrobnosti vozlišč omrežja |
| POST | `/api/omrezja/:id/prijava` | da | prijava neprimernega javnega omrežja |

Prijava pomeni glavo `Authorization: Bearer <Firebase ID žeton>`. Omejitve na minuto: 300 zahtev skupaj, 60 iskanj in 20 shranjevanj. Prijav omrežij je največ 5 na uro.

## Samodejni zajem (GitHub Actions)

| Cevovod | Vir | Urnik |
|---|---|---|
| `zajem-register.yml` | OPSI – poslovni register (CSV) | 2. in 17. v mesecu |
| `zajem-podjetja.yml` | AJPES – ustanovitelji in zastopniki | 1.–7. v mesecu |
| `zajem-politiki.yml` | Državni zbor RS – poslanci in funkcije | vsak ponedeljek |

Vse cevovode je mogoče zagnati tudi ročno (zavihek Actions). Potrebujejo skrivnost `SUPABASE_DB_URL`. Cevovod za AJPES se ustavi in ne osveži podatkov, če več kot polovica podjetij ni najdenih.

## Razvoj

- Vsaka naloga ima oznako v Jiri (`KAN-xx`) in svojo vejo: `feat/KAN-xx-opis` ali `fix/KAN-xx-opis`.
- Spremembe gredo prek pull requesta v `development`, izdaje pa v `main`.
- Imena v kodi so v slovenščini.
- Spremembe baze so vedno nova migracija v `supabase/migrations/`.

## Avtorici

- Sanja Muršič
- Tara Sedovšek

Skrbnik projekta: Domen Veber

## Licenca

MIT – glej [LICENSE](LICENSE). Podatki Državnega zbora so objavljeni pod licenco CC BY 4.0.
