# 3 Dokumentacija API-ja

Express API je vmesni sloj za pisanje omrežij, iskanje, podrobnosti iz registra in prijave neprimernih omrežij. Branje omrežij, različic, lastnih vnosov in slik gre neposredno v Supabase (glej [02-arhitektura.md](02-arhitektura.md), razdelek 2.4).

- **Osnovni naslov:** lokalno `http://localhost:3000`, v produkciji naslov storitve na Renderju (`VITE_API_URL`)
- **Oblika:** JSON (`Content-Type: application/json`), kodiranje UTF-8
- **Največja velikost telesa:** 600 kB
- **Koda:** `backend/src/poti/`, sheme v `backend/src/sheme/`

## 3.1 Avtentikacija

Zaščitene poti zahtevajo ID žeton Firebase v glavi:

```
Authorization: Bearer <Firebase ID žeton>
```

Žeton v frontendu dobimo z `avtentikacija.currentUser.getIdToken()`; to že naredi funkcija `klicApi` v `frontend/src/storitve/api.ts`. API žeton preveri s `firebase-admin` (podpis, veljavnost, projekt). Isti žeton nato uporabi za klic Supabase, zato pravila RLS veljajo tudi za zahteve prek API-ja.

| Oznaka v tabelah | Pomen |
|---|---|
| **da** | brez veljavnega žetona API vrne `401` |
| **neobvezno** | žeton ni potreben; če je podan, se upošteva (npr. za dostop do lastnega zasebnega omrežja) |
| **ne** | žeton se ne preverja |

## 3.2 Omejitve hitrosti

Omejitve štejejo na uporabnika (`uid`), za neprijavljene na naslov IP. Odgovori vsebujejo glave `RateLimit` in `RateLimit-Policy` (osnutek IETF, različica 8).

| Omejitev | Največ | Okno | Velja za |
|---|---|---|---|
| splošna | 300 zahtev | 1 min | vse poti `/api/*` razen `/api/zdravje` |
| iskanje | 60 zahtev | 1 min | `GET /api/iskanje`, `POST /api/register/podrobnosti`, `GET /api/omrezja/:id/podrobnosti` |
| shranjevanje | 20 zahtev | 1 min | `POST /api/omrezja`, `PUT /api/omrezja/:id` |
| prijave | 5 zahtev | 1 ura | `POST /api/omrezja/:id/prijava` |

## 3.3 Oblika napak

Vse napake imajo enako obliko:

```json
{
  "napaka": {
    "koda": "NEVELJAVNI_PODATKI",
    "sporocilo": "Podatki niso veljavni.",
    "podrobnosti": [
      { "pot": "naslov", "sporocilo": "<sporočilo zod v slovenščini>" }
    ]
  }
}
```

`podrobnosti` so prisotne samo pri napakah validacije. Sporočila validacije so v slovenščini (`z.config(z.locales.sl())`).

| Status | Koda | Kdaj |
|---|---|---|
| 400 | `NEVELJAVNI_PODATKI` | telo, parametri ali poizvedba ne ustrezajo shemi; baza je zavrnila obliko podatkov |
| 400 | `NEVELJAVEN_JSON` | telo ni veljaven JSON |
| 400 | `NEDOVOLJENA_SLIKA` | vozlišče ima sliko, ki ni v uporabnikovi mapi v vedru `slike-oseb` |
| 400 | `ZAVRNILA_BAZA` | baza je zavrnila podatke zaradi omejitve CHECK |
| 401 | `MANJKA_ZETON` | glave `Authorization` ni |
| 401 | `NEVELJAVEN_ZETON` | žeton je potekel ali ni veljaven |
| 403 | `NI_DOVOLJENJA` | pravilo RLS ali pravica v bazi ne dovoli dejanja |
| 404 | `NI_NAJDENO` | pot ne obstaja; omrežje ne obstaja ali ni vaše oz. ni javno |
| 409 | `ZE_PRIJAVLJENO` | uporabnik je to omrežje že prijavil |
| 413 | `PREVELIKA_ZAHTEVA` | telo je večje od 600 kB |
| 429 | `PREVEC_ZAHTEV` | presežena omejitev hitrosti |
| 500 | `NOTRANJA_NAPAKA` | nepričakovana napaka; podrobnosti so samo v dnevniku strežnika |

## 3.4 Končne točke

| Metoda | Pot | Prijava | Omejitev | Opis |
|---|---|---|---|---|
| GET | `/api/zdravje` | ne | – | stanje strežnika |
| GET | `/api/jaz` | da | splošna | podatki prijavljenega uporabnika |
| GET | `/api/iskanje` | da | iskanje | združeno iskanje oseb ali podjetij |
| POST | `/api/register/podrobnosti` | da | iskanje | podrobnosti iz registra za izbrane subjekte |
| POST | `/api/omrezja` | da | shranjevanje | ustvari omrežje |
| PUT | `/api/omrezja/:id` | da | shranjevanje | posodobi lastno omrežje |
| GET | `/api/omrezja/:id/podrobnosti` | neobvezno | iskanje | podrobnosti iz registra za vozlišča omrežja |
| POST | `/api/omrezja/:id/prijava` | da | prijave | prijava neprimernega javnega omrežja |

