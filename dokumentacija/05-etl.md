# 5 Zajem podatkov (ETL)

Javni podatki pridejo v bazo s tremi cevovodi na GitHub Actions. Vsak zapiše surove podatke v shemo bronze, nato pa v eni transakciji osveži sloja silver in gold. Skripte so v `etl/`, cevovodi v `.github/workflows/`.

## 5.1 Pregled

| Cevovod | Vir | Urnik (UTC) | Trajanje (omejitev) | Skripte |
|---|---|---|---|---|
| `zajem-register.yml` – Posodobitev poslovnega registra (OPSI) | OPSI, CSV | 2. in 17. v mesecu ob 10:17 | 60 min | `uvoz_opsi_podjetja.py` |
| `zajem-podjetja.yml` – Mesečna posodobitev podjetij | AJPES, spletna stran | 1.–7. v mesecu ob 1:23 | 355 min | `ajpes_delavci.py` |
| `zajem-politiki.yml` – Tedenska posodobitev politikov | Državni zbor, XML in spletne strani | ponedeljek ob 3:41 | 60 min | `uvoz_poslanci_dz.py`, `opsi_politiki.py`, `scraping_drzavi_zbor.py` |

Skupno vsem cevovodom:

- tečejo na `ubuntu-latest` s Pythonom 3.12 (odvisnosti iz `etl/requirements.txt`, s predpomnilnikom pip),
- povezavo do baze dobijo iz skrivnosti `SUPABASE_DB_URL`,
- imajo samo pravico branja repozitorija (`permissions: contents: read`),
- imajo skupino `concurrency`, zato isti cevovod ne teče dvakrat hkrati,
- osvežitev silver in gold teče z `psql --single-transaction -v ON_ERROR_STOP=1`: ob napaki se nič ne spremeni.

## 5.2 Viri in licence

| Vir | Naslov | Oblika | Licenca oz. pogoji |
|---|---|---|---|
| OPSI – Poslovni register Slovenije | `https://podatki.gov.si/…/opsiprs.csv` | CSV | odprti podatki na portalu OPSI; licenco preverite na strani nabora |
| AJPES – Poslovni register | `https://www.ajpes.si/` | dinamična spletna stran | javni vpogled; samodejni zajem preverite s pogoji uporabe AJPES (glej [07-pravno-in-zasebnost.md](07-pravno-in-zasebnost.md)) |
| Državni zbor – šifrant | `https://fotogalerija.dz-rs.si/datoteke/opendata/SIF.XML` | XML | CC BY 4.0 (zapisano v `bronze.xml_viri.licenca`) |
| Državni zbor – profili poslancev | `https://www.dz-rs.si/wps/portal/Home/pos/pp/` | spletne strani | javne strani DZ |

## 5.3 Poslovni register (OPSI)

**Kaj naredi:** prenese CSV z vsemi poslovnimi subjekti in posodobi `bronze.opsi`.

1. Prenese `opsiprs.csv` in preveri, da ima pričakovane stolpce.
2. Če ima datoteka manj kot **200 000 vrstic**, se ustavi z napako (zaščita pred nepopolnim prenosom).
3. Vrstice z `COPY` naloži v začasno tabelo `opsi_novo`.
4. `UPDATE bronze.opsi` samo za vrstice, ki so se spremenile (`IS DISTINCT FROM`).
5. Z možnostjo `--vsa` doda še nove subjekte (`INSERT … ON CONFLICT DO NOTHING`).
6. Izpiše število posodobljenih, dodanih in tistih, ki jih v registru ni več.
7. Cevovod pokliče `silver.osvezi_podjetja()` in `gold.osvezi_podjetja()`.

**Ročni zagon:** Actions → Posodobitev poslovnega registra (OPSI) → Run workflow; potrditveno polje »Uvozi tudi podjetja, ki jih še ni v bazi« doda `--vsa`.

