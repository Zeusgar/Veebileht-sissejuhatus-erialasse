#!/usr/bin/env python3
# Kaartide salvestamine ja lugemine serveri poolel (CGI skript).
#   GET  -> tagastab kõik salvestatud kaardid JSON-ina (uuemad eespool)
#   POST -> saab JSON-i ühe kaardi andmetega, kontrollib need üle ja salvestab.
#           Kui kaasas on olemasoleva kaardi "id", siis kirjutatakse see kaart üle
#           (nt kui kasutaja vajutab „Proovi teist stiili“).
# Andmed hoitakse failis public_html/andmed/kaardid.json.

import json
import os
import sys
import uuid
from datetime import datetime
from pathlib import Path

ANDMEFAIL = Path(__file__).resolve().parent.parent / "andmed" / "kaardid.json"

# Lubatud stiilid = kaartide failinimed kaustas Kaardid/
STIILID = {"design", "lilleline", "joulud", "kaared", "ohupallid", "raam", "raam2"}

# Kohustuslikud väljad (samad, mis index.html vormis on tärniga)
KOHUSTUSLIKUD = ["yritus", "asukoht", "aeg", "kutsutu", "korraldaja"]

# Kõik väljad, mida kaardil hoiame, ja nende maksimaalne pikkus
VALJAD = {
    "yritus": 100,
    "asukoht": 150,
    "aeg": 20,
    "kutsutu": 100,
    "korraldaja": 100,
    "korraldajaKontakt": 100,
    "kylalised": 1000,
    "lisainfo": 500,
    "kaasa": 300,
    "vastamiseTahtaeg": 10,
    "vastamiseKoht": 100,
}


def vasta(staatus, andmed):
    """Prindib CGI vastuse JSON-ina."""
    print(f"Status: {staatus}")
    print("Content-Type: application/json; charset=utf-8")
    print()
    sys.stdout.flush()
    sys.stdout.buffer.write(json.dumps(andmed, ensure_ascii=False).encode("utf-8"))


def loe_kaardid():
    if not ANDMEFAIL.exists():
        return []
    with open(ANDMEFAIL, encoding="utf-8") as f:
        return json.load(f)


def salvesta_kaardid(kaardid):
    ANDMEFAIL.parent.mkdir(parents=True, exist_ok=True)
    # Kirjutame esmalt ajutisse faili ja siis asendame, et pooleli jäänud
    # kirjutamine ei rikuks olemasolevat faili.
    ajutine = ANDMEFAIL.with_suffix(".tmp")
    with open(ajutine, "w", encoding="utf-8") as f:
        json.dump(kaardid, f, ensure_ascii=False, indent=2)
    os.replace(ajutine, ANDMEFAIL)


def kontrolli(sisend):
    """Tagastab (kaart, None) kui andmed on korras, muidu (None, veateade)."""
    if not isinstance(sisend, dict):
        return None, "Vigased andmed"

    kaart = {}
    for vali, maks_pikkus in VALJAD.items():
        vaartus = sisend.get(vali, "")
        if not isinstance(vaartus, str):
            return None, f"Väli {vali} peab olema tekst"
        vaartus = vaartus.strip()
        if len(vaartus) > maks_pikkus:
            return None, f"Väli {vali} on liiga pikk"
        kaart[vali] = vaartus

    puudu = [v for v in KOHUSTUSLIKUD if not kaart[v]]
    if puudu:
        return None, "Täitmata kohustuslikud väljad: " + ", ".join(puudu)

    if sisend.get("stiil") not in STIILID:
        return None, "Tundmatu kaardi stiil"
    kaart["stiil"] = sisend["stiil"]

    return kaart, None


def main():
    meetod = os.environ.get("REQUEST_METHOD", "GET")

    if meetod == "GET":
        kaardid = loe_kaardid()
        kaardid.sort(key=lambda k: k.get("loodud", ""), reverse=True)
        vasta("200 OK", kaardid)
        return

    if meetod != "POST":
        vasta("405 Method Not Allowed", {"viga": "Lubatud on GET ja POST"})
        return

    try:
        pikkus = int(os.environ.get("CONTENT_LENGTH") or 0)
        sisend = json.loads(sys.stdin.buffer.read(pikkus).decode("utf-8"))
    except (ValueError, UnicodeDecodeError):
        vasta("400 Bad Request", {"viga": "Vigane JSON"})
        return

    kaart, viga = kontrolli(sisend)
    if viga:
        vasta("400 Bad Request", {"viga": viga})
        return

    kaardid = loe_kaardid()

    # Olemasoleva kaardi uuendamine
    vana_id = sisend.get("id")
    for i, olemasolev in enumerate(kaardid):
        if vana_id and olemasolev.get("id") == vana_id:
            kaart["id"] = vana_id
            kaart["loodud"] = olemasolev.get("loodud", "")
            kaardid[i] = kaart
            break
    else:
        # Uus kaart
        kaart["id"] = uuid.uuid4().hex
        kaart["loodud"] = datetime.now().isoformat(timespec="seconds")
        kaardid.append(kaart)

    salvesta_kaardid(kaardid)
    vasta("200 OK", kaart)


main()
