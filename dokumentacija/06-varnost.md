# 6 Varnost

Dokument opisuje, kaj varujemo, pred kom, s katerimi ukrepi in kaj ostaja odprto. Ukrepi so večplastni: tudi če en sloj odpove (npr. kdo obide API), naslednji (baza) še vedno uveljavi pravice.

## 6.1 Kaj varujemo

| Sredstvo | Zakaj je pomembno |
|---|---|
| zasebna omrežja in zapiski uporabnikov | lahko vsebujejo osebne domneve in raziskave |
| lastne osebe in podjetja uporabnikov | osebni podatki tretjih oseb, ki jih vnese uporabnik |
| podatki o podjetnikih (`gold.podjetniki`) | osebni podatki; množični prenos ni zaželen |
| uporabniški računi | dostop do vseh zgornjih podatkov |
| ključ `service_role`, `SUPABASE_DB_URL` | obideta vsa pravila v bazi |
| razpoložljivost API-ja in zajema | brez njiju aplikacija ne deluje oz. podatki zastarajo |

## 6.2 Meje zaupanja

```
[brskalnik – nezaupanja vreden] ──JWT──► [Express API] ──JWT uporabnika──► [Supabase: RLS]
          │                                   │
          └───────────JWT (branje)────────────┼──────────────────────────► [Supabase: RLS]
                                              └──service_role (samo register)──► [Supabase]
[GitHub Actions] ──SUPABASE_DB_URL──► [PostgreSQL]
```

Vse, kar pride iz brskalnika, je nezaupanja vredno, tudi podatki, ki jih je ustvaril naš frontend. Zato vsako pravilo preverjata strežnik in baza, ne frontend.

## 6.3 Grožnje in ukrepi

| Grožnja | Primer | Ukrepi |
|---|---|---|
| lažna identiteta | ponarejen ali potekel žeton | `firebase-admin.verifyIdToken` v API-ju; Supabase preveri podpis žetona Firebase; frontend žeton osveži pred vsakim klicem |
| dostop do tujih podatkov | branje ali sprememba tujega omrežja s spremenjenim ID-jem | pravila RLS na vseh uporabniških tabelah (`avtor_id` oz. `uporabnik_id` = `sub`); API uporablja žeton uporabnika, ne `service_role` |
| podtikanje lastnika | vstavljanje omrežja s tujim `avtor_id` | `avtor_id`, `uporabnik_id`, `prijavitelj_id` se nastavijo iz žetona; pravice za vstavljanje so dodeljene le za stolpce vsebine |
| neveljavni ali zlonamerni podatki | ogromno omrežje, nepričakovana polja, skript v sliki | shema zod (`strictObject`, dolžine, števila elementov, 500 kB), omejitev telesa 600 kB, omejitve CHECK v bazi z enakimi pravili |
| zunanje slike in sledenje | vozlišče s sliko s tujega strežnika | slike so dovoljene samo iz uporabnikove mape v `slike-oseb` (API in `gold.je_dovoljena_slika`) |
| množični prenos podatkov | skript, ki prenese vse podjetnike | `gold.podjetniki` in funkcije registra samo za `service_role`; prek API-ja le s prijavo in omejitvijo 60 iskanj na minuto |
| preobremenitev | veliko zahtev na API | omejitve hitrosti (300/min splošno, 60/min iskanje, 20/min shranjevanje, 5/uro prijave); omejitev telesa |
| zloraba prijav | lažne množične prijave | vsak uporabnik isto omrežje prijavi enkrat; samo javna tuja omrežja; 5 prijav na uro |
| XSS, clickjacking | vstavljanje skripte v besedilo | React privzeto ubeži besedilo; `helmet` doda varnostne glave (CSP, `X-Frame-Options` …) |
| CSRF | zahteva z drugega spletnega mesta | API ne uporablja piškotkov, ampak glavo `Authorization`; CORS dovoli samo izvore iz `CORS_IZVORI` |
| uhajanje skrivnosti | ključ v gitu ali v brskalniku | `.env` v `.gitignore`, predloge v `.env.example`; `service_role` samo v backendu; skrivnosti v GitHub Secrets, Renderju in Vercelu |
| uhajanje v dnevnikih | žeton v dnevniku strežnika | `pino-http` beleži samo ID zahteve, metodo, pot brez poizvedbe in status; glave se ne beležijo |
| razkritje notranjih napak | sled sklada v odgovoru | napake 500 vrnejo splošno sporočilo; podrobnosti samo v dnevniku |
| zloraba funkcij v bazi | klic `osvezi_*` iz brskalnika | `REVOKE` za `PUBLIC`, `anon`, `authenticated`; `EXECUTE` samo za `etl`; funkcije z `SET search_path = ''` |
| pokvarjen zajem | AJPES vrne prazne strani, podatki se izbrišejo | kontrola kakovosti pred osvežitvijo; osvežitev v eni transakciji |

