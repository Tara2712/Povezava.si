# ADR 0003: Firebase Authentication kot zunanji ponudnik za Supabase

- **Stanje:** sprejeto
- **Datum:** november 2026

## Kontekst

Potrebujemo registracijo z e-pošto in prijavo z Googlom, ponastavitev gesla in potrditev e-pošte. Hkrati mora baza vedeti, kdo je uporabnik, da lahko uveljavi pravila RLS.

## Odločitev

Za prijavo uporabimo **Firebase Authentication**. V Supabase ga nastavimo kot zunanjega ponudnika (`[auth.third_party.firebase]`), zato Supabase sprejme ID žeton Firebase in je `auth.jwt() ->> 'sub'` enak `uid` uporabnika. Express API isti žeton preveri s `firebase-admin`.

## Posledice

- (+) Preizkušena prijava z Googlom in upravljanje gesel brez lastne kode.
- (+) En žeton velja za frontend, API in bazo.
- (−) Dva ponudnika: uporabniki so v Firebase, podatki v Supabase, zato tuji ključi na uporabnika v bazi niso mogoči (`avtor_id`, `uporabnik_id` sta besedilo).
- (−) Pravila RLS so zato napisana za vlogi `anon` in `authenticated` in preverjajo prisotnost `sub` v žetonu.

## Zavrnjene možnosti

Supabase Auth (en ponudnik manj), lastna prijava (varnostno tvegano).
