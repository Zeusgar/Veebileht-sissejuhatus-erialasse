# Veebileht-sissejuhatus-erialasse
Uku Heinamaa, Richard Anmann, Tambet Mesikäpp

Leht: https://kodu.ut.ee/~richardanmann/

## Idee
Tahame luua veebilehe, kus kasutaja sisestatud andmete põhjal loob veebileht kasutajale automaatse kutse mingile üritusele(näiteks sünnipäevapidu).

## Mida veebileht teeb
Kasutaja täidab vormi (mis üritus, kus, millal, keda kutsutakse jne) ja valib kaardi stiili. Veebileht teeb nendest andmetest kutsekaardi, mida saab printida. Kõik loodud kaardid salvestatakse serverisse ja neid saab hiljem uuesti vaadata.

Lehed:
- **Loo kutse** (`index.html`) – vorm, millega kutsekaart luuakse
- **Olemasolevad kaardid** (`olemasolevadKaardid.html`) – kõik varem loodud kaardid
- **Kaartide näitus** (`kaartideNaitus.html`) – kõik kaardikujundused, mida saab kasutada

## Tööjaotus
- **Tambet Mesikäpp** – avalehe vorm ja selle kujundus, projekti struktuur ja `dev_server.py`, kaardi loomise JavaScript (`script.js`), Pythoni backend (`kaardid.py`), CSS-i jagamine eraldi failidesse ja lehtede ühtne kujundus
- **Uku Heinamaa** – projekti idee, kaardikujundused (Vana pärgament, Lillekaart, Sünnipäev), „Olemasolevad kaardid“ lehe kood
- **Richard Anmann** – tööplaan, kaardikujundused (Jõulukaart, Kaaremuster, Tume raam, Lihtne raam), „Kaartide näitus“ leht ja galerii, PHP backend (`kaardid.php`), lehe üleslaadimine kodu.ut.ee-sse

## Käivitamine oma arvutis
Avalik leht töötab aadressil https://kodu.ut.ee/~richardanmann/. Oma arvutis saab lehte käivitada nii (projekti kaustas):
```
python dev_server.py
```
Seejärel ava brauseris http://localhost:8000/

## Backend
Kaartide salvestamise põhiloogika on kirjutatud Pythonis (`public_html/cgi-bin/kaardid.py`) ja töötab lokaalselt käsuga `python dev_server.py`. Kuna kodu.ut.ee ei käivita Pythoni skripte, kasutab avalik leht sama loogikaga PHP-faili (`kaardid.php`). JavaScript proovib alati kõigepealt Pythonit ja kui see ei tööta, siis PHP-d. Kaardid salvestatakse faili `public_html/andmed/kaardid.json`.

## Käitumisnormid
Vaatasime oma rühmatöö kokkulepped üle (ülesanded valmis õigeks ajaks, aktiivne osalemine, teiste kuulamine ja aitamine). Need on meile jätkuvalt olulised. Lisame juurde, et igaüks kirjutab oma commit'ile selge sõnumi.
