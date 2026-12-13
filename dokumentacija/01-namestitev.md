# 1 Namestitev in zagon

Ta dokument opisuje, kako Povezava.si zaženemo lokalno in kako jo namestimo v produkcijo. Sistem ima štiri dele, ki jih nastavimo v tem vrstnem redu: Firebase, Supabase, backend in frontend. Peti del, zajem podatkov, je neobvezen.

| Del | Mapa | Lokalno | Produkcija |
|---|---|---|---|
| Avtentikacija | – | projekt v Firebase | isti projekt v Firebase |
| Baza | `supabase/` | `supabase start` (Docker) | Supabase |
| Backend | `backend/` | `npm run dev`, vrata 3000 | Render |
| Frontend | `frontend/` | `npm run dev`, vrata 5173 | Vercel |
| Zajem | `etl/`, `.github/workflows/` | ročni zagon skript | GitHub Actions |

## 1.1 Predpogoji

- Node.js 22 ali novejši (backend ima `"engines": { "node": ">=22" }`)
- npm
- Python 3.12
- Docker (samo za lokalni Supabase)
- Git
- račun Google za Firebase, račun za Supabase, Vercel in Render

```bash
git clone https://github.com/Tara2712/Povezava.si.git
cd Povezava.si
git checkout development
npm install          # namesti Supabase CLI (razvojna odvisnost v korenu)
```

## 1.2 Firebase (avtentikacija)

