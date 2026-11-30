<?php
header('Content-Type: application/json; charset=utf-8');

function vasta($kood, $andmed) {
    http_response_code($kood);
    echo json_encode($andmed, JSON_UNESCAPED_UNICODE);
    exit;
}

$fail = __DIR__ . '/../andmed/kaardid.json';
$kaardid = file_exists($fail) ? json_decode(file_get_contents($fail), true) : [];
if (!is_array($kaardid)) $kaardid = [];

// GET: anna kaardid tagasi, uuemad ees
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    usort($kaardid, fn($a, $b) => strcmp($b['loodud'] ?? '', $a['loodud'] ?? ''));
    vasta(200, $kaardid);
}

// POST: salvesta kaart
$kaart = json_decode(file_get_contents('php://input'), true);
if (!is_array($kaart)) vasta(400, ['viga' => 'Vigane JSON']);

foreach (['yritus', 'asukoht', 'aeg', 'kutsutu', 'korraldaja'] as $v) {
    if (trim($kaart[$v] ?? '') === '') vasta(400, ['viga' => "Täida väli: $v"]);
}

// vana kaardi muutmine või uue lisamine
$leitud = false;
foreach ($kaardid as $i => $k) {
    if (!empty($kaart['id']) && ($k['id'] ?? '') === $kaart['id']) {
        $kaart['loodud'] = $k['loodud'] ?? '';
        $kaardid[$i] = $kaart;
        $leitud = true;
        break;
    }
}
if (!$leitud) {
    $kaart['id'] = bin2hex(random_bytes(8));
    $kaart['loodud'] = date('c');
    $kaardid[] = $kaart;
}

if (file_put_contents($fail, json_encode($kaardid, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), LOCK_EX) === false) {
    vasta(500, ['viga' => 'Salvestamine ebaõnnestus']);
}
vasta(200, $kaart);
