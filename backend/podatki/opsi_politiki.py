import hashlib
import json
import logging
import os
import sys
import urllib.request
import xml.etree.ElementTree as ET
from collections import Counter

import psycopg2
from psycopg2.extras import Json, execute_values

log = logging.getLogger("silver_osebe_dz")

RECORD_TAG = "OSEBA"
LANGS = {"AN", "FR", "IT", "HU"}

DDL = """
CREATE SCHEMA IF NOT EXISTS silver;

CREATE TABLE IF NOT EXISTS silver.dz_osebe (
    id                  BIGSERIAL PRIMARY KEY,
    vir_id              INTEGER     NOT NULL,
    vir_key             TEXT        NOT NULL,
    oseba_sifra         TEXT        NOT NULL,      -- npr. P029
    ime                 TEXT,
    priimek             TEXT,
    akademski_naziv     TEXT,
    spol                TEXT,                      -- M / Z
    je_poslanec         BOOLEAN,
    www_naslov          TEXT,
    osebna_izkaznica    JSONB,                     -- {"sl":..., "an":..., "fr":...}
    dosedanje_delo      JSONB,
    konjicki_zanimivosti JSONB,
    poslanski_mandat    JSONB,                     -- volilna enota, okraj ...
    podatki             JSONB       NOT NULL,      -- celoten zapis osebe (vsa polja)
    sha256              TEXT        NOT NULL,      -- sha256 izvirne XML datoteke
    pridobljeno_ob      TIMESTAMPTZ NOT NULL,
    UNIQUE (vir_id, oseba_sifra)
);
CREATE INDEX IF NOT EXISTS ix_dz_osebe_priimek ON silver.dz_osebe (priimek, ime);
"""


def to_bytes(raw) -> bytes:
    if isinstance(raw, memoryview):
        return raw.tobytes()
    if isinstance(raw, (bytes, bytearray)):
        return bytes(raw)
    if isinstance(raw, str) and raw.startswith("\\x"):
        return bytes.fromhex(raw[2:])
    raise TypeError(f"Nepričakovan tip xml_original: {type(raw)}")


def download(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": "povezava.si/1.0"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        return resp.read()


def clean(text):
    text = (text or "").strip()
    return text or None


def to_value(el):
    kids = list(el)
    if not kids:
        return clean(el.text)
    if all(k.tag in LANGS for k in kids):
        out = {"sl": clean(el.text)}
        for k in kids:
            out[k.tag.lower()] = clean(k.text)
        return {k: v for k, v in out.items() if v is not None} or None
    out = {}
    for k in kids:
        val = to_value(k)
        if k.tag in out:
            if not isinstance(out[k.tag], list):
                out[k.tag] = [out[k.tag]]
            out[k.tag].append(val)
        else:
            out[k.tag] = val
    return out


def parse_osebe(xml_bytes: bytes):
    root = ET.fromstring(xml_bytes) 
    osebe = list(root.iter(RECORD_TAG))
    if not osebe:
        tags = Counter(el.tag for el in root.iter())
        log.error("V datoteki ni elementov <%s>. Najpogostejše oznake: %s",
                  RECORD_TAG, tags.most_common(15))
    for el in osebe:
        rec = to_value(el)
        if isinstance(rec, dict):
            yield rec

def scalar(v):
    if isinstance(v, dict):
        v = v.get("sl")
    if isinstance(v, list):
        v = v[0] if v else None
    return v

def main(vir_key: str = "sifrant-drzavnega-zbora") -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")

    with psycopg2.connect(os.environ["SUPABASE_DB_URL"]) as conn:
        with conn.cursor() as cur:
            cur.execute(DDL)
            cur.execute(
                """SELECT id, vir_key, vir_url, sha256, pridobljeno_ob, xml_original
                   FROM bronze.xml_viri WHERE vir_key = %s""",
                (vir_key,),
            )
            row = cur.fetchone()
            if row is None:
                raise SystemExit(f"Vir '{vir_key}' ne obstaja v bronze.xml_viri")
            vir_id, key, url, stored_sha, pridobljeno_ob, xml_original = row

            try:
                xml_bytes = download(url)
                log.info("Preneseno z %s (%d B)", url, len(xml_bytes))
            except Exception as exc:
                log.warning("Prenos ni uspel (%s), uporabljam xml_original iz baze", exc)
                xml_bytes = to_bytes(xml_original)

            sha = hashlib.sha256(xml_bytes).hexdigest()
            if sha != stored_sha:
                log.warning("sha256 se razlikuje od bronze (%s != %s)", sha, stored_sha)

            rows = []
            for rec in parse_osebe(xml_bytes):
                sifra = scalar(rec.get("OSEBA_SIFRA"))
                if not sifra:
                    log.warning("Preskočen zapis brez OSEBA_SIFRA: %s", rec)
                    continue
                je_poslanec = scalar(rec.get("OSEBA_JE_POSLANEC"))
                rows.append((
                    vir_id, key, sifra,
                    scalar(rec.get("OSEBA_IME")),
                    scalar(rec.get("OSEBA_PRIIMEK")),
                    scalar(rec.get("OSEBA_AKADEMSKI_NAZIV")),
                    scalar(rec.get("OSEBA_SPOL")),
                    None if je_poslanec is None else je_poslanec == "1",
                    scalar(rec.get("OSEBA_WWW_NASLOV")),
                    Json(rec.get("OSEBA_OSEBNA_IZKAZNICA"), dumps=_dumps),
                    Json(rec.get("OSEBA_DOSEDANJE_DELO"), dumps=_dumps),
                    Json(rec.get("OSEBA_KONJICKI_OSEBNE_ZANIMIVOSTI"), dumps=_dumps),
                    Json(rec.get("OSEBA_POSLANSKI_MANDAT"), dumps=_dumps),
                    Json(rec, dumps=_dumps),
                    sha, pridobljeno_ob,
                ))

            if not rows:
                raise SystemExit("Ni oseb za vpis - preveri vir_key / vir_url (glej log).")

            for r in rows:
                for i, v in enumerate(r):
                    if isinstance(v, (dict, list)):
                        print("Problem v stolpcu", i, "oseba", r[2], v)

            cur.execute("DELETE FROM silver.dz_osebe WHERE vir_id = %s", (vir_id,))
            execute_values(
                cur,
                """INSERT INTO silver.dz_osebe
                   (vir_id, vir_key, oseba_sifra, ime, priimek, akademski_naziv, spol,
                    je_poslanec, www_naslov, osebna_izkaznica, dosedanje_delo,
                    konjicki_zanimivosti, poslanski_mandat, podatki, sha256, pridobljeno_ob)
                   VALUES %s""",
                rows,
                page_size=500,
            )
            log.info("Vstavljenih %d oseb v silver.dz_osebe", len(rows))


def _dumps(obj):
    return json.dumps(obj, ensure_ascii=False)


if __name__ == "__main__":
    main(*sys.argv[1:2])