---

### GET `/api/zdravje`

Preverjanje, ali strežnik teče (Render ga uporablja kot Health Check).

**Odgovor 200**

```json
{ "stanje": "ok", "verzija": "1.0.0", "cas": "2026-12-13T20:15:00.000Z" }
```

---

### GET `/api/jaz`

Vrne podatke iz preverjenega žetona.

**Odgovor 200**

```json
{ "uid": "Xy12abc...", "eposta": "ana@primer.si", "epostaPotrjena": true }
```

---

### GET `/api/iskanje`

Združeno iskanje po javnih podatkih in lastnih vnosih uporabnika. Posamezni viri se iščejo vzporedno; če kateri odpove, API vrne zadetke ostalih in napako zapiše v dnevnik.

**Parametri poizvedbe**

| Parameter | Tip | Omejitve |
|---|---|---|
| `q` | niz | 2–100 znakov (presledki na začetku in koncu se odstranijo) |
| `vrsta` | niz | `osebe` ali `podjetja` |

| `vrsta` | Viri (največ 8 zadetkov na vir) |
|---|---|
| `osebe` | lastne osebe uporabnika, politiki (`gold.isci_politike`), podjetniki (`gold.isci_podjetnike`, prek registra) |
| `podjetja` | lastna podjetja uporabnika, podjetja (`gold.isci_podjetja`) |

**Primer**

```
GET /api/iskanje?q=novak&vrsta=osebe
```

**Odgovor 200**

```json
{
  "rezultati": [
    { "id": "uporabnik-12", "ime": "Ana Novak", "vrsta": "oseba", "podrobnost": "Akademik · FERI", "izvor": "uporabnik" },
    { "id": "politik-P123", "ime": "Janez Novak", "vrsta": "oseba", "podrobnost": "Poslanska skupina X" },
    { "id": "podjetnik-4567", "ime": "Marko Novak", "vrsta": "oseba", "podrobnost": "Ustanovitelj · Podjetje d.o.o." }
  ]
}
```

ID zadetka se uporabi kot ID vozlišča v omrežju:

| Predpona | Subjekt |
|---|---|
| `podjetje-<matična številka>` | `gold.podjetja` |
| `podjetnik-<id>` | `gold.podjetniki` |
| `politik-<šifra osebe>` | `gold.politiki` |
| `uporabnik-<id>` | `gold.uporabniske_osebe` |
| `uporabnik-podjetje-<id>` | `gold.uporabniska_podjetja` |

---

### POST `/api/register/podrobnosti`

Podrobnosti iz poslovnega registra za podjetja, podjetnike in osebe po imenu. Uporablja se za prikaz podrobnosti vozlišč v omrežju, ki ga uporabnik ureja.

**Telo**

| Polje | Tip | Omejitve |
|---|---|---|
| `maticne` | celo število[] | pozitivna, največ 300, privzeto `[]` |
| `podjetniki` | celo število[] | pozitivna, največ 300, privzeto `[]` |
| `imena` | niz[] | 1–300 znakov, največ 100, privzeto `[]` |

Drugih polj ni dovoljeno podati (`strictObject`).

```json
{ "maticne": [5023912000], "podjetniki": [4567], "imena": ["Janez Novak"] }
```

**Odgovor 200**

```json
{
  "ustanovitelji": [{ "maticna_stevilka": 5023912000, "polno_ime": "Marko Novak" }],
  "podjetniki": [{ "id": 4567, "vloga": "ustanovitelj", "funkcija": null, "podjetje": "Podjetje d.o.o." }],
  "vloge": [{ "ime": "Janez Novak", "vir": "politik", "opis": "Poslanec", "zanesljivost": "ime" }]
}
```

`vloge` so najdene samo po ujemanju imena (`zanesljivost: "ime"`), zato gre lahko za drugo osebo z enakim imenom.

---

### POST `/api/omrezja`

Ustvari novo omrežje. Avtor (`avtor_id`, `avtor_ime`) se nastavi v bazi iz žetona; v telesu ga ni mogoče podati.

**Telo**

| Polje | Tip | Omejitve |
|---|---|---|
| `naslov` | niz | 1–120 znakov |
| `javno` | logična vrednost | |
| `zapiski` | niz | največ 20 000 znakov |
| `vozlisca` | Vozlišče[] | največ 300 |
| `povezave` | Povezava[] | največ 1 000 |
| `opombe` | Opomba[] | največ 300 |

`vozlisca`, `povezave` in `opombe` skupaj ne smejo presegati 500 kB.

**Vozlišče**