Diagram zaporedja: [diagrami/Diagram_zaporedja_Opsi.drawio.png](diagrami/Diagram_zaporedja_Opsi.drawio.png).

## 5.4 Podjetja (AJPES)

**Kaj naredi:** za podjetja iz registra zajame kontakte, status, velikost, dejavnost ter ustanovitelje in zastopnike.

1. **Preverjanje baze:** cevovod se ustavi, če skrivnost manjka ali baza ni dosegljiva.
2. **Diagnostika:** `ajpes_delavci.py --diagnostika 5023912000` poskusi odpreti testno podjetje; do 3 poskusi s 60 s premora. Če AJPES ni dosegljiv, se zajem ne zažene.
3. **Izbira podjetij:** podjetja iz `bronze.opsi`, ki še niso bila preverjena ali so bila preverjena pred več kot `--min-starost-dni` dnevi (v cevovodu 20, privzeto v skripti 30). Najprej pridejo nikoli preverjena, nato najstarejša. Poslovne enote se izpustijo, ker jih iskanje na AJPES ne najde.
4. **Zajem:** 5 vzporednih delavcev Playwright (Chromium). Vsak poišče podjetje po matični številki, prebere osnovne podatke in odpre »Izpis iz poslovnega registra« za ustanovitelje in zastopnike. Vsako podjetje se poskusi do 3-krat, z naključnim premorom 0,2–0,8 s.
5. **Zapis:** za vsako podjetje zapisovalec izračuna SHA-256 vsebine. Nova vrstica v `bronze.zajemi` nastane le, če se razlikuje od zadnjega zajema tega podjetja. V `bronze.preverjanja` se osvežita čas in status (`ok` ali `ni_najdeno`). Podjetja z napako se ne zapišejo, zato se ob naslednjem zagonu poskusijo znova.
6. **Časovna omejitev:** zajem po 320 min prekine `timeout`. Izhodni kodi 124 in 137 cevovod šteje za uspeh (»naslednji zagon nadaljuje«), ker urnik zažene zajem vsak dan od 1. do 7. v mesecu.
7. **Kontrola kakovosti:** če je bilo v zadnjih 6 urah preverjenih vsaj 100 podjetij in ima več kot polovica status `ni_najdeno`, cevovod javi napako »AJPES verjetno blokira zajem« in ne osveži silver in gold.
8. **Osvežitev:** `silver.osvezi_podjetja()` in `gold.osvezi_podjetja()` (časovna omejitev 15 min).

**Ročni zagon:** Actions → Mesečna posodobitev podjetij → Run workflow; polje »Največ podjetij« (privzeto 20, prazno = vsa).

**Možnosti skripte**

| Možnost | Pomen |
|---|---|
| `--delavcev N` | število sočasnih delavcev (privzeto 5) |
| `--limit N` | obdelaj največ N podjetij |
| `--min-starost-dni N` | ponovno zajemi podjetja, preverjena pred več kot N dnevi (privzeto 30) |
| `--viden` | prikaži okno brskalnika (za lokalno testiranje) |
| `--podrobno` | podrobnejši izpis |
| `--diagnostika MATICNA` | shrani HTML in prebrane pare za eno podjetje, brez zapisa v bazo |

Diagram aktivnosti: [diagrami/Diagram_aktivnosti_Ajpes.drawio.png](diagrami/Diagram_aktivnosti_Ajpes.drawio.png); diagram zaporedja: [diagrami/diagram_zaporedja_poosodobitev_AJPES.drawio.png](diagrami/diagram_zaporedja_poosodobitev_AJPES.drawio.png).

## 5.5 Politiki (Državni zbor)

