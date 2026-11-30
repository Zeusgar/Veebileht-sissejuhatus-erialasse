// Kaartide tegemise js fail
// Autorid: Uku Heinamaa, Richard Anmann, Tambet Mesikäpp
// script.js kood on kirjutatud Claude Code (AI assistent) abiga.

// failid mis kaardid salvestavad
// kõigepealt proovib pythonit, kui see ei tööta siis php-d
const SERVERI_FAILID = ["cgi-bin/kaardid.py", "cgi-bin/kaardid.cgi", "cgi-bin/kaardid.php"];
let toimivFail = null;

// kõik kaardid mis meil on
const STIILID = {
    design:    { nimi: "Vana pärgament", suund: "rohtne" },
    lilleline: { nimi: "Lillekaart",     suund: "rohtne" },
    joulud:    { nimi: "Jõulukaart",     suund: "poore" },
    kaared:    { nimi: "Kaaremuster",    suund: "poore" },
    ohupallid: { nimi: "Sünnipäev",      suund: "poore" },
    raam:      { nimi: "Tume raam",      suund: "poore" },
    raam2:     { nimi: "Lihtne raam",    suund: "poore" }
};

// valib suvalise kaardi
function juhuslikStiil(valja) {
    const valikud = Object.keys(STIILID).filter(s => s !== valja);
    return valikud[Math.floor(Math.random() * valikud.length)];
}

// teeb aja ilusamaks
function vormistaAeg(aeg) {
    const kp = new Date(aeg);
    if (isNaN(kp)) return aeg;
    const paev = kp.toLocaleDateString("et-EE", {
        weekday: "long", day: "numeric", month: "long", year: "numeric"
    });
    const kell = kp.toLocaleTimeString("et-EE", { hour: "2-digit", minute: "2-digit" });
    return `${paev} kell ${kell}`;
}

// teeb kuupäeva ilusamaks
function vormistaKuupaev(kuupaev) {
    const kp = new Date(kuupaev + "T00:00");
    if (isNaN(kp)) return kuupaev;
    return kp.toLocaleDateString("et-EE", { day: "numeric", month: "long", year: "numeric" });
}

// teeb uue html elemendi
function loo(silt, klass, tekst) {
    const el = document.createElement(silt);
    if (klass) el.className = klass;
    if (tekst) el.textContent = tekst;
    return el;
}

// teeb kaardi
function looKaart(andmed) {
    const stiil = STIILID[andmed.stiil] ? andmed.stiil : "raam2";

    const kaart = loo("div", `kaart stiil-${stiil} ${STIILID[stiil].suund}`);
    kaart.style.backgroundImage = `url("Kaardid/taustad/${stiil}.jpg")`;

    const sisu = loo("div", "kaart-sisu");
    sisu.append(
        loo("p", "sissejuhatus", `Kallis ${andmed.kutsutu}!`),
        loo("p", "kutsume", "Sind on kutsutud"),
        loo("h3", "kaart-pealkiri", andmed.yritus),
        loo("p", "kaart-info", vormistaAeg(andmed.aeg)),
        loo("p", "kaart-info", andmed.asukoht)
    );

    if (andmed.lisainfo) sisu.append(loo("p", "lisa", andmed.lisainfo));
    if (andmed.kaasa) sisu.append(loo("p", "lisa", "Võta kaasa: " + andmed.kaasa));

    // vastamise info
    if (andmed.vastamiseTahtaeg || andmed.vastamiseKoht) {
        let tekst = "Palun vasta";
        if (andmed.vastamiseTahtaeg) tekst += " hiljemalt " + vormistaKuupaev(andmed.vastamiseTahtaeg);
        if (andmed.vastamiseKoht) tekst += ": " + andmed.vastamiseKoht;
        sisu.append(loo("p", "vastamine", tekst));
    }

    // külalised
    const kylalised = (andmed.kylalised || "").split("\n").map(n => n.trim()).filter(Boolean);
    if (kylalised.length) {
        sisu.append(loo("p", "kylalised", "Kutsutud: " + kylalised.join(", ")));
    }

    let allkiri = andmed.korraldaja;
    if (andmed.korraldajaKontakt) allkiri += " · " + andmed.korraldajaKontakt;
    sisu.append(loo("p", "allkiri", allkiri));

    kaart.append(sisu);
    return kaart;
}

