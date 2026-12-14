import pytest
import scraping_drzavi_zbor as dz


@pytest.mark.parametrize(
    ("vhod", "izhod"),
    [("  Janez \n\t Novak  ", "Janez Novak"), ("", ""), (None, "")],
)
def test_pocisti_vrednost(vhod, izhod):
    assert dz.pocisti_vrednost(vhod) == izhod


def test_normaliziraj_ime_za_primerjavo():
    assert dz.normaliziraj_ime("Dr. Žiga Čeh-Šoštar") == dz.normaliziraj_ime("dr ŽIGA čeh šoštar")
    assert dz.normaliziraj_ime(None) == ""


def test_najdi_poslanca_zahteva_datum_nastopa():
    besedilo = "Poslanec v naslovu. " + "x" * 900 + " Poslanec Datum nastopa funkcije 1.1.2022"
    assert dz.najdi_poslanca(besedilo) == besedilo.rindex("Poslanec")
    assert dz.najdi_poslanca("Poslanec brez datuma") == -1


HTML = """<html><body><h1>Janez Novak</h1><img src='/slika.jpg'>
<div>vsebina</div></body></html>"""

BESEDILO = (
    "Janez Novak Poslanec Datum nastopa funkcije 13.5.2022. "
    "Poslanska pisarna Ljubljana, Šubičeva 4. "
    "Delovna telesa Odbor za finance. "
    "Mednarodna dejavnost Svet Evrope. "
    "Vse poslanke in poslanci"
)


def test_pridobi_podatke_strani_sestavi_profil():
    rezultat = dz.pridobi_podatke_strani(HTML, "Janez Novak", "https://www.dz-rs.si/", BESEDILO)

    assert rezultat["ime"] == "Janez Novak"
    assert rezultat["podatki"]["delovna_telesa"] == "Odbor za finance."
    assert rezultat["podatki"]["mednarodna_dejavnost"] == "Svet Evrope."
    assert rezultat["html"].startswith('<div id="profil-poslanca"><h1>Janez Novak</h1>')
    assert 'src="https://www.dz-rs.si/slika.jpg"' in rezultat["html"]
    assert "Vse poslanke" not in rezultat["besedilo"]


def test_pridobi_podatke_strani_ubezi_html_v_podatkih():
    besedilo = "Janez Novak Delovna telesa <script>alert(1)</script> Vse poslanke in poslanci"
    rezultat = dz.pridobi_podatke_strani(HTML, "Janez <b>Novak</b>", "https://www.dz-rs.si/", besedilo)
    assert "<script>" not in rezultat["html"]
    assert "<b>" not in rezultat["html"]
