import argparse
import csv
import io
import os
import urllib.request

import psycopg

VIR_URL = (
    "https://podatki.gov.si/dataset/9ee1a9aa-c224-4995-b2ad-3760d7af0748"
    "/resource/beb70929-3d0d-41c6-9af2-25d525d906d3/download/opsiprs.csv"
)
NAJMANJ_VRSTIC = 200_000  

STOLPCI = [
    "Matična številka", "Popolno ime", "HSEID", "Pravnoorganizacijska oblika",
    "Registrski organ", "Ulica", "Hišna št", "Hišna št  dodatek",
    "Naselje", "Poštna št", "Pošta", "Država",
]


def prenesi_csv() -> bytes:
    zahteva = urllib.request.Request(VIR_URL, headers={"User-Agent": "Povezava.si/1.0"})
    with urllib.request.urlopen(zahteva, timeout=300) as odgovor:
        return odgovor.read()


def preberi_vrstice(vsebina: bytes) -> list:
    bralnik = csv.reader(io.StringIO(vsebina.decode("utf-16"), newline=""))
    glava = [stolpec.strip() for stolpec in next(bralnik)]
    if glava != STOLPCI:
        raise SystemExit(f"Nepričakovani stolpci v CSV: {glava}")

    vrstice = []
    preskocenih = 0
    for vrstica in bralnik:
        if not vrstica or not vrstica[0].isdigit():
            preskocenih += 1
            continue
        vrstice.append([vrednost.strip() or None for vrednost in vrstica])

    print(f"Prebranih: {len(vrstice)}, preskočenih: {preskocenih}")
    return vrstice


def shrani(povezava, vrstice: list, vsa: bool) -> None:
    stolpci = ", ".join(f'"{s}"' for s in STOLPCI)
    ostali = STOLPCI[1:]
    nastavi = ", ".join(f'"{s}" = n."{s}"' for s in ostali)
    staro = ", ".join(f'o."{s}"' for s in ostali)
    novo = ", ".join(f'n."{s}"' for s in ostali)

    with povezava.cursor() as kurzor:
        kurzor.execute("SET LOCAL statement_timeout = '15min'")
        kurzor.execute(
            f"CREATE TEMP TABLE opsi_novo ON COMMIT DROP AS SELECT {stolpci} FROM bronze.opsi LIMIT 0"
        )
        with kurzor.copy(f"COPY opsi_novo ({stolpci}) FROM STDIN") as kopija:
            for vrstica in vrstice:
                kopija.write_row(vrstica)

        kurzor.execute(
            f"""UPDATE bronze.opsi o SET {nastavi}
                FROM opsi_novo n
                WHERE n."Matična številka" = o."Matična številka"
                  AND ({staro}) IS DISTINCT FROM ({novo})"""
        )
        print(f"Posodobljenih: {kurzor.rowcount}")

        if vsa:
            kurzor.execute(
                f"""INSERT INTO bronze.opsi ({stolpci})
                    SELECT {stolpci} FROM opsi_novo
                    ON CONFLICT ("Matična številka") DO NOTHING"""
            )
            print(f"Dodanih: {kurzor.rowcount}")

        kurzor.execute(
            """SELECT count(*) FROM bronze.opsi o
               WHERE NOT EXISTS (SELECT 1 FROM opsi_novo n
                                 WHERE n."Matična številka" = o."Matična številka")"""
        )
        print(f"V bazi, a ne več v registru: {kurzor.fetchone()[0]}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Uvoz Poslovnega registra (OPSI) v bronze sloj")
    parser.add_argument("--vsa", action="store_true", help="dodaj tudi podjetja, ki jih še ni v bazi")
    argumenti = parser.parse_args()

    url_baze = os.environ.get("SUPABASE_DB_URL")
    if not url_baze:
        raise SystemExit("Manjka okoljska spremenljivka SUPABASE_DB_URL.")

    vrstice = preberi_vrstice(prenesi_csv())
    if len(vrstice) < NAJMANJ_VRSTIC:
        raise SystemExit(f"Premalo vrstic ({len(vrstice)}), prenos je verjetno nepopoln.")

    with psycopg.connect(url_baze) as povezava:
        shrani(povezava, vrstice, argumenti.vsa)


if __name__ == "__main__":
    main()
