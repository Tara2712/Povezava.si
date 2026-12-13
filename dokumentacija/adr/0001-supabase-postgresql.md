# ADR 0001: Supabase (PostgreSQL) kot baza

- **Stanje:** sprejeto
- **Datum:** november 2026

## Kontekst

Podatki o podjetjih, podjetnikih in politikih so relacijski (podjetje ima ustanovitelje, oseba ima funkcije). Potrebujemo iskanje po imenih s šumniki, pravila dostopa po uporabniku, shranjevanje slik in gostovano bazo brez lastnega strežnika. Ekipa pozna SQL.

## Odločitev

Uporabimo **Supabase**: gostovani PostgreSQL s samodejnim REST API-jem (PostgREST), pravili RLS, shrambo datotek in orodjem CLI za migracije. Vse spremembe sheme so migracije v `supabase/migrations/`.

## Posledice

- (+) PostgreSQL omogoča pravila RLS, omejitve CHECK, sprožilce, funkcije in razširitev `pg_trgm` za iskanje po delih imen.
- (+) Shema baze je v gitu in jo lahko kdorkoli obnovi z `supabase db reset`.
- (+) Frontend lahko varno bere neposredno iz baze, ker pravice uveljavlja baza.
- (−) Logika je deloma v SQL (funkcije `osvezi_*`, `isci_*`), ki ga je težje testirati kot TypeScript.
- (−) Odvisnost od ponudnika; selitev pa je mogoča, ker je jedro navaden PostgreSQL.

## Zavrnjene možnosti

Firebase Firestore (dokumentna baza, slabša za relacije in iskanje), lastni PostgreSQL na strežniku (vzdrževanje, varnostne posodobitve).
