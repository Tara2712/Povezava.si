# ADR 0004: Zajem na GitHub Actions s Playwright

- **Stanje:** sprejeto
- **Datum:** november–december 2026

## Kontekst

Zajem mora teči po urniku (mesečno, dvakrat mesečno, tedensko), brez lastnega strežnika. AJPES in DZ sta dinamični spletni strani, ki ju preprosta zahteva HTTP ne prebere v celoti. Zajem iz AJPES traja več ur.

## Odločitev

Zajem teče na **GitHub Actions** v treh cevovodih (`zajem-register.yml`, `zajem-podjetja.yml`, `zajem-politiki.yml`). Dinamične strani beremo z **Playwright** (Chromium), pri AJPES s 5 vzporednimi delavci. Povezava do baze je skrivnost `SUPABASE_DB_URL`.

## Posledice

- (+) Urnik, ročni zagon, skrivnosti in dnevniki brez dodatne infrastrukture.
- (+) Cevovod za AJPES ob preteku časa (320 min) konča brez napake; naslednji zagon nadaljuje pri podjetjih, ki še niso bila preverjena.
- (+) Kontrola kakovosti ustavi osvežitev, če je zajem slab.
- (−) Omejitev trajanja posla (6 ur) in odvisnost od zunanje storitve.
- (−) Zajem dinamičnih strani je občutljiv na spremembe strani virov.

## Zavrnjene možnosti

Cron na lastnem strežniku (vzdrževanje), Supabase Edge Functions (prekratek čas izvajanja za Playwright).
