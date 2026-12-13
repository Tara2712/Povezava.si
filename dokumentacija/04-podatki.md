# 4 Podatki

Baza je PostgreSQL v Supabase. Vse spremembe sheme so migracije v `supabase/migrations/` (32 migracij, stanje 13. 12. 2026). Celotno bazo obnovimo z `npx supabase db reset`.

ER diagram sheme gold: [diagrami/ER_diagram.drawio.png](diagrami/ER_diagram.drawio.png).

## 4.1 Sheme in tok podatkov

```
viri ──► bronze ──(silver.osvezi_*)──► silver ──(gold.osvezi_*)──► gold ──► aplikacija
         surovo                         očiščeno                     za aplikacijo
```

| Shema | Namen | Kdo piše | Kdo bere |
|---|---|---|---|
| `bronze` | surovi zajemi iz virov, z zgoščeno vrednostjo SHA-256 | skripte ETL (vloga `etl`) | funkcije `silver.osvezi_*` |
| `silver` | očiščeni in poenoteni podatki | funkcije `silver.osvezi_*` | funkcije `gold.osvezi_*` |
| `gold` | tabele za aplikacijo in uporabniški podatki | funkcije `gold.osvezi_*`, uporabniki (lastni vnosi, omrežja) | API, frontend |
| `storage` | slike (Supabase Storage) | uporabniki | vsi |

Samo shema `gold` je izpostavljena prek API-ja Supabase (`config.toml`: `schemas = ["public", "graphql_public", "gold"]`).

## 4.2 Bronze in silver

| Tabela | Vsebina | Ključ |
|---|---|---|
| `bronze.opsi` | poslovni register iz OPSI (izvirna imena stolpcev, npr. »Matična številka«) | matična številka |
| `bronze.zajemi` | zajemi iz AJPES kot JSONB; nova vrstica le ob spremembi vsebine | `id`; iskanje po (`vir`, `kljuc`, `zajeto_ob`) |
| `bronze.preverjanja` | zadnje preverjanje vsakega podjetja in njegov status (npr. `ni_najdeno`) | (`vir`, `kljuc`) |
| `bronze.podjetja_ajpes` | starejša oblika zajema iz AJPES (pred `bronze.zajemi`) | matična številka |
| `bronze.xml_viri` | izvirni XML šifrant DZ (BYTEA) z licenco in virom | `id`; enolično (`vir_key`, `sha256`) |
| `bronze.drzavni_zbor_zajemi` | HTML profilov poslancev in izluščeni podatki (JSONB) | `id`; enolično (`url`, `sha256`) |
| `silver.podjetja` | združeni podatki OPSI in AJPES | matična številka |
| `silver.dz_osebe` | osebe iz XML šifranta DZ | `id` |
| `silver.drzavni_zbor_poslanci` | poslanci z izluščenimi podatki s profilov | `id` |

## 4.3 Podatkovni slovar sheme gold

### `gold.podjetja` – poslovni subjekti

Vir: OPSI (osnovni podatki) in AJPES (kontakti, status, dejavnost). Polni jo `gold.osvezi_podjetja()`.

| Stolpec | Tip | Pomen |
|---|---|---|
| `maticna_stevilka` | BIGINT, PK | matična številka subjekta |
| `popolno_ime` | TEXT | polno ime iz registra |
| `hseid` | BIGINT | identifikator naslova (HSEID) |
| `pravnoorganizacijska_oblika` | TEXT | npr. d.o.o., s.p. |
| `registrski_organ` | TEXT | organ, ki je subjekt vpisal |
| `ulica`, `hisna_st`, `naselje`, `postna_st`, `posta`, `drzava` | TEXT | naslov sedeža |
| `telefon`, `email` | TEXT | kontakt iz AJPES |
| `datum_vpisa` | DATE | datum vpisa v register |
| `status_aktivnosti` | TEXT | status po AJPES |
| `velikost` | TEXT | velikostni razred |
| `glavna_dejavnost` | TEXT | glavna dejavnost (SKD) |

Indeksi: trigram na `popolno_ime`, iskalni ključ za iskanje brez šumnikov.

### `gold.podjetniki` – ustanovitelji in zastopniki

Vir: AJPES (»Izpis iz poslovnega registra«). Polni jo `gold.osvezi_podjetja()`. **Dostop samo za `service_role`.**