| Polje | Tip | Omejitve |
|---|---|---|
| `id` | niz | 1–100 znakov, ID s predpono (glej zgoraj) |
| `ime` | niz | največ 300 znakov |
| `vrsta` | niz | `oseba` ali `podjetje` |
| `izvor` | niz | `baza` ali `uporabnik` |
| `x`, `y` | število | položaj na platnu |
| `slika` | niz ali `null` | največ 500 znakov; samo javni URL v `slike-oseb/<uid>/` |
| `barva` | niz ali `null` | `rdeca`, `rumena`, `zelena`, `modra` |

**Povezava**

| Polje | Tip | Omejitve |
|---|---|---|
| `id` | niz | 1–100 znakov |
| `izVozliscaId`, `vVozlisceId` | niz | ID vozlišča |
| `oznaka` | niz | največ 200 znakov |

**Opomba**

| Polje | Tip | Omejitve |
|---|---|---|
| `id`, `vozlisceId` | niz | 1–100 znakov |
| `besedilo` | niz | največ 2 000 znakov |
| `x`, `y` | število | |
| `barva` | niz ali `null` | kot pri vozlišču |

**Primer**

```json
{
  "naslov": "Lastniki podjetja X",
  "javno": false,
  "zapiski": "",
  "vozlisca": [
    { "id": "podjetje-5023912000", "ime": "Podjetje d.o.o.", "vrsta": "podjetje", "izvor": "baza", "x": 0, "y": 0 },
    { "id": "podjetnik-4567", "ime": "Marko Novak", "vrsta": "oseba", "izvor": "baza", "x": 220, "y": 40, "barva": "modra" }
  ],
  "povezave": [
    { "id": "b1f0…", "izVozliscaId": "podjetnik-4567", "vVozlisceId": "podjetje-5023912000", "oznaka": "ustanovitelj" }
  ],
  "opombe": []
}
```

**Odgovor 201** z glavo `Location: /api/omrezja/<id>`

```json
{ "id": "9f3c2b1e-…" }
```

Napake: `400` (validacija, slika, omejitve baze), `401`, `403`, `413`, `429`.

Po shranjevanju sprožilec v bazi zapiše različico v `gold.omrezja_razlicice`.

---

### PUT `/api/omrezja/:id`

Posodobi obstoječe omrežje. Telo je enako kot pri `POST`. `:id` mora biti UUID.

**Odgovor 200**

```json
{ "id": "9f3c2b1e-…" }
```

Napake kot pri `POST`, dodatno `404 NI_NAJDENO`, če omrežje ne obstaja ali ni vaše (RLS posodobitve tujega omrežja ne dovoli).

---

### GET `/api/omrezja/:id/podrobnosti`

Podrobnosti iz registra za vsa vozlišča omrežja. Uporablja se pri ogledu omrežja. Brez žetona deluje samo za javna omrežja; z žetonom tudi za lastna zasebna.

**Odgovor 200:** enak kot pri `POST /api/register/podrobnosti`.

Napake: `400` (`:id` ni UUID), `404` (omrežje ne obstaja ali ni dostopno), `429`.

---

### POST `/api/omrezja/:id/prijava`

Prijava neprimernega omrežja. Prijaviti je mogoče samo javno omrežje drugega uporabnika, vsak uporabnik isto omrežje samo enkrat.

**Telo**

```json
{ "razlog": "Omrežje vsebuje žaljive opombe." }
```

| Polje | Tip | Omejitve |
|---|---|---|
| `razlog` | niz | 1–500 znakov |

**Odgovor 201**

```json
{ "prijavljeno": true }
```

Napake: `400`, `401`, `404` (omrežje ne obstaja, ni javno ali je vaše), `409 ZE_PRIJAVLJENO`, `429` (največ 5 na uro).

> Končna točka obstaja v API-ju in bazi, v vmesniku pa še ni gumba za prijavo (stanje 13. 12. 2026).

## 3.5 Primeri s curl

```bash
API=http://localhost:3000
ZETON="<ID žeton iz brskalnika: await avtentikacija.currentUser.getIdToken()>"

curl $API/api/zdravje

curl -H "Authorization: Bearer $ZETON" "$API/api/iskanje?q=novak&vrsta=osebe"

curl -X POST -H "Authorization: Bearer $ZETON" -H "Content-Type: application/json" \
     -d '{"naslov":"Test","javno":false,"zapiski":"","vozlisca":[],"povezave":[],"opombe":[]}' \
     $API/api/omrezja
```

## 3.6 Varnostne glave in CORS

- `helmet()` doda varnostne glave (npr. `X-Content-Type-Options`, `Strict-Transport-Security`, `Content-Security-Policy`); glava `X-Powered-By` je izklopljena.
- CORS dovoli samo izvore iz `CORS_IZVORI`, metode `GET`, `POST`, `PUT`, `DELETE` in glavi `Authorization`, `Content-Type`; rezultat preverjanja se hrani 10 minut.
- Vsaka zahteva se zabeleži s `pino-http`.

## 3.7 Možna nadgradnja

Sheme zod so en sam vir resnice za validacijo. Iz njih je mogoče samodejno ustvariti specifikacijo OpenAPI (npr. s paketom `zod-openapi`) in jo prikazati s Swagger UI na `/api/dokumentacija`.
