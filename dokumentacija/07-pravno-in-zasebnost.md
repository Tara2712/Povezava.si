# 7 Pravni vidik in varstvo podatkov

> Ta dokument je pregled vprašanj, ki jih mora projekt nasloviti, in ni pravni nasvet. Odprte točke preverite s skrbnikom projekta, z AJPES in po potrebi s pooblaščeno osebo za varstvo podatkov na fakulteti.

## 7.1 Katere osebne podatke obdelujemo

| Podatki | Vir | Čigavi | Kje |
|---|---|---|---|
| ime, e-pošta, profilna slika, uid | Firebase, uporabnik | uporabniki aplikacije | Firebase, Storage `profilne-slike` |
| imena ustanoviteljev in zastopnikov ter njihove vloge | AJPES | fizične osebe, povezane s podjetji | `bronze.zajemi`, `gold.podjetniki` |
| imena, funkcije, profili, slike poslancev | Državni zbor | javni funkcionarji | `bronze.xml_viri`, `bronze.drzavni_zbor_zajemi`, `gold.politiki` |
| kontakti podjetij (telefon, e-pošta) | AJPES | lahko tudi samostojni podjetniki (fizične osebe) | `gold.podjetja` |
| lastne osebe (ime, poklic, organizacija, kraj, datum rojstva, opis, slika) | uporabnik | tretje osebe, ki jih vnese uporabnik | `gold.uporabniske_osebe`, Storage `slike-oseb` |
| vsebina omrežij in opomb | uporabnik | lahko vsebuje domneve o tretjih osebah | `gold.omrezja`, `gold.omrezja_razlicice` |
| prijave omrežij | uporabnik | prijavitelj | `gold.prijave_omrezij` |

## 7.2 Pravna podlaga (GDPR, ZVOP-2)

| Obdelava | Možna podlaga (čl. 6 GDPR) | Opomba |
|---|---|---|
| uporabniški račun in omrežja | izvajanje pogodbe oz. pogojev uporabe (b) | uporabnik se registrira in sprejme pogoje |
| podatki iz javnih registrov o podjetnikih | zakoniti interes (f) | treba je opraviti in zapisati test tehtanja interesov (glej 7.4) |
| podatki o poslancih | zakoniti interes (f) | javni funkcionarji, podatki o javni funkciji, objavljeni pod CC BY 4.0 |
| lastne osebe, ki jih vnese uporabnik | zakoniti interes uporabnika (f); uporabnik je odgovoren za vsebino | v pogojih uporabe prepovedati vnos občutljivih podatkov (čl. 9 GDPR) |

Za študijski projekt je upravljavec osebnih podatkov ekipa oz. fakulteta, odvisno od dogovora; to določite s skrbnikom.

## 7.3 Viri in pogoji ponovne uporabe

| Vir | Kaj vemo | Kaj je treba preveriti |
|---|---|---|
| OPSI – seznam subjektov PRS | AJPES osnovne javne podatke PRS objavlja kot seznam na portalu OPSI, ki se osvežuje dvakrat mesečno. | licenco nabora na strani OPSI in pogoje navajanja vira |
| AJPES – ePRS (spletni iskalnik) | Iskalnik ePRS je na voljo uporabnikom, ki se brezplačno registrirajo. AJPES za programski dostop ponuja REST API **restPrsInfo**. | ali pogoji uporabe portala dovoljujejo samodejni zajem; ali so imena ustanoviteljev in zastopnikov »javni podatki« za ponovno uporabo (novi Zakon o Poslovnem registru Slovenije, ZPRS-2, iz javnih podatkov izvzema osebne podatke, ki jih tako določa zakon o varstvu osebnih podatkov) |
| Državni zbor – šifrant SIF.XML | licenca CC BY 4.0 (zapisana v `bronze.xml_viri`) | navedba vira v aplikaciji (npr. v nogi ali na strani politika) |
| Državni zbor – profili | javne spletne strani | pogoji uporabe spletišča DZ |

**Priporočila:**

