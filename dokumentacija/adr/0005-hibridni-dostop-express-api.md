# ADR 0005: Hibridni dostop: Express API za pisanje in iskanje

- **Stanje:** sprejeto
- **Datum:** december 2026

## Kontekst

V prvi različici je frontend vse pisal neposredno v Supabase. Pravila RLS so varovala lastništvo, niso pa omejevala števila zahtev, velikosti in oblike podatkov ali naslovov slik. Iskanje po podjetnikih je potrebovalo dostop do `gold.podjetniki`, ki ga nismo želeli odpreti vsem.

## Odločitev

Uvedemo **Express API** na Renderju (KAN-31 do KAN-38). Prek API-ja gredo:
- shranjevanje omrežij (`POST`, `PUT /api/omrezja`),
- združeno iskanje (`GET /api/iskanje`),
- podrobnosti registra (`/api/register/podrobnosti`, `/api/omrezja/:id/podrobnosti`),
- prijave omrežij (`POST /api/omrezja/:id/prijava`).

Branje javnih in lastnih omrežij, različic, lastnih vnosov in slik ostane neposredno v Supabase. API do baze dostopa z žetonom uporabnika, zato RLS velja tudi zanj.

## Posledice

- (+) Validacija zod, omejitev hitrosti, helmet in CORS pred bazo; enotne napake z razumljivimi sporočili.
- (+) Ključ `service_role` ostane na strežniku.
- (+) Branje ostane hitro in preprosto.
- (−) En sestavni del več za namestitev in nadzor.
- (−) Dve poti do podatkov, ki ju moramo obe dokumentirati in testirati.
- (−) Na brezplačnem paketu Renderja storitev po neaktivnosti zaspi, zato je prva zahteva počasnejša.

## Zavrnjene možnosti

Vse prek API-ja (več kode, počasnejše branje), vse neposredno v Supabase (brez omejitve hitrosti in s ključem za register v brskalniku).
