import argparse  #branje argumentov iz terminala
import asyncio  #več strani hkratno obdeluje
import hashlib
import logging  #izpisovanje info.
import os  
import random
import re
import time
from pathlib import Path  #pot do datotek
from typing import Dict, List
from urllib.parse import urljoin  #url

import psycopg
from psycopg.types.json import Jsonb
from playwright.async_api import async_playwright  #odpiranje strani brskalnika

AJPES_URL = "https://www.ajpes.si/"
VIR = "ajpes"  # vrednost stolpca bronze.zajemi.vir

ST_DELAVCEV = 5
VELIKOST_VRSTE = 500
IZPIS_NA_VSAKIH = 50
PRIVZETA_MIN_STAROST_DNI = 30
ST_POSKUSOV = 3
ZAKASNITEV_MIN = 0.2
ZAKASNITEV_MAX = 0.8

STATUS_OK = "ok"
STATUS_NI_NAJDENO = "ni_najdeno"
STATUS_NAPAKA = "napaka"

STOLPEC_MATICNA = "Matična številka podjetja"
STOLPEC_STATUS = "Status zajema"

STOLPCI_IZHODA = [
    STOLPEC_MATICNA,
    STOLPEC_STATUS,
    "Telefon",
    "Email",
    "Datum vpisa",
    "Status aktivnosti",
    "Velikost",
    "Glavna dejavnost",
    "Ustanovitelji",
    "Zastopniki",
]


POLJA_V_JSON = {
    "Telefon": "telefon",
    "Email": "email",
    "Datum vpisa": "datum_vpisa",
    "Status aktivnosti": "status_aktivnosti",
    "Velikost": "velikost",
    "Glavna dejavnost": "glavna_dejavnost",
    "Ustanovitelji": "ustanovitelji",
    "Zastopniki": "zastopniki",
}
POLJA_ZA_SHA = list(POLJA_V_JSON)

OZNAKA_V_STOLPEC = {
    "telefon": "Telefon",
    "elektronski naslov": "Email",
    "datum vpisa": "Datum vpisa",
    "datum vpisa pri registrskem organu": "Datum vpisa",
    "status aktivnosti": "Status aktivnosti",
    "velikost": "Velikost",
    "glavna dejavnost": "Glavna dejavnost",
    "glavna dejavnost (skd)": "Glavna dejavnost",
    "ustanovitelji": "Ustanovitelji",
    "zastopniki": "Zastopniki",
}

OZNAKA_KONTAKT = "telefon/telefaks/e-pošta"
VRSTE_TELEFON = {"telefon", "gsm"}
VRSTE_EMAIL = {"elektronska pošta"}


JS_IZVLECI_PARE = """
() => {
  const pari = [];
  document.querySelectorAll('div.row').forEach(vrstica => {
    const oznaka = vrstica.querySelector(':scope > div.col-sm-5.text-thin');
    const vrednost = vrstica.querySelector(':scope > div.col-sm-7');
    if (oznaka && vrednost) {
      pari.push([oznaka.innerText.trim(), vrednost.innerText.trim()]);
    }
  });
  return pari;
}
"""

OZNAKE_IZPISA = {
    "ustanovitelji": "Ustanovitelji",
    "ustanovitelj": "Ustanovitelji",
    "zastopniki": "Zastopniki",
    "zastopnik": "Zastopniki",
}

JS_IZPIS = """
(oznake) => {
  const norm = s => s.replace(/\\s+/g, ' ').trim().replace(/:$/, '').trim().toLowerCase();
  const rezultat = {};
  document.querySelectorAll('td, th, div, span, dt, label, b, strong, p').forEach(el => {
    if (el.children.length > 0) return;
    const o = norm(el.innerText || el.textContent || '');
    if (!oznake.includes(o) || (o in rezultat)) return;

    let nivo = el;
    let sosed = nivo.nextElementSibling;
    for (let i = 0; i < 2 && !sosed && nivo.parentElement; i++) {
      nivo = nivo.parentElement;
      sosed = nivo.nextElementSibling;
    }
    if (sosed) {
      const besedilo = (sosed.innerText || sosed.textContent || '').trim();
      if (besedilo) rezultat[o] = besedilo;
    }
  });
  return rezultat;
}
"""