| Stolpec | Tip | Pomen |
|---|---|---|
| `id` | BIGINT, PK | |
| `maticna_stevilka` | BIGINT, FK → `podjetja` | podjetje |
| `polno_ime` | TEXT | ime osebe ali pravne osebe |
| `vloga` | TEXT | `ustanovitelj` ali `zastopnik` (CHECK) |
| `funkcija` | TEXT | npr. direktor, prokurist |
| `je_pravna_oseba` | BOOLEAN | ustanovitelj je podjetje |

Enolično: (`maticna_stevilka`, `vloga`, `polno_ime`, `funkcija`). Indeksi: trigram in ključ imena na `polno_ime`.

### `gold.politiki` – poslanci in osebe iz DZ

Vir: XML šifrant in spletne strani Državnega zbora (CC BY 4.0). Polni jo `gold.osvezi_politike()`.

| Stolpec | Tip | Pomen |
|---|---|---|
| `oseba_sifra` | TEXT, PK | šifra osebe v DZ |
| `ime`, `priimek`, `polno_ime`, `akademski_naziv`, `spol` | TEXT | osebni podatki iz šifranta |
| `je_poslanec` | BOOLEAN | trenutno poslanec |
| `mandat_id`, `poslanska_skupina`, `delovna_telesa`, `mednarodna_dejavnost` | TEXT | funkcije |
| `datum_nastopa_funkcije` | DATE | |
| `volilna_enota`, `okraj_stevilka`, `okraj_naziv`, `poslanska_pisarna` | TEXT | |
| `url_slike`, `profil_url`, `www_naslov` | TEXT | povezave na strani DZ |
| `osebna_izkaznica`, `dosedanje_delo`, `konjicki_zanimivosti` | JSONB | razdelki s profila |
| `vir_poslanci`, `silver_osebe_id`, `bronze_poslanci_id`, `sha256`, `pridobljeno_ob` | – | sledljivost do vira |
| `posodobljeno_ob` | TIMESTAMPTZ | |

### `gold.omrezja` – omrežja uporabnikov

| Stolpec | Tip | Privzeto | Pomen |
|---|---|---|---|
| `id` | UUID, PK | `gen_random_uuid()` | |
| `avtor_id` | TEXT | `auth.jwt() ->> 'sub'` | uid avtorja v Firebase |
| `avtor_ime` | TEXT | `auth.jwt() ->> 'name'` | prikazno ime avtorja |
| `naslov` | TEXT | `'Novo omrežje'` | 1–120 znakov |
| `javno` | BOOLEAN | `false` | vidno vsem |
| `zapiski` | TEXT | `''` | največ 20 000 znakov |
| `vozlisca` | JSONB | `[]` | največ 300 vozlišč |
| `povezave` | JSONB | `[]` | povezave med vozlišči |
| `opombe` | JSONB | `[]` | največ 300 opomb |
| `ustvarjeno_ob` | TIMESTAMPTZ | `now()` | |
| `posodobljeno_ob` | TIMESTAMPTZ | `now()` | posodobi sprožilec ob vsaki spremembi |

Omejitve CHECK: `avtor_id` ni prazen; oblika vozlišč, povezav in opomb (`gold.preveri_vozlisca`, `preveri_povezave`, `preveri_opombe`: dovoljeni ključi, vrste, dolžine, barve, slike samo iz avtorjeve mape); `vozlisca` + `povezave` + `opombe` največ 500 000 bajtov.

**Oblika vozlišča v JSONB**

```json
{ "id": "podjetje-5023912000", "ime": "Podjetje d.o.o.", "vrsta": "podjetje",
  "izvor": "baza", "x": 120, "y": 80, "slika": null, "barva": "modra" }
```

ID s predpono se sklicuje na subjekt (`podjetje-`, `podjetnik-`, `politik-`, `uporabnik-`, `uporabnik-podjetje-`). Sklic ni tuji ključ (glej [ADR 0006](adr/0006-omrezje-kot-jsonb.md)).

Sprožilca: `omrezja_posodobljeno` (pred posodobitvijo nastavi `posodobljeno_ob`) in `omrezja_shrani_razlicico` (po vstavljanju ali spremembi vsebine zapiše različico).

### `gold.omrezja_razlicice` – zgodovina omrežij

| Stolpec | Tip | Pomen |
|---|---|---|
| `id` | BIGINT, PK (identity) | |
| `omrezje_id` | UUID, FK → `omrezja` (ON DELETE CASCADE) | |
| `naslov`, `zapiski` | TEXT | stanje ob shranjevanju |
| `vozlisca`, `povezave`, `opombe` | JSONB | |
| `shranjeno_ob` | TIMESTAMPTZ | |