1. Zajem iz AJPES pred javno objavo aplikacije uskladite z AJPES: preverite pogoje uporabe ePRS in možnost uporabe restPrsInfo ali naročila podatkov namesto zajema s spletne strani.
2. V aplikaciji navedite vire in licence (AJPES, OPSI, Državni zbor RS, CC BY 4.0).
3. Zajem naj ostane zmeren (premori med zahtevami, omejeno število delavcev, zajem le spremenjenih podatkov), kot je že nastavljeno.

## 7.4 Test tehtanja interesov (osnutek)

| Vprašanje | Odgovor (osnutek) |
|---|---|
| Kakšen je interes? | pregled poslovnih in političnih povezav za raziskovanje, novinarstvo in preglednost |
| Ali je obdelava potrebna? | podatki so že javni, a razpršeni; združitev je bistvo storitve |
| Kakšna so pričakovanja posameznikov? | podjetniki vedo, da so v javnem registru; ne pričakujejo nujno povezovanja z drugimi viri |
| Kakšno je tveganje? | profiliranje, napačne povezave (ujemanje po imenu), domneve v javnih omrežjih |
| Ukrepi za zmanjšanje tveganja | `gold.podjetniki` samo prek prijave in z omejitvijo; API vloge, najdene po imenu, označi z `zanesljivost: "ime"`; prijava neprimernih omrežij; brez občutljivih podatkov; možnost ugovora in izbrisa |

## 7.5 Pravice posameznikov

| Pravica | Stanje | Kaj manjka |
|---|---|---|
| informiranje (čl. 13, 14) | ni politike zasebnosti | politika zasebnosti in pogoji uporabe v aplikaciji |
| dostop (čl. 15) | uporabnik vidi svoja omrežja in vnose | izvoz vseh podatkov uporabnika |
| popravek (čl. 16) | omrežja in profil je mogoče urejati | urejanje lastnih oseb in podjetij v vmesniku |
| izbris (čl. 17) | pravila RLS ga dovoljujejo, vmesnik ga ne ponuja | izbris omrežja, lastnih vnosov in računa; postopek za zahteve tretjih oseb |
| ugovor (čl. 21) | ni postopka | kontaktni naslov in postopek za podjetnike in poslance, ki ugovarjajo obdelavi |

## 7.6 Obdelovalci in prenos podatkov

| Storitev | Namen | Lokacija podatkov |
|---|---|---|
| Google Firebase | avtentikacija | Googlova infrastruktura (lahko zunaj EU) |
| Supabase | baza in shramba | regija, izbrana ob ustvarjanju projekta |
| Render | backend | regija storitve |
| Vercel | frontend | globalni CDN |
| GitHub | koda in zajem | ZDA |

Za vsako storitev preverite regijo in pogodbo o obdelavi (DPA). Če je mogoče, izberite regijo v EU (Supabase, Render).

## 7.7 Pogoji uporabe

- kdo upravlja storitev in kontakt,
- namen storitve in omejitev odgovornosti za točnost podatkov (podatki so iz javnih virov, ujemanje oseb po imenu je lahko napačno),
- prepoved žaljive, neresnične ali diskriminatorne vsebine v javnih omrežjih in opombah,
- prepoved vnosa občutljivih osebnih podatkov (zdravje, veroizpoved, politično prepričanje …) o tretjih osebah,
- uporabnik je odgovoren za vsebino, ki jo vnese in objavi,
- prijava neprimernih omrežij in odstranitev vsebine,
- navedba virov in licenc.

## 7.8 Licenca kode

Koda je pod licenco MIT (`LICENSE`). Licenca velja za kodo, ne za podatke iz virov; za te veljajo pogoji posameznega vira.

## 7.9 Povzetek odprtih točk

1. Preveriti pogoje AJPES za samodejni zajem in status imen ustanoviteljev in zastopnikov po ZPRS-2.
2. Napisati politiko zasebnosti in pogoje uporabe ter ju objaviti v aplikaciji.
3. Navesti vire in licence v aplikaciji.
4. Dodati izbris računa in podatkov ter kontakt za ugovore.
5. Določiti upravljavca podatkov in preveriti regije ter pogodbe o obdelavi.