dnevnik = logging.getLogger("ajpes")


class PodjetjeNiNajdeno(Exception):
    """Stran se je naložila, a ni ne podatkov podjetja ne prijave."""



def pridobi_maticne(povezava, limit, min_starost_dni: int) -> List[str]:
    """Matične številke iz bronze.opsi, ki jih je treba (ponovno) zajeti.

    Najprej pridejo še nikoli preverjena podjetja, nato tista z najstarejšim
    preverjanjem. Podjetja, preverjena pred manj kot min_starost_dni, se preskočijo.
    Napake se ne beležijo kot preverjanje, zato se ob naslednjem zagonu ponovijo.
    Poslovne enote se izpustijo, ker jih iskanje na AJPES ne najde.
    """
    poizvedba = """
        SELECT o.maticna
        FROM (SELECT DISTINCT "Matična številka" AS maticna
              FROM bronze.opsi
              WHERE "Matična številka" IS NOT NULL
                AND "Pravnoorganizacijska oblika" IS DISTINCT FROM 'Poslovna enota') o
        LEFT JOIN bronze.preverjanja p
               ON p.vir = %s AND p.kljuc = o.maticna::text
        WHERE p.preverjeno_ob IS NULL
           OR p.preverjeno_ob < now() - make_interval(days => %s)
        ORDER BY p.preverjeno_ob NULLS FIRST, o.maticna
    """
    parametri = [VIR, min_starost_dni]
    if limit is not None:
        poizvedba += " LIMIT %s"
        parametri.append(limit)
    vrstice = povezava.execute(poizvedba, parametri).fetchall()
    return [str(v[0]) for v in vrstice]


def izracunaj_sha256(podatki: Dict[str, str]) -> str:
    """Hash vsebine zajema (status + vsa polja v stalnem vrstnem redu), za zaznavo sprememb.
    Enako je izračunan v SQL migraciji, zato morata ostati usklajena."""
    deli = [podatki[STOLPEC_STATUS]] + [podatki.get(s) or "" for s in POLJA_ZA_SHA]
    return hashlib.sha256("\x1f".join(deli).encode("utf-8")).hexdigest()


def v_json(podatki: Dict[str, str]) -> Dict[str, object]:
    """Zajem v obliki za stolpec 'podatki' (prazna polja so null)."""
    zapis = {"status_zajema": podatki[STOLPEC_STATUS]}
    for stolpec, kljuc in POLJA_V_JSON.items():
        zapis[kljuc] = podatki.get(stolpec) or None
    return zapis


def shrani_zajem(povezava, podatki: Dict[str, str]) -> bool:
    """Zapiše zajem v bronze. Vrne True, če je bila dodana nova vrstica.

    Nova vrstica nastane le, če se vsebina razlikuje od ZADNJEGA zajema tega podjetja
    (ne od katerega koli prejšnjega, da se vrnitev na staro stanje pravilno zabeleži).
    Čas preverjanja se vedno osveži v bronze.preverjanja.
    """
    kljuc = str(int(podatki[STOLPEC_MATICNA]))
    status = podatki[STOLPEC_STATUS]
    sha = izracunaj_sha256(podatki)

    with povezava.transaction():
        zadnji = povezava.execute(
            """SELECT sha256 FROM bronze.zajemi
               WHERE vir = %s AND kljuc = %s
               ORDER BY zajeto_ob DESC, id DESC LIMIT 1""",
            (VIR, kljuc),
        ).fetchone()

        nov = zadnji is None or zadnji[0] != sha
        if nov:
            povezava.execute(
                """INSERT INTO bronze.zajemi (vir, kljuc, podatki, sha256)
                   VALUES (%s, %s, %s, %s)""",
                (VIR, kljuc, Jsonb(v_json(podatki)), sha),
            )

        povezava.execute(
            """INSERT INTO bronze.preverjanja (vir, kljuc, preverjeno_ob, status)
               VALUES (%s, %s, now(), %s)
               ON CONFLICT (vir, kljuc)
               DO UPDATE SET preverjeno_ob = EXCLUDED.preverjeno_ob,
                             status = EXCLUDED.status""",
            (VIR, kljuc, status),
        )
    return nov


