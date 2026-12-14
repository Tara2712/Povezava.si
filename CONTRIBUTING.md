# Prispevanje

Pravila, po katerih delamo v repozitoriju Povezava.si.

## Potek dela

1. **Naloga v Jiri.** Vsaka sprememba ima nalogo `KAN-xx`.
2. **Veja iz `development`:**

   ```bash
   git checkout development && git pull
   git checkout -b feat/KAN-xx-kratek-opis     # nova funkcionalnost
   git checkout -b fix/KAN-xx-kratek-opis      # popravek
   ```

3. **Commiti:** kratko sporočilo v slovenščini, v velevniku ali opisno, po potrebi z oznako naloge:

   ```
   KAN-32 omejevanje hitrosti
   tabela prijav omrezij
   ```

4. **Pred pull requestom** lokalno zaženite preverjanja (spodaj).
5. **Pull request v `development`:** naslov z oznako naloge, kratek opis spremembe in kako jo preverimo. Pregleda ga druga članica.
6. **Združitev** po pregledu. Če združitev pokvari `development`, jo razveljavite z gumbom **Revert** na pull requestu in popravek pripravite v novi veji.
7. **Izdaja:** `development` → `main` ob zaključku faze.

## Preverjanja pred pull requestom

| Del | Ukazi |
|---|---|
| frontend | `npm run lint`, `npm run build` |
| backend | `npm run lint`, `npm run typecheck`, `npm test` (ko bodo testi dodani) |
| zajem | `ruff check .`, `pytest` (ko bodo testi dodani) |
| baza | `npx supabase db reset` se izvede brez napak |

## Standardi kodiranja

- **Jezik:** imena v kodi, komentarji, sporočila uporabniku in dokumentacija so v slovenščini (`shraniOmrezje`, `PodatkiOmrezja`, `uporabnik_id`). Brez šumnikov v imenih datotek in identifikatorjih; v besedilih za uporabnika s šumniki.
- **TypeScript:** brez `any`; tipi za podatke iz baze in API-ja. Backend uporablja strogi način (`"strict": true`).
- **React:** funkcijske komponente, ena komponenta na datoteko, ime datoteke enako imenu komponente (`PlatnoOmrezja.tsx`); klici storitev v `storitve/`, ne v komponentah.
- **Backend:** poti v `poti/`, poslovna logika in dostop do baze v `storitve/`, vhodne sheme v `sheme/`. Vsak vhod gre skozi `razcleni(shema, …)`. Napake mečite kot `NapakaApi(status, koda, sporocilo)`.
- **SQL:** imena v malih črkah s podčrtaji, sheme `bronze`, `silver`, `gold`; funkcije z `SET search_path = ''`; vsaka nova tabela v `gold` ima vklopljen RLS in pravila.
- **Python:** PEP 8, `ruff`; konstante z velikimi črkami na vrhu datoteke.
- **CSS:** spremenljivke v `style/spremenljivke.css`, datoteka CSS ob komponenti.

## Spremembe baze

- Nikoli ne spreminjajte že uveljavljene migracije; vedno dodajte novo:

  ```bash
  npx supabase migration new kratek_opis
  ```

- Migracija naj bo v `BEGIN; … COMMIT;` in ponovljiva (`IF NOT EXISTS`, `DROP POLICY IF EXISTS`, `CREATE OR REPLACE`).
- Ob novi tabeli ali funkciji vedno določite pravice (`REVOKE`/`GRANT`) in pravila RLS ter posodobite [docs/04-podatki.md](docs/04-podatki.md).

## Skrivnosti

- Datoteke `.env` niso v gitu; nova spremenljivka gre v ustrezen `.env.example` in v [docs/01-namestitev.md](docs/01-namestitev.md).
- Ključa `service_role` in `SUPABASE_DB_URL` nikoli ne vpisujte v frontend, v kodo ali v sporočila.

## Dokumentacija

Ob spremembi, ki vpliva na uporabo, API, bazo ali namestitev, v istem pull requestu posodobite ustrezen dokument v `docs/`. Pomembno arhitekturno odločitev zapišite kot nov ADR v `docs/adr/`.
