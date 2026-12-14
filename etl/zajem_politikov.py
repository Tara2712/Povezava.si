import os
import subprocess
import sys
from pathlib import Path

import psycopg

MAPA = Path(__file__).resolve().parent

KORAKI = [
    ("Bronze: šifrant Državnega zbora", "uvoz_poslanci_dz.py"),
    ("Silver: osebe iz šifranta", "opsi_politiki.py"),
    ("Bronze: profili poslancev", "scraping_drzavi_zbor.py"),
]


def nalozi_env() -> None:
    datoteka = MAPA / ".env"
    if not datoteka.exists():
        return
    for vrstica in datoteka.read_text(encoding="utf-8").splitlines():
        vrstica = vrstica.strip()
        if not vrstica or vrstica.startswith("#") or "=" not in vrstica:
            continue
        kljuc, vrednost = vrstica.split("=", 1)
        os.environ.setdefault(kljuc.strip(), vrednost.strip().strip("\"'"))


def osvezi(povezava: str) -> None:
    with psycopg.connect(povezava) as baza:
        baza.execute("SELECT silver.osvezi_poslance()")
        baza.execute("SELECT gold.osvezi_politike()")


def main() -> int:
    nalozi_env()
    povezava = os.environ.get("SUPABASE_DB_URL")
    if not povezava:
        print("Manjka SUPABASE_DB_URL. Vpišite ga v etl/.env (glejte etl/.env.example).")
        return 1

    for naziv, skripta in KORAKI:
        print(f"== {naziv}", flush=True)
        koda = subprocess.run([sys.executable, str(MAPA / skripta)], check=False).returncode
        if koda != 0:
            print(f"Korak »{naziv}« ni uspel (koda {koda}). Zajem je ustavljen.")
            return koda

    print("== Silver in gold: osvežitev", flush=True)
    osvezi(povezava)
    print("Zajem politikov je končan.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