def normaliziraj_oznako(oznaka: str) -> str:
    return " ".join(oznaka.split()).rstrip(":").strip().lower()


def dodaj_vrednost(podatki: Dict[str, str], stolpec: str, vrednost: str) -> None:
    if not vrednost or vrednost in podatki[stolpec].split(" | "):
        return
    if podatki[stolpec]:
        podatki[stolpec] += " | " + vrednost
    else:
        podatki[stolpec] = vrednost


def razvrsti_kontakte(podatki: Dict[str, str], besedilo: str) -> None:
    """Vrstice oblike '01 7507 231 (Telefon)' razvrsti v Telefon ali Email."""
    for vrstica in besedilo.split("\n"):
        vrstica = vrstica.strip()
        if not vrstica:
            continue
        if not vrstica.endswith(")"):
            continue
        oklepaj = vrstica.rfind("(")
        oznaka = vrstica[oklepaj + 1:-1]
        if oklepaj < 0 or not oznaka or ")" in oznaka:
            continue
        vrednost = vrstica[:oklepaj].strip()
        vrsta = oznaka.strip().lower()
        if vrsta in VRSTE_TELEFON:
            dodaj_vrednost(podatki, "Telefon", vrednost)
        elif vrsta in VRSTE_EMAIL:
            dodaj_vrednost(podatki, "Email", vrednost)


def razvrsti_pare(pari, maticna: str) -> Dict[str, str]:
    podatki = {stolpec: "" for stolpec in STOLPCI_IZHODA}
    podatki[STOLPEC_MATICNA] = maticna
    zadnja_oznaka = ""

    for oznaka, besedilo in pari:
        if not besedilo:
            continue

        o = normaliziraj_oznako(oznaka) if oznaka else zadnja_oznaka
        zadnja_oznaka = o

        if o == OZNAKA_KONTAKT:
            razvrsti_kontakte(podatki, besedilo)
            continue

        stolpec = OZNAKA_V_STOLPEC.get(o)
        if stolpec is None:
            dnevnik.debug("Preskočena oznaka '%s' (%s)", o, maticna)
            continue

        vrednost = " | ".join(" ".join(t.split()) for t in besedilo.split("\n") if t.strip())
        dodaj_vrednost(podatki, stolpec, vrednost)

    return podatki


async def pohitri_kontekst(kontekst):
    """Blokira slike, pisave in medije za vse strani v kontekstu."""
    async def obdelaj_pot(pot):
        if pot.request.resource_type in {"image", "font", "media"}:
            await pot.abort()
        else:
            await pot.continue_()

    await kontekst.route("**/*", obdelaj_pot)
    kontekst.set_default_timeout(10000)
    kontekst.set_default_navigation_timeout(20000)


async def poisci_podjetje(page, maticna: str) -> None:
    """Poišče podjetje in po potrebi opravi anonimno prijavo."""
    await page.goto(AJPES_URL, wait_until="domcontentloaded")

    iskalno_polje = page.locator("#prva_OsnovnoIskanje")
    await iskalno_polje.wait_for(state="visible")
    await iskalno_polje.fill(maticna)
    await page.locator("input[type='submit'][value='IŠČI']").first.click()

    osnovni_podatki = page.locator("h4:has-text('OSNOVNI PODATKI')")
    gumb_prijava = page.locator("a.btn.btn-warning:has-text('PRIJAVA V SISTEM')")

    try:
        await osnovni_podatki.or_(gumb_prijava).first.wait_for(timeout=15000)
    except Exception:
        raise PodjetjeNiNajdeno(maticna)

    if await osnovni_podatki.count() > 0:
        return

    dnevnik.debug("Potrebna prijava")
    await gumb_prijava.first.click()

    anonimno = page.locator("text=Vstopi kot anonimni uporabnik")
    await anonimno.wait_for(state="visible")
    await anonimno.click()

    nadaljuj = page.locator("button.btn.btn-success:has-text('Nadaljuj s prijavo')")
    await nadaljuj.wait_for(state="visible")
    await nadaljuj.click()

    await osnovni_podatki.first.wait_for(timeout=15000)


async def zajemi_osebe(page, maticna: str) -> Dict[str, str]:
    pari = await page.evaluate(JS_IZVLECI_PARE)
    return razvrsti_pare(pari, maticna)