// teeb teksti väiksemaks kui see ei mahu
// teksti suurus sõltub kaardi laiusest
function sobitaTekst(kaart) {
    const sisu = kaart.querySelector(".kaart-sisu");
    const protsent = kaart.classList.contains("rohtne") ? 0.024 : 0.036;
    const suurus = kaart.clientWidth * protsent;
    let skaala = 1;
    sisu.style.fontSize = suurus * skaala + "px";
    while (sisu.scrollHeight > sisu.clientHeight + 1 && skaala > 0.5) {
        skaala -= 0.05;
        sisu.style.fontSize = suurus * skaala + "px";
    }
}

// kui akna suurus muutub või prinditakse, arvutab teksti suuruse uuesti
function sobitaKoik() {
    document.querySelectorAll(".kaart").forEach(sobitaTekst);
}
window.addEventListener("resize", sobitaKoik);
window.addEventListener("beforeprint", sobitaKoik);
window.addEventListener("afterprint", sobitaKoik);

// saadab päringu serverisse
// kui fail ei vasta json-iga siis proovib järgmist faili
async function kysiServerilt(valikud) {
    const failid = toimivFail ? [toimivFail] : SERVERI_FAILID;
    for (const fail of failid) {
        let vastus, tulemus;
        try {
            vastus = await fetch(fail, valikud);
            tulemus = await vastus.json();
        } catch (viga) {
            continue;
        }
        toimivFail = fail;
        if (!vastus.ok || tulemus.viga) {
            throw new Error(tulemus.viga || "Serveri viga");
        }
        return tulemus;
    }
    throw new Error("Server ei vasta");
}

// salvestab kaardi
async function salvestaKaart(andmed) {
    return kysiServerilt({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(andmed)
    });
}

// võtab kõik kaardid
async function laeKaardid() {
    return kysiServerilt({ method: "GET" });
}

// pealehe vorm

function kaivitaVorm() {
    const vorm = document.getElementById("kutseVorm");
    const tulemus = document.getElementById("tulemus");
    const kaardiKoht = document.getElementById("kaart");
    const markus = tulemus.querySelector(".markus");

    // viimane kaart
    let praeguneKaart = null;

    // näitab kaarti ja salvestab
    async function naitaJaSalvesta(andmed) {
        const kaart = looKaart(andmed);
        tulemus.hidden = false;
        kaardiKoht.replaceChildren(kaart);
        sobitaTekst(kaart);
        tulemus.scrollIntoView({ behavior: "smooth" });

        markus.textContent = "Salvestan…";
        try {
            praeguneKaart = await salvestaKaart(andmed);
            markus.textContent = "Kaart on salvestatud. Kõiki kaarte näed lehel „Olemasolevad kaardid“.";
        } catch (viga) {
            markus.textContent = "Kaarti ei õnnestunud salvestada: " + viga.message;
        }
    }

    vorm.addEventListener("submit", (syndmus) => {
        // et leht uuesti ei laeks
        syndmus.preventDefault();

        // võtab vormist andmed
        const andmed = {};
        vorm.querySelectorAll("input, textarea").forEach(v => { andmed[v.id] = v.value.trim(); });

        const valitud = document.getElementById("stiil").value;
        andmed.stiil = valitud === "juhuslik" ? juhuslikStiil() : valitud;

        praeguneKaart = null;
        naitaJaSalvesta(andmed);
    });

    // proovi teist stiili nupp
    document.getElementById("uusStiil").addEventListener("click", () => {
        if (!praeguneKaart) return;
        naitaJaSalvesta({ ...praeguneKaart, stiil: juhuslikStiil(praeguneKaart.stiil) });
    });

    // prindi nupp
    document.getElementById("prindi").addEventListener("click", () => window.print());

    vorm.addEventListener("reset", () => {
        tulemus.hidden = true;
        praeguneKaart = null;
    });
}

// olemasolevad kaardid leht

async function kaivitaGalerii() {
    const galerii = document.getElementById("kaardiGalerii");
    const teade = document.getElementById("galeriiTeade");

    try {
        const kaardid = await laeKaardid();
        if (kaardid.length === 0) {
            teade.textContent = "Ühtegi kaarti pole veel loodud. Loo esimene lehel „Loo kutse“.";
            return;
        }
        teade.textContent = `Kokku ${kaardid.length} kaarti, uuemad eespool.`;
        kaardid.forEach(k => {
            const kaart = looKaart(k);
            galerii.append(kaart);
            sobitaTekst(kaart);
        });
    } catch (viga) {
        teade.textContent = "Kaarte ei õnnestunud laadida: " + viga.message;
    }
}

// paneb tööle

if (document.getElementById("kutseVorm")) kaivitaVorm();
if (document.getElementById("kaardiGalerii")) kaivitaGalerii();