1. V [Firebase Console](https://console.firebase.google.com/) ustvarite projekt.
2. **Authentication → Sign-in method:** vklopite **Email/Password** in **Google**.
3. **Authentication → Settings → Authorized domains:** dodajte `localhost` in produkcijsko domeno na Vercelu.
4. **Project settings → General → Your apps:** dodajte spletno aplikacijo (`</>`). Vrednosti `apiKey`, `authDomain`, `projectId` in `appId` potrebujete za `frontend/.env`.
5. **Project ID** potrebujete še za backend (`FIREBASE_PROJECT_ID`) in za Supabase.

Backend za preverjanje žetonov ne potrebuje servisnega ključa Firebase: `firebase-admin` žeton preveri z javnimi ključi Googla in ID-jem projekta.

## 1.3 Supabase (baza)

### Lokalno

```bash
cp supabase/.env.example supabase/.env     # vpišite FIREBASE_PROJECT_ID
npx supabase start                         # zažene lokalni Supabase v Dockerju
npx supabase db reset                      # ustvari baze in uporabi vse migracije
npx supabase status                        # izpiše API URL, anon key in service_role key
```

V `supabase/config.toml` je Firebase že vklopljen kot zunanji ponudnik avtentikacije (`[auth.third_party.firebase]`), shema `gold` pa je izpostavljena prek API-ja (`schemas = ["public", "graphql_public", "gold"]`).

### Oddaljeni projekt

1. Na [supabase.com](https://supabase.com/) ustvarite projekt.
2. Povežite repozitorij in uporabite migracije:

   ```bash
   npx supabase login
   npx supabase link --project-ref <projekt>
   npx supabase db push
   ```

3. **Authentication → Sign In / Providers → Third-party auth:** dodajte Firebase z istim Project ID.
4. **Project settings → API → Exposed schemas:** dodajte `gold`.
5. **Project settings → API:** prepišite **Project URL**, **anon key** in **service_role key**.
6. **Project settings → Database → Connection string (URI):** naslov za zajem podatkov (`SUPABASE_DB_URL`).

> Ključ `service_role` obide vsa pravila RLS. Vpišite ga samo v `backend/.env` in v nastavitve Renderja, nikoli v frontend ali v git.

## 1.4 Backend (Express API)

```bash
cd backend
npm install
cp .env.example .env
npm run dev                      # tsx watch, http://localhost:3000
curl http://localhost:3000/api/zdravje
# {"stanje":"ok","verzija":"1.0.0","cas":"..."}
```

| Spremenljivka | Primer | Opis |
|---|---|---|
| `NODE_ENV` | `development` | `development`, `test` ali `production` |
| `PORT` | `3000` | vrata strežnika |
| `SUPABASE_URL` | `https://<projekt>.supabase.co` | lokalno `http://127.0.0.1:54321` |
| `SUPABASE_ANON_KEY` | … | javni ključ |
| `SUPABASE_SERVICE_ROLE_KEY` | … | samo za branje registra (`storitve/register.ts`) |
| `FIREBASE_PROJECT_ID` | `povezava-si` | projekt, katerega ID žetone API sprejema |
| `CORS_IZVORI` | `http://localhost:5173` | dovoljeni izvori, ločeni z vejico |
| `ZAUPAJ_PROXYJU` | `0` | število posredniških strežnikov pred API-jem (na Renderju `1`) |

Konfiguracijo ob zagonu preveri shema zod (`src/konfiguracija.ts`). Če spremenljivka manjka ali je napačna, se strežnik ne zažene in izpiše, katera je napačna.

| Ukaz | Kaj naredi |
|---|---|
| `npm run dev` | razvojni strežnik s samodejnim ponovnim zagonom |
| `npm run build` | prevede TypeScript v `dist/` |
| `npm start` | zažene prevedeni strežnik (`dist/streznik.js`) |
| `npm run lint` | ESLint |
| `npm run typecheck` | preverjanje tipov brez prevajanja |

## 1.5 Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev                      # http://localhost:5173
```

| Spremenljivka | Vir |
|---|---|
| `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID` | Firebase → Your apps |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Supabase → API |
| `VITE_API_URL` | naslov backenda, lokalno `http://localhost:3000` |

Vse spremenljivke `VITE_*` so vidne v brskalniku, zato vanje nikoli ne vpisujte skrivnih ključev.

Drugi ukazi: `npm run build` (preverjanje tipov in gradnja v `dist/`), `npm run preview`, `npm run lint`.

## 1.6 Zajem podatkov (neobvezno)

```bash
cd etl
python -m venv .venv
source .venv/bin/activate         # Windows: .venv\Scripts\activate
pip install -r requirements.txt
playwright install chromium
cp .env.example .env              # SUPABASE_DB_URL
```

Prazna baza nima podjetij in politikov. Za razvoj je dovolj manjši zajem:

```bash
python uvoz_opsi_podjetja.py --vsa               # vsi poslovni subjekti iz OPSI
python ajpes_delavci.py --limit 50               # ustanovitelji in zastopniki za 50 podjetij
python uvoz_poslanci_dz.py
python opsi_politiki.py
python scraping_drzavi_zbor.py
```

Nato osvežite sloja silver in gold:

```sql
SELECT silver.osvezi_podjetja();  SELECT gold.osvezi_podjetja();
SELECT silver.osvezi_poslance();  SELECT gold.osvezi_politike();
```

Podrobnosti o cevovodih so v [05-etl.md](05-etl.md).

## 1.7 Namestitev v produkcijo

### Supabase

Uporabite oddaljeni projekt iz razdelka 1.3. Vsako novo migracijo uveljavite z `npx supabase db push`.

### Backend na Renderju

1. **New → Web Service**, povežite repozitorij GitHub.
2. Nastavitve:

   | Polje | Vrednost |
   |---|---|
   | Root Directory | `backend` |
   | Runtime | Node |
   | Build Command | `npm ci && npm run build` |
   | Start Command | `npm start` |
   | Health Check Path | `/api/zdravje` |

3. **Environment:** vse spremenljivke iz razdelka 1.4, z `NODE_ENV=production`, `ZAUPAJ_PROXYJU=1` in `CORS_IZVORI` z domeno na Vercelu (npr. `https://povezava-si.vercel.app`).
4. Prepišite naslov storitve (npr. `https://povezava-si-api.onrender.com`) za `VITE_API_URL`.

### Frontend na Vercelu

1. **Add New → Project**, uvozite repozitorij.
2. **Root Directory:** `frontend`. Vercel sam prepozna Vite (`npm run build`, izhod `dist`).
3. **Environment Variables:** vse spremenljivke iz razdelka 1.5, z `VITE_API_URL` na naslov Renderja.
4. Domeno Vercela dodajte v Firebase (Authorized domains) in v `CORS_IZVORI` na Renderju.

Aplikacija uporablja React Router. Če osvežitev podstrani (npr. `/profil`) vrne 404, v `frontend/` dodajte `vercel.json`:

```json
{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
```

### Zajem na GitHub Actions

**Settings → Secrets and variables → Actions → New repository secret:** `SUPABASE_DB_URL`. Cevovodi se nato zaganjajo po urniku, ročno pa v zavihku **Actions → izberite cevovod → Run workflow**.

## 1.8 Preverjanje po namestitvi

- [ ] `GET <API>/api/zdravje` vrne `{"stanje":"ok", ...}`
- [ ] registracija z e-pošto in prijava z Googlom delujeta
- [ ] `GET <API>/api/jaz` z glavo `Authorization: Bearer <žeton>` vrne `uid`
- [ ] iskanje na strani »Dodaj omrežje« vrne podjetja in osebe
- [ ] omrežje se shrani in se pojavi na profilu
- [ ] javno omrežje je vidno na strani »Omrežja« tudi brez prijave
- [ ] izvoz v PDF deluje
- [ ] ročni zagon cevovoda `zajem-politiki` se konča uspešno

## 1.9 Pogoste težave

| Težava | Vzrok in rešitev |
|---|---|
| Strežnik se ne zažene: »Napačne spremenljivke okolja« | V `backend/.env` manjka ali je napačna spremenljivka, ki jo izpiše sporočilo. |
| Brskalnik javi napako CORS | Izvor frontenda ni v `CORS_IZVORI`. |
| API vrne `401 NEVELJAVEN_ZETON` | Žeton je potekel ali `FIREBASE_PROJECT_ID` na backendu ni isti kot v frontendu. |
| Supabase vrne napako o shemi `gold` | Shema `gold` ni med izpostavljenimi shemami (razdelek 1.3, korak 4). |
| Zapis v bazo vrne `403 NI_DOVOLJENJA` | Firebase ni dodan kot zunanji ponudnik v Supabase ali je Project ID drugačen. |
| Prijava z Googlom: `auth/unauthorized-domain` | Domena ni med Authorized domains v Firebase. |
| `429 PREVEC_ZAHTEV` | Dosežena omejitev hitrosti (glej [03-api.md](03-api.md)); počakajte minuto. |
| Cevovod: »Manjka skrivnost SUPABASE_DB_URL« | Skrivnost v GitHubu ni nastavljena ali je napačno poimenovana. |