async def zajemi_izpis(page) -> Dict[str, str]:
    """Odpre 'Izpis iz poslovnega registra' in prebere ustanovitelje in zastopnike."""
    povezava = page.locator("a:has-text('Izpis iz poslovnega registra')").first
    href = await povezava.get_attribute("href", timeout=5000)
    if not href:
        return {}

    await page.goto(urljoin(page.url, href), wait_until="domcontentloaded")


    try:
        await page.wait_for_function(
            """() => {
                const tekst = document.body.innerText;
                return !tekst.includes('Preverjanje CAPTCHA poteka')
                    && tekst.length > 500;
            }""",
            timeout=30000
        )
    except Exception:
        dnevnik.warning("Izpis se ni pravilno naložil (CAPTCHA): %s", page.url)
        return {}

    surovo = await page.evaluate(JS_IZPIS, list(OZNAKE_IZPISA))

    rezultat: Dict[str, str] = {stolpec: "" for stolpec in set(OZNAKE_IZPISA.values())}
    for oznaka, besedilo in surovo.items():
        vrednost = " | ".join(" ".join(t.split()) for t in besedilo.split("\n") if t.strip())
        dodaj_vrednost(rezultat, OZNAKE_IZPISA[oznaka], vrednost)
    return {stolpec: v for stolpec, v in rezultat.items() if v}


async def dopolni_iz_izpisa(page, podatki: Dict[str, str]) -> None:
    """Ustanovitelji in zastopniki iz registra (ustanovitelji najprej, nato zastopniki)."""
    maticna = podatki[STOLPEC_MATICNA]
    try:
        izpis = await zajemi_izpis(page)
    except Exception as e:
        dnevnik.warning("%s: izpis iz registra ni uspel: %s", maticna, e)
        return

    if not izpis:
        dnevnik.warning("%s: v izpisu iz registra ni ustanoviteljev ni zastopnikov", maticna)
        return

    if "Ustanovitelji" in izpis:
        podatki["Ustanovitelji"] = izpis["Ustanovitelji"]
    if "Zastopniki" in izpis:
        podatki["Zastopniki"] = izpis["Zastopniki"]


async def obdelaj_maticno(kontekst, page, maticna: str):
    """Poskusi večkrat. Vrne (page, podatki), podatki imajo vedno status."""
    prazno = {stolpec: "" for stolpec in STOLPCI_IZHODA}
    prazno[STOLPEC_MATICNA] = maticna

    for poskus in range(1, ST_POSKUSOV + 1):
        try:
            await poisci_podjetje(page, maticna)
            podatki = await zajemi_osebe(page, maticna)
            await dopolni_iz_izpisa(page, podatki)
            podatki[STOLPEC_STATUS] = STATUS_OK
            return page, podatki

        except PodjetjeNiNajdeno:
            if poskus == ST_POSKUSOV:
                prazno[STOLPEC_STATUS] = STATUS_NI_NAJDENO
                return page, prazno
            dnevnik.debug("%s ni najdeno (poskus %d)", maticna, poskus)

        except Exception as e:
            dnevnik.warning("%s napaka (poskus %d/%d): %s", maticna, poskus, ST_POSKUSOV, e)
            if poskus == ST_POSKUSOV:
                prazno[STOLPEC_STATUS] = STATUS_NAPAKA
                return page, prazno
            try:
                await page.close()
            except Exception:
                pass
            page = await kontekst.new_page()

        await asyncio.sleep(2 ** poskus)

    prazno[STOLPEC_STATUS] = STATUS_NAPAKA
    return page, prazno


# Delavci 
async def delavec(id_delavca: int, brskalnik, vrsta_nalog: asyncio.Queue,
                  vrsta_rezultatov: asyncio.Queue):
    kontekst = await brskalnik.new_context()
    await pohitri_kontekst(kontekst)
    page = await kontekst.new_page()

    try:
        while True:
            naloga = await vrsta_nalog.get()
            try:
                if naloga is None:
                    break

                maticna = naloga
                try:
                    page, podatki = await obdelaj_maticno(kontekst, page, maticna)
                except Exception as e:
                    dnevnik.error("[W%d] Nepričakovana napaka %s: %s", id_delavca, maticna, e)
                    podatki = {stolpec: "" for stolpec in STOLPCI_IZHODA}
                    podatki[STOLPEC_MATICNA] = maticna
                    podatki[STOLPEC_STATUS] = STATUS_NAPAKA
                    page = await kontekst.new_page()

                await vrsta_rezultatov.put(podatki)
                await asyncio.sleep(random.uniform(ZAKASNITEV_MIN, ZAKASNITEV_MAX))
            finally:
                vrsta_nalog.task_done()
    finally:
        await kontekst.close()