Piše jo samo sprožilec (`SECURITY DEFINER`). Hrani se zadnjih **30** različic na omrežje; starejše sprožilec izbriše. Sprememba samo polja `javno` ne ustvari nove različice.

### `gold.prijave_omrezij` – prijave neprimernih omrežij

| Stolpec | Tip | Pomen |
|---|---|---|
| `id` | UUID, PK | |
| `omrezje_id` | UUID, FK → `omrezja` (ON DELETE CASCADE) | prijavljeno omrežje |
| `prijavitelj_id` | TEXT | privzeto `auth.jwt() ->> 'sub'` |
| `razlog` | TEXT | 1–500 znakov |
| `ustvarjeno_ob` | TIMESTAMPTZ | |

Enolično: (`omrezje_id`, `prijavitelj_id`) – vsak uporabnik isto omrežje prijavi enkrat.

### `gold.uporabniske_osebe` – osebe, ki jih doda uporabnik

| Stolpec | Tip | Omejitev |
|---|---|---|
| `id` | BIGINT, PK | |
| `uporabnik_id` | TEXT | privzeto iz žetona, ni prazen |
| `ime`, `priimek` | TEXT | 1–100 znakov |
| `tip` | TEXT | 1–50 znakov; vmesnik ponuja `podjetnik`, `akademik`, `politik`, `drugo` |
| `datum_rojstva` | DATE | |
| `poklic` | TEXT | največ 150 |
| `organizacija` | TEXT | največ 200 |
| `kraj`, `drzava` | TEXT | največ 100 |
| `opis` | TEXT | največ 2 000 |
| `vir_url` | TEXT | največ 500, `http(s)://` |
| `ustvarjeno_ob`, `posodobljeno_ob` | TIMESTAMPTZ | |

### `gold.uporabniska_podjetja` – podjetja, ki jih doda uporabnik

| Stolpec | Tip | Omejitev |
|---|---|---|
| `id` | BIGINT, PK | |
| `uporabnik_id` | TEXT | privzeto iz žetona, ni prazen |
| `naziv` | TEXT | 1–200 znakov |
| `maticna_stevilka`, `davcna_stevilka` | TEXT | največ 20 |
| `dejavnost` | TEXT | največ 200 |
| `opis` | TEXT | največ 2 000 |
| `naslov` | TEXT | največ 200 |
| `posta` | TEXT | največ 20 |
| `kraj`, `drzava` | TEXT | največ 100 |
| `spletna_stran`, `vir_url` | TEXT | `http(s)://`, največ 500 |
| `logo_url` | TEXT | brez omejitve |
| `email` | TEXT | oblika e-pošte, največ 200 |
| `telefon` | TEXT | največ 50 |
| `ustvarjeno_ob`, `posodobljeno_ob` | TIMESTAMPTZ | |

## 4.4 Funkcije

| Funkcija | Namen | Kdo jo sme klicati |
|---|---|---|
| `silver.osvezi_podjetja()`, `gold.osvezi_podjetja()` | osvežitev podjetij in podjetnikov | `etl` |
| `silver.osvezi_poslance()`, `gold.osvezi_politike()` | osvežitev politikov | `etl` |
| `gold.isci_podjetja(niz, meja)` | iskanje podjetij po imenu ali matični številki | `anon`, `authenticated`, `service_role` |
| `gold.isci_politike(niz, meja)` | iskanje politikov | `anon`, `authenticated`, `service_role` |
| `gold.isci_podjetnike(niz, meja)` | iskanje podjetnikov | `service_role` |
| `gold.ustanovitelji_podjetij(maticne[])` | ustanovitelji izbranih podjetij | `service_role` |
| `gold.podjetniki_po_id(ids[])` | vloge izbranih podjetnikov | `service_role` |
| `gold.vloge_po_imenu(imena[])` | vloge oseb po ujemanju imena | `service_role` |
| `gold.je_v_javnem_omrezju(id)` | ali je lastni vnos v kakšnem javnem omrežju | `anon`, `authenticated` (uporablja RLS) |
| `gold.preveri_vozlisca`, `preveri_povezave`, `preveri_opombe` | validacija JSONB v omejitvah CHECK | – |
| `gold.iskalni_kljuc`, `iskalne_besede`, `vsebuje_besede`, `kljuc_imena` | normalizacija besedila za iskanje | pomožne |

## 4.5 Matrika pravic

Vloge:

- **anon, authenticated** – odjemalci prek API-ja Supabase z javnim ključem. Zahteve z žetonom Firebase pravila prepoznajo po `auth.jwt() ->> 'sub'`, zato večina pravil velja za obe vlogi in dodatno preveri, da `sub` obstaja.
- **service_role** – obide RLS; uporablja ga samo backend v `storitve/register.ts`.
- **etl** – vloga za zajem (NOLOGIN); ima samo pravice, ki jih potrebujejo skripte in funkcije osvežitve.

Oznake: **R** branje, **I** vstavljanje, **U** sprememba, **D** brisanje, **–** ni dostopa.

| Tabela | anon / authenticated (z žetonom) | brez žetona | service_role | etl |
|---|---|---|---|---|
| `gold.podjetja` | R | R | R | (prek funkcij) |
| `gold.politiki` | R (pravilo za `anon`) | R | R | (prek funkcij) |
| `gold.podjetniki` | – | – | R | (prek funkcij) |
| `gold.omrezja` | R: javna in lastna; I, U, D: lastna (le stolpci vsebine) | R: javna | (obide RLS) | – |
| `gold.omrezja_razlicice` | R: različice lastnih omrežij | – | (obide RLS) | – |
| `gold.prijave_omrezij` | I: samo `authenticated`, javno tuje omrežje, stolpca `omrezje_id`, `razlog` | – | (obide RLS) | – |
| `gold.uporabniske_osebe` | R: lastne in tiste v javnih omrežjih; I, U (izbrani stolpci), D: lastne | R: tiste v javnih omrežjih | (obide RLS) | – |
| `gold.uporabniska_podjetja` | enako kot `uporabniske_osebe` | R: tista v javnih omrežjih | (obide RLS) | – |
| `bronze.*`, `silver.*` | – | – | – | R, I, U (po tabelah) |

`avtor_id`, `uporabnik_id` in `prijavitelj_id` se nastavijo iz žetona. Ker so pravice za vstavljanje in spremembo dodeljene le za stolpce vsebine, jih odjemalec ne more nastaviti sam.

> **Opomba za preverjanje:** pravila za omrežja in lastne vnose so dodeljena vlogi `anon` (žetoni Firebase brez trditve `role` delujejo kot `anon`). Prijave omrežij so dodeljene samo vlogi `authenticated`. Preverite, ali prijava omrežja deluje s pravim žetonom Firebase; če ne, je treba pravilo in pravico razširiti na `anon` z enakim preverjanjem `sub`.

## 4.6 Shramba (Supabase Storage)

| Vedro | Javno | Največ | Vrste | Pot | Kdo nalaga, spreminja in briše |
|---|---|---|---|---|---|
| `profilne-slike` | da | 2 MB | JPEG, PNG, WebP | `<uid>/…` | samo lastnik mape (`foldername[1] = sub`) |
| `slike-oseb` | da | 2 MB | JPEG, PNG, WebP | `<uid>/…` | samo lastnik mape |

Slike v vozliščih omrežja so dovoljene samo iz uporabnikove mape v `slike-oseb`; to preverjata API (`storitve/validacija.ts`) in baza (`gold.je_dovoljena_slika`).

## 4.7 Indeksi (izbor)

| Indeks | Namen |
|---|---|
| trigram na `podjetja.popolno_ime`, `politiki.polno_ime`, `politiki.priimek`, `podjetniki.polno_ime` | iskanje po delu imena |
| iskalni ključi na `podjetja`, `politiki`, `podjetniki` | iskanje brez šumnikov in velikih črk |
| `ix_gold_omrezja_javna_vozlisca` (GIN, `WHERE javno`) | hitro preverjanje, ali je vnos v javnem omrežju |
| `idx_omrezja_avtor`, `idx_uporabniske_osebe_uporabnik`, `idx_uporabniska_podjetja_uporabnik` | lastni podatki uporabnika |
| `ix_zajemi_vir_kljuc_cas` | zadnji zajem podjetja v bronze |

## 4.8 Hramba in brisanje

| Podatki | Hramba |
|---|---|
| surovi zajemi (bronze) | neomejeno; nova vrstica le ob spremembi |
| različice omrežij | zadnjih 30 na omrežje |
| omrežje | neomejeno; ob izbrisu se izbrišejo tudi različice in prijave |
| lastne osebe in podjetja | neomejeno |
| prijave | dokler omrežje obstaja |

Pravila RLS avtorju dovoljujejo brisanje omrežij in lastnih vnosov, vmesnik pa brisanja omrežij, lastnih vnosov in uporabniškega računa še ne ponuja (stanje 13. 12. 2026). Podatki uporabnika zato ostanejo v bazi (glej [07-pravno-in-zasebnost.md](07-pravno-in-zasebnost.md)).
