# ADR 0002: Medaljonska arhitektura podatkov

- **Stanje:** sprejeto
- **Datum:** november 2026

## Kontekst

Viri imajo različne oblike in se spreminjajo: CSV z OPSI, XML in spletne strani DZ, dinamične strani AJPES. Zajem iz AJPES traja več ur in je lahko blokiran. Če bi podatke čistili med zajemom, bi napaka v čiščenju zahtevala ponoven zajem.

## Odločitev

Podatke hranimo v treh shemah:
- **bronze**: surovi zajemi, kot pridejo iz vira, z zgoščeno vrednostjo SHA-256 in časom zajema,
- **silver**: očiščeni in poenoteni podatki,
- **gold**: tabele, ki jih bere aplikacija, z indeksi za iskanje.

Prehode izvajajo funkcije `silver.osvezi_*` in `gold.osvezi_*`, ki tečejo v eni transakciji.

## Posledice

- (+) Čiščenje lahko kadarkoli ponovimo nad obstoječimi surovimi podatki.
- (+) Nov zapis v bronze nastane le ob spremembi vsebine, zato vidimo zgodovino sprememb.
- (+) Aplikacija nikoli ne vidi napol osveženih podatkov.
- (−) Podatki so shranjeni večkrat, baza je večja.
- (−) Več shem in funkcij za vzdrževanje.

## Zavrnjene možnosti

Neposreden zapis v končne tabele (preprosteje, a brez možnosti ponovne obdelave), ločeno podatkovno skladišče (preveč za obseg projekta).