def oblikuj_cas(sekunde: float) -> str:
    sekunde = int(sekunde)
    return f"{sekunde // 3600}h {sekunde % 3600 // 60:02d}m {sekunde % 60:02d}s"


async def zapisovalec(vrsta_rezultatov: asyncio.Queue, povezava, skupaj: int) -> Dict[str, int]:
    """Jemlje rezultate delavcev in jih zapisuje v bazo. Zapisovanje teče v niti,
    da ne blokira brskalnikov. Zapis, ki ne uspe, se zabeleži in zagon se nadaljuje."""
    obdelanih = 0
    stevci = {STATUS_OK: 0, STATUS_NI_NAJDENO: 0, STATUS_NAPAKA: 0,
              "novih": 0, "nespremenjenih": 0, "napak_baze": 0}
    zacetek = time.monotonic()

    while True:
        vrstica = await vrsta_rezultatov.get()
        if vrstica is None:
            vrsta_rezultatov.task_done()
            break

        status = vrstica[STOLPEC_STATUS]
        stevci[status] += 1

        if status != STATUS_NAPAKA:
            try:
                nov = await asyncio.to_thread(shrani_zajem, povezava, vrstica)
                stevci["novih" if nov else "nespremenjenih"] += 1
            except Exception as e:
                stevci["napak_baze"] += 1
                dnevnik.error("%s: zapis v bazo ni uspel: %s", vrstica[STOLPEC_MATICNA], e)

        obdelanih += 1
        if obdelanih % IZPIS_NA_VSAKIH == 0 or obdelanih == skupaj:
            pretekli = time.monotonic() - zacetek
            hitrost = obdelanih / pretekli if pretekli else 0
            preostalo = (skupaj - obdelanih) / hitrost if hitrost else 0
            dnevnik.info(
                "%d/%d | %.2f/s | preteklo %s | preostalo ~%s | ok=%d ni=%d napake=%d | "
                "novih=%d nespremenjenih=%d napak_baze=%d",
                obdelanih, skupaj, hitrost,
                oblikuj_cas(pretekli), oblikuj_cas(preostalo),
                stevci[STATUS_OK], stevci[STATUS_NI_NAJDENO], stevci[STATUS_NAPAKA],
                stevci["novih"], stevci["nespremenjenih"], stevci["napak_baze"],
            )

        vrsta_rezultatov.task_done()

    return stevci


# Diagnostika
# pri ukazu dodaj --diagnostika
async def diagnostika(maticna: str, viden: bool):
    """Shrani HTML strani podjetja, prebrane pare in HTML izpisa iz registra."""
    if not re.fullmatch(r"\d{7,10}", maticna):
        raise ValueError("Matična številka mora imeti od 7 do 10 števk.")
    oznaka = f"{int(maticna):0{len(maticna)}d}"

    async with async_playwright() as p:
        brskalnik = await p.chromium.launch(headless=not viden)
        try:
            kontekst = await brskalnik.new_context()
            page = await kontekst.new_page()
            await poisci_podjetje(page, maticna)

            pari = await page.evaluate(JS_IZVLECI_PARE)
            Path(f"diagnostika_{oznaka}.html").write_text(
                await page.content(), encoding="utf-8"
            )
            Path(f"diagnostika_{oznaka}_pari.txt").write_text(
                "".join(f"{kljuc!r} -> {vrednost!r}\n" for kljuc, vrednost in pari),
                encoding="utf-8",
            )
            print(f"Shranjeno: diagnostika_{oznaka}.html in diagnostika_{oznaka}_pari.txt")

            print("\nRazvrščeni podatki:")
            for stolpec, vrednost in razvrsti_pare(pari, maticna).items():
                skrajsano = vrednost if len(vrednost) <= 100 else vrednost[:100] + " ..."
                print(f"  {stolpec}: {skrajsano}")

            try:
                izpis = await zajemi_izpis(page)
                print("\nIz izpisa iz registra:")
                if not izpis:
                    print(f"  (nič najdeno: potrebujem diagnostika_{oznaka}_izpis.html)")
                for stolpec, vrednost in izpis.items():
                    print(f"  {stolpec}: {vrednost}")
            finally:
                Path(f"diagnostika_{oznaka}_izpis.html").write_text(
                    await page.content(), encoding="utf-8"
                )
                print(f"\nShranjeno: diagnostika_{oznaka}_izpis.html")
        finally:
            await brskalnik.close()