## 6.4 Avtentikacija

- Prijava: Firebase (e-pošta in geslo, Google). Geslo mora imeti vsaj 6 znakov.
- Sprememba gesla in e-pošte zahteva ponovno prijavo s trenutnim geslom (`reauthenticateWithCredential`); nova e-pošta se potrdi s povezavo (`verifyBeforeUpdateEmail`).
- Žeton: ID žeton Firebase (JWT, velja 1 uro, SDK ga samodejno osveži). V API gre v glavi `Authorization: Bearer`, v Supabase prek možnosti `accessToken` odjemalca.
- Zaščitene strani: `ZascitenaPot` preusmeri neprijavljene na prijavo. To je samo udobje; pravo zaščito izvajata API in baza.

## 6.5 Avtorizacija

Celotna matrika pravic je v [04-podatki.md](04-podatki.md), razdelek 4.5. Ključna pravila:

```sql
-- branje omrežij: javna ali lastna
USING ( javno OR ((SELECT auth.jwt() ->> 'sub') IS NOT NULL
                  AND avtor_id = (SELECT auth.jwt() ->> 'sub')) )

-- lastni vnosi: lastni ali uporabljeni v javnem omrežju
USING ( (… uporabnik_id = (SELECT auth.jwt() ->> 'sub'))
        OR gold.je_v_javnem_omrezju('uporabnik-' || id) )
```

Lastna oseba ali podjetje postane berljivo drugim šele, ko ga avtor uporabi v javnem omrežju.

## 6.6 Upravljanje skrivnosti

| Skrivnost | Kje je | Kdo jo potrebuje |
|---|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | Render, lokalni `backend/.env` | backend (`storitve/register.ts`) |
| `SUPABASE_DB_URL` | GitHub Secrets, lokalni `etl/.env` | cevovodi |
| `SUPABASE_ANON_KEY`, nastavitve Firebase | Vercel, Render | javni podatki, niso skrivnost |

Ob sumu, da je ključ ušel: v Supabase ustvarite nov ključ (Project settings → API) oz. spremenite geslo baze, ga zamenjajte v Renderju oz. GitHub Secrets in preglejte zgodovino gita (`git log -p -S '<del ključa>'`).

## 6.7 Odvisnosti

- Odvisnosti so zaklenjene v `package-lock.json`; Python odvisnosti imajo omejene različice v `requirements.txt`.
- Priporočamo redno `npm audit` v `frontend/` in `backend/` ter vklop Dependabot (`.github/dependabot.yml`) za npm, pip in GitHub Actions.

## 6.8 Odprte točke in priporočila

| # | Točka | Priporočilo |
|---|---|---|
| 1 | Prijave omrežij so dodeljene samo vlogi `authenticated`, ostala pravila pa vlogi `anon`, s katero delujejo žetoni Firebase. | Preverite s pravim žetonom; po potrebi razširite pravilo in `GRANT INSERT` na `anon` s preverjanjem `sub`. |
| 2 | Ni samodejnih testov pravil RLS. | Teste pravil dodajte s pgTAP (glej [08-testiranje.md](08-testiranje.md)). |
| 3 | Potrjena e-pošta ni pogoj za objavo javnega omrežja. | Po želji v API preverite `epostaPotrjena` pred `javno: true`. |
| 4 | Vedri s slikami sta javni: kdor pozna naslov, sliko vidi. | Sprejemljivo za profilne slike; uporabnike opozorite, naj ne nalagajo občutljivih slik. |
| 5 | `SUPABASE_DB_URL` lahko uporablja uporabnika `postgres`. | Uporabite uporabnika, ki ima samo vlogo `etl` (glej [05-etl.md](05-etl.md), razdelek 5.6). |
| 6 | Vmesnik ne omogoča izbrisa računa in podatkov. | Dodajte izbris računa z izbrisom omrežij in lastnih vnosov (zahteva GDPR, glej [07-pravno-in-zasebnost.md](07-pravno-in-zasebnost.md)). |
| 7 | Prijav nihče ne pregleduje, ker ni vmesnika za moderacijo. | Določite postopek in osebo za pregled ter po potrebi preprost pregled v nadzorni plošči Supabase. |
