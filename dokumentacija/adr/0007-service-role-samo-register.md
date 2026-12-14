# ADR 0007: service_role samo za register, odvzem dostopa anon

- **Stanje:** sprejeto
- **Datum:** december 2026

## Kontekst

Tabela `gold.podjetniki` in funkcija `vloge_po_imenu` sta bili sprva berljivi za vlogi `anon` in `authenticated`, torej za vsakogar z javnim ključem. Imena podjetnikov in njihove vloge so osebni podatki.

## Odločitev

Dostop do `gold.podjetniki` in funkcij registra (`vloge_po_imenu`, `isci_podjetnike`, `ustanovitelji_podjetij`, `podjetniki_po_id`) imata samo vloga `service_role`. Ključ `service_role` uporablja samo modul `backend/src/storitve/register.ts`, do teh podatkov pa pride uporabnik le prek API-ja, ki zahteva prijavo in omejuje število zahtev (KAN-30, KAN-32).

## Posledice

- (+) Podatkov o podjetnikih ni mogoče množično prenesti z javnim ključem.
- (+) Ključ, ki obide RLS, je na enem mestu v kodi.
- (−) Frontend teh podatkov ne more brati neposredno; vsaka sprememba gre prek API-ja.

## Zavrnjene možnosti

Pravilo RLS za prijavljene (ne prepreči množičnega prenosa s strani prijavljenega uporabnika), pogled z omejenimi stolpci.