async def glavna(args):
    url_baze = os.environ.get("SUPABASE_DB_URL")
    if not url_baze:
        raise RuntimeError("Manjka okoljska spremenljivka SUPABASE_DB_URL.")

    with psycopg.connect(url_baze, autocommit=True, prepare_threshold=None) as povezava:
        maticne = pridobi_maticne(povezava, args.limit, args.min_starost_dni)

        skupaj = len(maticne)
        dnevnik.info("Za obdelavo: %d | delavcev: %d | min. starost: %d dni",
                     skupaj, args.delavcev, args.min_starost_dni)
        if skupaj == 0:
            dnevnik.info("Ni nič za obdelati.")
            return

        vrsta_nalog: asyncio.Queue = asyncio.Queue(maxsize=VELIKOST_VRSTE)
        vrsta_rezultatov: asyncio.Queue = asyncio.Queue(maxsize=VELIKOST_VRSTE)

        async with async_playwright() as p:
            brskalnik = await p.chromium.launch(headless=not args.viden)
            try:
                naloga_zapisovalca = asyncio.create_task(
                    zapisovalec(vrsta_rezultatov, povezava, skupaj)
                )
                naloge_delavcev = [
                    asyncio.create_task(delavec(i + 1, brskalnik, vrsta_nalog, vrsta_rezultatov))
                    for i in range(args.delavcev)
                ]

                for maticna in maticne:
                    await vrsta_nalog.put(maticna)
                for _ in range(args.delavcev):
                    await vrsta_nalog.put(None)

                await asyncio.gather(*naloge_delavcev)
                await vrsta_rezultatov.put(None)
                stevci = await naloga_zapisovalca
            finally:
                await brskalnik.close()

    dnevnik.info("KONČANO. %s", stevci)

    slabih = stevci[STATUS_NAPAKA] + stevci["napak_baze"]
    if slabih > skupaj / 2:
        dnevnik.error("Več kot polovica zapisov je spodletela (%d od %d).", slabih, skupaj)
        raise SystemExit(1)


def preberi_argumente():
    parser = argparse.ArgumentParser(description="Zajem podatkov z AJPES po matični številki v bronze sloj")
    parser.add_argument("--delavcev", type=int, default=ST_DELAVCEV, help="število sočasnih delavcev")
    parser.add_argument("--limit", type=int, default=None, help="obdelaj največ N podjetij (najstarejša najprej)")
    parser.add_argument("--min-starost-dni", type=int, default=PRIVZETA_MIN_STAROST_DNI,
                        help="ponovno zajemi podjetja, preverjena pred več kot toliko dnevi")
    parser.add_argument("--viden", action="store_true", help="prikaži okno brskalnika (za testiranje)")
    parser.add_argument("--podrobno", action="store_true", help="podrobnejši izpis (debug)")
    parser.add_argument("--diagnostika", metavar="MATICNA",
                        help="shrani HTML in prebrane pare za eno matično številko (brez zapisa v bazo)")
    return parser.parse_args()


if __name__ == "__main__":
    argumenti = preberi_argumente()
    logging.basicConfig(
        level=logging.DEBUG if argumenti.podrobno else logging.INFO,
        format="%(asctime)s %(levelname)s %(message)s",
        datefmt="%H:%M:%S",
    )
    logging.getLogger("asyncio").setLevel(logging.WARNING)

    if argumenti.diagnostika:
        asyncio.run(diagnostika(argumenti.diagnostika, argumenti.viden))
    else:
        asyncio.run(glavna(argumenti))