1. `uvoz_poslanci_dz.py` prenese šifrant `SIF.XML` in ga shrani v `bronze.xml_viri` (z virom, licenco in SHA-256). Če se vsebina ni spremenila, se osveži le čas pridobitve.
2. `opsi_politiki.py` prebere zadnji XML iz bronze, razčleni elemente `OSEBA` in jih zapiše v `silver.dz_osebe`.
3. `scraping_drzavi_zbor.py` s Playwright odpre seznam poslancev in vsak profil. HTML in izluščene razdelke shrani v `bronze.drzavni_zbor_zajemi`; enolični ključ (`url`, `sha256`) prepreči podvojene zapise.
4. Cevovod pokliče `silver.osvezi_poslance()` in `gold.osvezi_politike()`.

**Ročni zagon:** Actions → Tedenska posodobitev politikov → Run workflow.

Diagram zaporedja: [diagrami/Diagram_zaporedja_poosodobitev_politikov.drawio.png](diagrami/Diagram_zaporedja_poosodobitev_politikov.drawio.png).

## 5.6 Pravice v bazi

Vloga `etl` (NOLOGIN) ima samo pravice, ki jih zajem potrebuje: `SELECT`, `INSERT`, `UPDATE` na tabelah bronze, `SELECT`, `INSERT`, `DELETE` na `silver.dz_osebe` in `EXECUTE` na štirih funkcijah `osvezi_*` (te tečejo kot `SECURITY DEFINER`). Vlogi `anon` in `authenticated` funkcij za osveževanje ne moreta klicati.

Za najmanjše pravice naj `SUPABASE_DB_URL` uporablja uporabnika baze, ki ima samo vlogo `etl` (npr. `CREATE ROLE zajem LOGIN PASSWORD '…' IN ROLE etl;`), ne uporabnika `postgres`.

## 5.7 Nadzor in ukrepi ob napakah

Stanje cevovodov je v zavihku **Actions**. Ob neuspehu cevovoda, ki teče po urniku, GitHub pošlje obvestilo uporabniku, ki je nazadnje spremenil urnik (`cron`) v datoteki cevovoda.

| Simptom | Verjeten vzrok | Ukrep |
|---|---|---|
| »Manjka skrivnost SUPABASE_DB_URL« | skrivnost ni nastavljena | dodajte jo v Settings → Secrets → Actions |
| `psql: connection … failed` | napačen naslov ali geslo, baza zaustavljena | preverite naslov v Supabase (Connection string) in stanje projekta |
| »AJPES ni dosegljiv, zajem se ne zažene« | AJPES ne deluje ali blokira naslove GitHuba | počakajte na naslednji dan v urniku; lokalno zaženite `--diagnostika --viden` |
| »Več kot polovica podjetij ni bila najdena« | AJPES blokira zajem ali je spremenil stran | silver in gold ostaneta nespremenjena; z `--diagnostika` preverite, ali skripta še najde polja |
| zajem se vsak dan prekine po 320 min | podjetij je preveč za en dan | normalno; preverite, da število preverjenih v `bronze.preverjanja` raste |
| »manj kot 200 000 vrstic« (OPSI) | prenos je bil nepopoln ali se je spremenila oblika | ročno ponovite; preverite naslov in stolpce CSV |
| napaka v `osvezi_*` | nepričakovani podatki v bronze | transakcija se razveljavi, aplikacija ima stare podatke; popravite funkcijo z novo migracijo |
| profil poslanca brez razdelkov | DZ je spremenil HTML | posodobite izbirnike v `scraping_drzavi_zbor.py` |

**Uporabne poizvedbe**

```sql
-- stanje zajema AJPES po statusih
SELECT status, count(*) FROM bronze.preverjanja WHERE vir = 'ajpes' GROUP BY status;

-- koliko podjetij je bilo preverjenih v zadnjem mesecu
SELECT count(*) FROM bronze.preverjanja
WHERE vir = 'ajpes' AND preverjeno_ob > now() - interval '30 days';

-- zadnja pridobitev šifranta DZ
SELECT vir_key, pridobljeno_ob, sha256 FROM bronze.xml_viri ORDER BY pridobljeno_ob DESC LIMIT 5;
```

## 5.8 Lokalni zagon

Glej [01-namestitev.md](01-namestitev.md), razdelek 1.6.
