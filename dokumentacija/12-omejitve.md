# 13 Znane omejitve

## Na kratko

- Podatki so tako popolni in sveži, kot so viri in zajem; ustanovitelji in zastopniki so v bazi le za podjetja, ki jih je zajem iz AJPES že obdelal.
- Vloge oseb, najdene po imenu, so lahko napačne (soimenjaki ali lažno dodane osebe iz strani uporabnikov).

## Podatki

| Omejitev | Posledica | Podrobnosti |
|---|---|---|
| ustanovitelji in zastopniki se zajemajo postopoma (1.–7. v mesecu, do 320 min na dan) | za podjetja, ki še niso bila zajeta, ni podjetnikov; oseba se morda ne najde | [05-etl.md](05-etl.md), 5.4 |
| podatki o podjetjih so stari do mesec dni, register do dva tedna, poslanci do teden dni | sprememba v registru se v aplikaciji pokaže z zamikom | [05-etl.md](05-etl.md), 5.1 |
| poslovne enote se iz AJPES ne zajemajo | zanje ni kontaktov in podjetnikov | [05-etl.md](05-etl.md), 5.4 |
| vloge oseb po imenu (`vloge_po_imenu`) se ujemajo samo po imenu | soimenjaki dobijo tuje vloge; API jih označi z `zanesljivost: "ime"` | [03-api.md](03-api.md) |
| osebe iz različnih virov niso povezane v eno identiteto | isti človek je lahko hkrati politik, podjetnik in lastna oseba; to so tri ločena vozlišča | [04-podatki.md](04-podatki.md) |
| akademske povezave nimajo zunanjega vira | akademika je mogoče dodati le ročno kot lastno osebo | [11-zahteve-in-stanje.md](11-zahteve-in-stanje.md) |
| vozlišča se na subjekte sklicujejo z ID-jem v JSONB, ne s tujim ključem | če subjekt izgine iz registra, vozlišče ostane z zadnjim imenom | [ADR 0006](adr/0006-omrezje-kot-jsonb.md) |
| zajem iz AJPES je odvisen od oblike spletne strani | sprememba strani ali blokada ustavi zajem; kontrola kakovosti prepreči pokvarjeno osvežitev | [05-etl.md](05-etl.md), 5.7 |

## Funkcionalnosti

| Omejitev | Posledica | Podrobnosti |
|---|---|---|
| ni brisanja omrežij, lastnih vnosov in računa v vmesniku | uporabnik podatkov ne more sam izbrisati; omrežje lahko le nastavi na zasebno | [04-podatki.md](04-podatki.md), 4.8 |
| ni urejanja lastnih oseb in podjetij v vmesniku | napako v vnosu je treba popraviti z novim vnosom | [11-zahteve-in-stanje.md](11-zahteve-in-stanje.md) |
| prijava omrežja je samo v API-ju | uporabnik prijave ne more oddati iz vmesnika; prijav nihče ne pregleduje | [03-api.md](03-api.md), [06-varnost.md](06-varnost.md) |
| prijava omrežja je v bazi dodeljena samo vlogi `authenticated` | z žetonom Firebase (vloga `anon`) verjetno ne deluje; ni preverjeno | [04-podatki.md](04-podatki.md), 4.5 |
| hrani se zadnjih 30 različic omrežja | starejših različic ni mogoče obnoviti | [04-podatki.md](04-podatki.md) |
| omrežje ima največ 300 vozlišč, 1 000 povezav, 300 opomb, 500 kB | večjih omrežij ni mogoče shraniti | [03-api.md](03-api.md) |
| ni politike zasebnosti in pogojev uporabe | aplikacija še ni pripravljena za javno uporabo | [07-pravno-in-zasebnost.md](07-pravno-in-zasebnost.md) |

## Infrastruktura in kakovost

| Omejitev | Posledica | Podrobnosti |
|---|---|---|
| brezplačni paketi storitev | na Renderju storitev po neaktivnosti zaspi, prva zahteva traja dlje; omejena velikost baze | [ADR 0005](adr/0005-hibridni-dostop-express-api.md) |
| ni samodejnih testov enot, integracije in pravil RLS | regresije odkrijemo šele ročno; CI preverja le lint, tipe in build | [08-testiranje.md](08-testiranje.md) |
| ni samodejnih varnostnih kopij poleg tistih, ki jih ponuja Supabase | obnova je odvisna od paketa Supabase ali ročnega izvoza | [01-namestitev.md](01-namestitev.md), 1.10 |
| pravna podlaga za zajem osebnih podatkov iz AJPES ni potrjena | pred javno objavo je treba preveriti pogoje AJPES in ZPRS-2 | [07-pravno-in-zasebnost.md](07-pravno-in-zasebnost.md) |
