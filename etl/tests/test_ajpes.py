import ajpes_delavci as a
import pytest


def prazni_podatki(maticna="1234567"):
    return a.razvrsti_pare([], maticna)


def test_razvrsti_pare_preslika_oznake_v_stolpce():
    pari = [
        ("Datum vpisa:", "01.02.2003"),
        ("Glavna  dejavnost (SKD)", "62.010 Računalniško\nprogramiranje"),
        ("Velikost", "mikro"),
        ("Neznana oznaka", "prezri me"),
    ]
    podatki = a.razvrsti_pare(pari, "1234567")

    assert podatki["Matična številka podjetja"] == "1234567"
    assert podatki["Datum vpisa"] == "01.02.2003"
    assert podatki["Glavna dejavnost"] == "62.010 Računalniško | programiranje"
    assert podatki["Velikost"] == "mikro"
    assert "prezri me" not in podatki.values()


def test_razvrsti_pare_prazna_oznaka_nadaljuje_prejsnjo():
    pari = [("Zastopniki", "Ana Novak"), ("", "Marko Kos"), ("", "Ana Novak")]
    assert a.razvrsti_pare(pari, "1")["Zastopniki"] == "Ana Novak | Marko Kos"


@pytest.mark.parametrize(
    "vrstica",
    ["brez oklepaja", "(Telefon)", "01 111 (Telefon) x", "01 111 ()", "01 111 (a)b)"],
)
def test_razvrsti_kontakte_preskoci_nepravilne_vrstice(vrstica):
    podatki = prazni_podatki()
    a.razvrsti_kontakte(podatki, vrstica)
    assert podatki["Telefon"] == ""
    assert podatki["Email"] == ""


def test_izracunaj_sha256_je_stabilen_in_zazna_spremembo():
    podatki = prazni_podatki()
    podatki["Status zajema"] = a.STATUS_OK
    prvi = a.izracunaj_sha256(podatki)

    assert prvi == a.izracunaj_sha256(dict(podatki))

    podatki["Telefon"] = "01 111"
    assert a.izracunaj_sha256(podatki) != prvi


def test_v_json_prazna_polja_pretvori_v_null():
    podatki = prazni_podatki()
    podatki["Status zajema"] = a.STATUS_OK
    podatki["Email"] = "info@primer.si"
    zapis = a.v_json(podatki)

    assert zapis["status_zajema"] == "ok"
    assert zapis["email"] == "info@primer.si"
    assert zapis["telefon"] is None
    assert set(zapis) == {"status_zajema", *a.POLJA_V_JSON.values()}


@pytest.mark.parametrize(
    ("sekunde", "izpis"),
    [(0, "0h 00m 00s"), (59.9, "0h 00m 59s"), (3661, "1h 01m 01s")],
)
def test_oblikuj_cas(sekunde, izpis):
    assert a.oblikuj_cas(sekunde) == izpis


class LaznaPovezava:
    def __init__(self, zadnji_sha=None):
        self.zadnji_sha = zadnji_sha
        self.poizvedbe = []

    def transaction(self):
        return self

    def __enter__(self):
        return self

    def __exit__(self, *_):
        return False

    def execute(self, sql, parametri):
        self.poizvedbe.append((" ".join(sql.split()), parametri))
        return self

    def fetchone(self):
        return None if self.zadnji_sha is None else (self.zadnji_sha,)


def zajem():
    podatki = prazni_podatki("0123456")
    podatki["Status zajema"] = a.STATUS_OK
    return podatki


def test_shrani_zajem_doda_vrstico_pri_prvem_zajemu():
    povezava = LaznaPovezava()
    assert a.shrani_zajem(povezava, zajem()) is True
    vstavljanja = [p for p in povezava.poizvedbe if p[0].startswith("INSERT INTO bronze.zajemi")]
    assert len(vstavljanja) == 1
    assert vstavljanja[0][1][1] == "123456"


def test_shrani_zajem_ne_podvaja_nespremenjenega_zajema():
    povezava = LaznaPovezava(zadnji_sha=a.izracunaj_sha256(zajem()))
    assert a.shrani_zajem(povezava, zajem()) is False
    assert not any(p[0].startswith("INSERT INTO bronze.zajemi") for p in povezava.poizvedbe)
    assert any(p[0].startswith("INSERT INTO bronze.preverjanja") for p in povezava.poizvedbe)
