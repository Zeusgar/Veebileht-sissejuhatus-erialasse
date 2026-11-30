/*
 * Kutsekaartide loomine ja kuvamine.
 * Autorid: Uku Heinamaa, Richard Anmann, Tambet Mesikäpp
 * Kood on kirjutatud Claude Code (AI assistent) abiga.
 *
 * Faili kasutavad kaks lehte:
 *   index.html               – vormi andmetest kaardi loomine ja salvestamine
 *   olemasolevadKaardid.html – kõigi salvestatud kaartide näitamine
 * Kaardid salvestatakse serverisse Pythoni skriptiga cgi-bin/kaardid.py.
 */

// Serveri skripti aadress
const KAARTIDE_URL = "cgi-bin/kaardid.py";

// Kõik kaardi stiilid. Võti = taustapildi nimi kaustas Kaardid/taustad/
const STIILID = {
    design:    { nimi: "Vana pärgament", suund: "rohtne" },
    lilleline: { nimi: "Lillekaart",     suund: "rohtne" },
    joulud:    { nimi: "Jõulukaart",     suund: "poore" },
    kaared:    { nimi: "Kaaremuster",    suund: "poore" },
    ohupallid: { nimi: "Sünnipäev",      suund: "poore" },
    raam:      { nimi: "Tume raam",      suund: "poore" },
    raam2:     { nimi: "Lihtne raam",    suund: "poore" }
};

/* ---------- Abifunktsioonid ---------- */

// Valib juhusliku stiili. Kui "valja" on antud, siis seda stiili ei valita.
function juhuslikStiil(valja) {
    const valikud = Object.keys(STIILID).filter(s => s !== valja);
    return valikud[Math.floor(Math.random() * valikud.length)];
}

// "2026-12-05T18:00" -> "laupäev, 5. detsember 2026 kell 18:00"
function vormistaAeg(aeg) {
    const kp = new Date(aeg);
    if (isNaN(kp)) return aeg;
    const paev = kp.toLocaleDateString("et-EE", {
        weekday: "long", day: "numeric", month: "long", year: "numeric"
    });
    const kell = kp.toLocaleTimeString("et-EE", { hour: "2-digit", minute: "2-digit" });
    return `${paev} kell ${kell}`;
}

// "2026-12-01" -> "1. detsember 2026"
function vormistaKuupaev(kuupaev) {
    const kp = new Date(kuupaev + "T00:00");
    if (isNaN(kp)) return kuupaev;
    return kp.toLocaleDateString("et-EE", { day: "numeric", month: "long", year: "numeric" });
}

// Loob uue elemendi ja paneb sinna teksti. textContent kaitseb selle eest,
// et kasutaja sisestatud HTML-kood lehel käivituks.
function loo(silt, klass, tekst) {
    const el = document.createElement(silt);
    if (klass) el.className = klass;
    if (tekst) el.textContent = tekst;
    return el;
}

/* ---------- Kaardi joonistamine (kasutavad mõlemad lehed) ---------- */

// Teeb kaardi andmetest valmis HTML-elemendi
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

    // Vastamise rida pannakse kokku ainult täidetud väljadest
    if (andmed.vastamiseTahtaeg || andmed.vastamiseKoht) {
        let tekst = "Palun vasta";
        if (andmed.vastamiseTahtaeg) tekst += " hiljemalt " + vormistaKuupaev(andmed.vastamiseTahtaeg);
        if (andmed.vastamiseKoht) tekst += ": " + andmed.vastamiseKoht;
        sisu.append(loo("p", "vastamine", tekst));
    }

    // Külaliste nimekiri – üks nimi rea kohta, tühjad read jäetakse välja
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

// Kui tekst kaardile ära ei mahu, teeme seda samm-sammult väiksemaks.
// Töötab ainult siis, kui kaart on juba lehel nähtav (muidu pole mõõtmeid).
function sobitaTekst(kaart) {
    const sisu = kaart.querySelector(".kaart-sisu");
    let skaala = 1;
    sisu.style.setProperty("--skaala", skaala);
    while (sisu.scrollHeight > sisu.clientHeight + 1 && skaala > 0.5) {
        skaala -= 0.05;
        sisu.style.setProperty("--skaala", skaala);
    }
}

/* ---------- Serveriga suhtlemine ---------- */

// Saadab kaardi serverisse salvestamiseks. Tagastab salvestatud kaardi (koos id-ga).
async function salvestaKaart(andmed) {
    const vastus = await fetch(KAARTIDE_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(andmed)
    });
    const tulemus = await vastus.json();
    if (!vastus.ok || tulemus.viga) {
        throw new Error(tulemus.viga || "Salvestamine ebaõnnestus");
    }
    return tulemus;
}

// Küsib serverist kõik salvestatud kaardid
async function laeKaardid() {
    const vastus = await fetch(KAARTIDE_URL);
    if (!vastus.ok) throw new Error("Kaartide laadimine ebaõnnestus");
    return vastus.json();
}

/* ---------- index.html: kaardi loomine vormist ---------- */

function kaivitaVorm() {
    const vorm = document.getElementById("kutseVorm");
    const tulemus = document.getElementById("tulemus");
    const kaardiKoht = document.getElementById("kaart");
    const markus = tulemus.querySelector(".markus");

    // Viimati loodud kaart (vajalik „Proovi teist stiili“ nupu jaoks)
    let praeguneKaart = null;

    // Kuvab kaardi lehel ja salvestab selle serverisse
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
        // Brauser kontrollib "required" välju ise; kui need on täitmata,
        // siis "submit" sündmust üldse ei tule.
        syndmus.preventDefault();

        // Loeme kõik vormi väljad id järgi kokku üheks objektiks
        const andmed = {};
        vorm.querySelectorAll("input, textarea").forEach(v => { andmed[v.id] = v.value.trim(); });

        const valitud = document.getElementById("stiil").value;
        andmed.stiil = valitud === "juhuslik" ? juhuslikStiil() : valitud;

        // Iga „Loo kaart“ vajutus teeb uue kaardi
        praeguneKaart = null;
        naitaJaSalvesta(andmed);
    });

    // Sama kaart, aga teise juhusliku stiiliga. Salvestatud kaart kirjutatakse üle.
    document.getElementById("uusStiil").addEventListener("click", () => {
        if (!praeguneKaart) return;
        naitaJaSalvesta({ ...praeguneKaart, stiil: juhuslikStiil(praeguneKaart.stiil) });
    });

    document.getElementById("prindi").addEventListener("click", () => window.print());

    vorm.addEventListener("reset", () => {
        tulemus.hidden = true;
        praeguneKaart = null;
    });
}

/* ---------- olemasolevadKaardid.html: kõigi kaartide näitamine ---------- */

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

/* ---------- Käivitamine: vaatame, millisel lehel oleme ---------- */

if (document.getElementById("kutseVorm")) kaivitaVorm();
if (document.getElementById("kaardiGalerii")) kaivitaGalerii();
