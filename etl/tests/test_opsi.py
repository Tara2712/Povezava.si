import pytest
import opsi_politiki as op
import uvoz_opsi_podjetja as up

XML = """<?xml version="1.0" encoding="UTF-8"?>
<SEZNAM>
  <OSEBA>
    <OSEBA_SIFRA>P029</OSEBA_SIFRA>
    <IME>Ana</IME>
    <PRIIMEK> Novak </PRIIMEK>
    <OSEBNA_IZKAZNICA>Rojena v Mariboru<AN>Born in Maribor</AN></OSEBNA_IZKAZNICA>
    <FUNKCIJA>Članica odbora</FUNKCIJA>
    <FUNKCIJA>Podpredsednica</FUNKCIJA>
    <PRAZNO>  </PRAZNO>
  </OSEBA>
</SEZNAM>""".encode()


def test_parse_osebe_prebere_jezike_in_ponovljena_polja():
    osebe = list(op.parse_osebe(XML))

    assert len(osebe) == 1
    oseba = osebe[0]
    assert oseba["PRIIMEK"] == "Novak"
    assert oseba["OSEBNA_IZKAZNICA"] == {"sl": "Rojena v Mariboru", "an": "Born in Maribor"}
    assert oseba["FUNKCIJA"] == ["Članica odbora", "Podpredsednica"]
    assert oseba["PRAZNO"] is None
    assert op.scalar(oseba["OSEBNA_IZKAZNICA"]) == "Rojena v Mariboru"


@pytest.mark.parametrize(
    ("vhod", "izhod"),
    [(b"abc", b"abc"), (memoryview(b"abc"), b"abc"), ("\\x616263", b"abc")],
)
def test_to_bytes(vhod, izhod):
    assert op.to_bytes(vhod) == izhod


def test_to_bytes_zavrne_neznan_tip():
    with pytest.raises(TypeError):
        op.to_bytes(123)
