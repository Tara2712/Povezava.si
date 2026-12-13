# 14 Izzivi in rešitve

Konkretni tehnični problemi, ki so se pojavili med razvojem, in kako smo jih rešili. Vsak izziv navaja, kje v repozitoriju je rešitev.

## 1. Zajem iz AJPES: dinamična stran, dolgo trajanje, blokade

**Problem:** AJPES je dinamična spletna stran, ki je preprosta zahteva HTTP ne prebere. Podjetij je več sto tisoč, zato zajem vseh ne more končati v 6 urah, kolikor sme trajati posel na GitHub Actions. Ob preveč zahtevah ali spremembi strani zajem vrača prazne rezultate.

**Rešitev:**

- Playwright (Chromium) s 5 vzporednimi delavci, naključnim premorom 0,2–0,8 s in do 3 poskusi na podjetje.
- Zajem se po 320 min prekine; cevovod to šteje za uspeh. Ker se izberejo najprej nikoli preverjena in nato najstarejša podjetja, naslednji dan nadaljuje, kjer je ostal (urnik 1.–7. v mesecu).
- Pred zajemom diagnostika na testnem podjetju (do 3 poskusi); ob nedosegljivem AJPES se zajem ne zažene.
- Po zajemu kontrola kakovosti: če ima več kot polovica podjetij status `ni_najdeno`, se silver in gold ne osvežita.
- Nova vrstica v bronze nastane le, če se vsebina (SHA-256) spremeni.

**Kje:** `etl/ajpes_delavci.py`, `.github/workflows/zajem-podjetja.yml` (KAN-4, KAN-21, KAN-22, KAN-23).

## 2. Firebase in Supabase: kdo je uporabnik v bazi

**Problem:** Prvotne tabele `uporabniske_osebe` in `uporabniska_podjetja` so imele `uporabnik_id` kot UUID s tujim ključem na `auth.users` iz Supabase Auth. Uporabniki pa so v Firebase, kjer je `uid` besedilo in ga v `auth.users` ni. Pravila RLS in pravice, dodeljene samo vlogi `authenticated`, za uporabnike Firebase niso zadoščale: popravek jih je dodelil tudi vlogi `anon`, kar kaže, da Supabase žetone Firebase brez trditve `role` obravnava kot `anon`.

**Rešitev:**

- Firebase je v Supabase nastavljen kot zunanji ponudnik avtentikacije.
- Migraciji `gold_fix_uporabniske_osebe` in `gold_fix_uporabniska_podjetja` sta odstranili tuji ključ, `uporabnik_id` spremenili v `TEXT` s privzeto vrednostjo `auth.jwt() ->> 'sub'`.
- Pravila RLS so napisana za vlogi `anon` in `authenticated` in vedno preverijo, da je `sub` v žetonu prisoten in enak lastniku.
- Pravice za vstavljanje so dodeljene samo za stolpce vsebine, zato lastnika ni mogoče podtakniti.

**Kje:** `supabase/migrations/20261209181722_*`, `20261209191757_*`, `20261208180134_*`; [ADR 0003](adr/0003-firebase-auth.md) (KAN-11, KAN-18, KAN-19).

**Ostanek:** prijave omrežij so pozneje dodane le za `authenticated` (glej [12-omejitve.md](12-omejitve.md)).

## 3. Iz neposrednega dostopa v hibridni dostop

**Problem:** Frontend je sprva vse pisal neposredno v Supabase. RLS je varoval lastništvo, ni pa omejeval števila zahtev, velikosti in oblike omrežja ali naslovov slik. Iskanje po podjetnikih je zahtevalo, da je `gold.podjetniki` berljiva z javnim ključem, kar je omogočalo množičen prenos osebnih podatkov.

**Rešitev:**

- Express API v TypeScriptu na Renderju (KAN-31) s preverjanjem žetona, zod, omejevanjem hitrosti, helmet in CORS (KAN-32).
- Shranjevanje omrežij in iskanje prek API-ja (KAN-33, KAN-38); API do baze dostopa z žetonom uporabnika, zato RLS še vedno velja.
- `gold.podjetniki` in funkcije registra samo za `service_role`, ki ga uporablja en modul (KAN-30).
- Pravila obstajajo v obeh slojih: shema zod v API-ju in enake omejitve CHECK v bazi (`gold.preveri_vozlisca` …).

