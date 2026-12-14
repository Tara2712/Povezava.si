# ETL: zajem podatkov

Skripte zajemajo javne podatke v sloje baze Supabase: bronze (izvorni podatki), silver (očiščeni) in gold (za aplikacijo).

| Vir | Skripte | Kje teče |
|---|---|---|
| OPSI, poslovni register | `uvoz_opsi_podjetja.py` | GitHub Actions, `zajem-register.yml` (2. in 17. v mesecu) |
| AJPES | `ajpes_delavci.py` | GitHub Actions, `zajem-podjetja.yml` (1.–7. v mesecu) |
| Državni zbor | `uvoz_poslanci_dz.py`, `opsi_politiki.py`, `scraping_drzavi_zbor.py` | ročno, lokalno (`zajem_politikov.py`) |

## Zakaj se Državni zbor zajema ročno

Strežnik Državnega zbora (`dz-rs.si`) zavrne povezave s strežnikov GitHub Actions (`Connection refused`), iz Slovenije pa deluje. Seznam poslancev se spreminja redko, zato zadošča ročni zagon enkrat na mesec in po vsaki spremembi v sestavi Državnega zbora.

## Priprava

Potreben je Python 3.12 ali novejši.

```bash
cd etl
python -m venv .venv
```

Aktivacija okolja:

- Windows (PowerShell): `.venv\Scripts\Activate.ps1`
- Linux, macOS: `source .venv/bin/activate`

```bash
pip install -r requirements-dev.txt
playwright install chromium
cp .env.example .env
```

V `etl/.env` vpišite `SUPABASE_DB_URL` (Supabase > Project settings > Database > Connection string, URI). Datoteka `.env` je v `.gitignore` in ne sme v repozitorij. Niza povezave ne pošiljajte po klepetu.

## Zajem politikov

Iz korena repozitorija:

```bash
python etl/zajem_politikov.py
```

Skripta po vrsti zažene:

1. `uvoz_poslanci_dz.py`: šifrant Državnega zbora (XML) v `bronze.xml_viri`;
2. `opsi_politiki.py`: osebe iz šifranta v `silver.dz_osebe`;
3. `scraping_drzavi_zbor.py`: profili poslancev v `bronze.drzavni_zbor_zajemi`;
4. `silver.osvezi_poslance()` in `gold.osvezi_politike()`.

Če kateri korak ne uspe, se zajem ustavi. Ponovni zagon je varen, ker skripte ne podvajajo zapisov.

## Zaklenjene odvisnosti

GitHub Actions namesti odvisnosti iz `requirements-lock.txt`, kjer so natančne različice in zgoščene vrednosti (hash) vseh paketov. Namestitev uporablja `--only-binary ":all:" --require-hashes`, zato se ne zažene nobena namestitvena skripta in ne namesti nobena spremenjena datoteka.

Ko spremenite `requirements.txt`, datoteko ponovno ustvarite:

```bash
pip install uv
uv pip compile etl/requirements.txt --universal --python-version 3.12 --generate-hashes --no-header --no-annotate -o etl/requirements-lock.txt
```

Isto velja za `requirements-ci.txt` (orodje `ruff` za preverjanje v CI). Dependabot obe datoteki posodablja sam.

## Preverjanje kode

```bash
ruff check etl
python -m compileall -q etl
```

Isto preverja GitHub Actions (`etl.yml`) ob vsakem PR.