**Kje:** `backend/src/`, `supabase/migrations/20261212*`, `20261213*`; [ADR 0005](adr/0005-hibridni-dostop-express-api.md), [ADR 0007](adr/0007-service-role-samo-register.md).

## 4. Zasebnost lastnih vnosov v javnih omrežjih

**Problem:** Lastne osebe in podjetja so zasebni. Ko jih uporabnik uporabi v javnem omrežju, jih morajo drugi videti, sicer javno omrežje nima podrobnosti. Kopiranje podatkov v omrežje bi pomenilo podvajanje in zastarele kopije.

**Rešitev:** funkcija `gold.je_v_javnem_omrezju(id)` (`SECURITY DEFINER`) preveri, ali je vnos v kakšnem javnem omrežju, z indeksom GIN `ix_gold_omrezja_javna_vozlisca` na vozliščih javnih omrežij. Pravilo RLS za branje dovoli lastniku ali če funkcija vrne `true`.

**Kje:** `supabase/migrations/20261212100100_gold_zasebnost_uporabniskih_vnosov.sql`.

## 5. Nepopoln prenos registra

**Problem:** Če se prenos CSV z OPSI prekine ali portal vrne napako, bi uvoz lahko obravnaval manjkajoča podjetja kot izbrisana.

**Rešitev:** uvoz se ustavi, če ima datoteka manj kot 200 000 vrstic; podatki se naložijo v začasno tabelo in posodobijo le spremenjene vrstice; podjetja, ki jih ni več v registru, se samo preštejejo, ne izbrišejo. Osvežitev silver in gold teče v eni transakciji.

**Kje:** `etl/uvoz_opsi_podjetja.py`, `.github/workflows/zajem-register.yml`.

## 6. Združevanje vzporednih vej in razveljavitve

**Problem:** Dve članici sta vzporedno delali na frontendu in bazi. Nekatere združitve so pokvarile `development`: razveljavljeni sta bili združitvi #2 (KAN-17) in #5 (KAN-5) 27. 11., ter #19 (KAN-27) 10. 12., ki je bila nato z #21 ponovno uveljavljena. Pri premiku datotek v KAN-29 so se nekatere datoteke izgubile in jih je bilo treba vrniti.

**Rešitev:** razveljavitev z gumbom Revert na pull requestu namesto popravljanja na `development`; pred združitvijo prenos `development` v vejo naloge in lokalno preverjanje; pregled pull requesta s strani druge članice. Za prihodnost CI ob vsakem pull requestu zažene lint in build (`.github/workflows/preverjanje.yml`).

**Kje:** zgodovina pull requestov #2, #5, #19–#21, #24; [CONTRIBUTING.md](../CONTRIBUTING.md).

## 7. Prepoznavanje oseb po imenu

**Problem:** Viri nimajo skupnega identifikatorja oseb. Politik iz DZ in zastopnik iz AJPES z enakim imenom sta lahko ista ali različna oseba.

**Rešitev:** ključ imena (`gold.kljuc_imena`, brez šumnikov in velikih črk) z indeksi; funkcija `vloge_po_imenu` vrne vloge iz obeh virov, API pa jih označi z `zanesljivost: "ime"`, da je jasno, da ujemanje ni zanesljivo. Popolna razrešitev identitete ostaja omejitev (glej [12-omejitve.md](12-omejitve.md)).

**Kje:** `supabase/migrations/20261211155045_*`, `20261212100200_*`, `backend/src/storitve/podrobnosti.ts`.

## 8. Zgodovina različic brez dodatne kode v aplikaciji

**Problem:** Uporabnik želi obnoviti prejšnje stanje omrežja, a shranjevanje gre po dveh poteh (API in v preteklosti neposredno).

**Rešitev:** sprožilec `omrezja_shrani_razlicico` v bazi ob vsakem vstavljanju ali spremembi vsebine zapiše različico in obdrži zadnjih 30. Sprememba samo vidnosti ne ustvari nove različice. Deluje ne glede na to, kdo omrežje shrani.

**Kje:** `supabase/migrations/20261211150409_gold_omrezja_razlicice.sql` (KAN-28).
