# Entscheidungen

> Warum die Dinge so sind, wie sie sind. Neue Entscheidung? Oben anfügen, mit Datum.

## 2026-12-16 — Geführter Spieltag statt Sammelabruf

Ansgar wünschte sich einen Klick für alle fehlenden Spielberichte. Ein Knopf, der sie selbst
lädt, wäre wieder der automatische Abruf, den liga.nu sperrt — deshalb nicht gebaut. Stattdessen
führt das Lesezeichen durch: Jeder Klick übergibt die offene Seite und blättert zur nächsten.
**Nicht zu einem Selbstläufer ausbauen.** Welche Berichte schon da sind, gibt `aktualisieren.html`
hinter `#fertig=` mit (wird nicht an liga.nu gesendet). Fürs Dock gibt es ein kleines
Startprogramm, das die Seite in Safari öffnet; keine Safari-Web-App, weil dort die
Lesezeichenleiste fehlt und mehrere Vereins-Apps auf derselben Domain schon durcheinanderkamen.

## 2026-12-16 — Spielberichte automatisch veröffentlichen

Ansgars Entscheidung, nach Hinweis auf die Folgen: Alle Spielberichte der eigenen
Mannschaften, auch die der Jugend, werden übergeben und wie die übrigen Daten ohne Rückfrage
veröffentlicht. Damit stehen Namen und Einzelergebnisse beider Vereine offen im Repository.
Gebraucht werden sie für die Bilanzen der Spielerstatistik und die lesbare Anzeige in der App.
Ersetzt die frühere Regel „Spielberichte nie automatisch". `aktualisieren.html` listet die fehlenden.

## 2026-12-16 — LK-Listen offen übernehmen

Ansgars Entscheidung, nach Abwägung gegen eine passwortgeschützte Fassung: Die zwei
LK-Vereinsübersichten (Name, Jahrgang, LK, auch Jugendliche) werden per Lesezeichen übergeben
und liegen lesbar unter `aktuell/`. Gebraucht werden sie für die Altersklassen, um neue
Mannschaften zu bilden. Mannschaftskader werden nicht übernommen.

## 2026-12-16 — Entfallene Spiele ausblenden

Fehlt ein offenes Spiel in einer (nahezu) vollständigen Übergabe der Saison, gilt es als
entfallen, etwa nach Heimrechttausch. Teil-Übergaben entfernen nie etwas. Fällt genau das
letzte Spiel der Saison ersatzlos weg, bleibt es stehen — der Zeitraum ist nicht bekannt.

## 2026-12-16 — Veraltete Tabellen öffnen liga.nu

Ist ein auf der übergebenen Gruppenseite noch offenes Spiel inzwischen vorbei (oder liegt
sein Ergebnis schon in `spiele.json`), öffnet „Tabelle" die Seite auf liga.nu statt der
alten Kopie. Tabellen müssen deshalb nicht jede Woche neu übergeben werden.
`aktualisieren.html` listet die veralteten Tabellen nach derselben Regel (`neueSpiele` dort,
`tabelleVeraltet` in `index.html`) — wer eine ändert, muss die andere mitziehen.

## 2026-12-16 — Automatik nach dem Lesezeichen

Ansgars Entscheidung: Nach dem Klick auf das Lesezeichen veröffentlicht der Mac ohne
Rückfrage. Ein LaunchAgent (`com.ansgar.spielplan-ochtrup`) beobachtet den Download-Ordner
und startet `tools/automatik.sh`. Protokoll: `~/Library/Logs/spielplan-ochtrup.log`.

**Grenzen, bewusst so:** Nur `aktuell/` geht online; liegen andere unveröffentlichte Commits
vor, wird nichts hochgeladen.
Die liga.nu-Seite öffnet weiterhin Ansgar selbst — kein zeitgesteuerter Browser, das wäre
wieder ein automatischer Abruf.

## 2026-12-16 — Daten per Lesezeichen statt über Proxys

Ansgars Entscheidung. liga.nu weist automatische Abrufe mit „403 Access Denied" ab: den
eigenen Worker ebenso wie die Sammler von Tennis Til (dort ab 15.12.2026 im Protokoll, am
14.12. lief es noch). Ob die Datenmenge von Tennis Til der Auslöser war, ist nicht belegt;
der nächtliche Lauf (`tennis-abgleich.timer`) ist seit 16.12.2026 pausiert.

**Wie:** Ansgar öffnet die liga.nu-Seite selbst, ein Lesezeichen (`tools/lesezeichen.js`,
Einrichtung über `aktualisieren.html`) legt ihren Inhalt als Datei in Downloads,
`Spielplan aktualisieren.command` übernimmt nach `aktuell/` und veröffentlicht nach
Rückfrage. Die App liest nur noch eigene Dateien.

**Bewusst so:** Keine Tarnung als Browser oder anderes Programm — die Sperre wird nicht
umgangen. Namen und Telefonnummern der Mannschaftsführer (stehen auf der
Mannschaftsseite) lässt das Lesezeichen weg, `uebernehmen.py` prüft nach; das Repository
ist öffentlich.

**Offen:** Kader und LK-Listen werden nicht übernommen, deshalb bleiben Spielerstatistik,
Altersklassen und Aktive Spieler für die laufende Saison leer.
`tools/einfrieren.py` ruft automatisch ab und wird am Saisonende vermutlich scheitern.

## 2026-09-19 — Abgeschlossene Saisons einfrieren (Sommer 2026)

Ansgars Entscheidung. Die Sommersaison 2026 ist gespielt (20 Mannschaften, 107
Begegnungen, keine offen). Alle liga.nu-Seiten, die die App für diese Saison je
anfragt, liegen jetzt als Kopie unter `archiv/sommer-2026/` — 20 Gruppenseiten, 328
Spielberichte (auch die fremder Begegnungen, damit die Gruppen-Detailansicht wie
gewohnt funktioniert), 20 Kaderseiten, beide LK-Listen, dazu ein Schnappschuss der
Vereinsseite. Rund 20 MB.

**Warum:** liga.nu vergibt Gruppen-Nummern je Saison neu und räumt alte Saisons
irgendwann aus der Vereinsseite. Ohne Kopie würde der Sommer 2026 von selbst
verschwinden oder falsche Daten zeigen. Außerdem hängt die Saison so nicht mehr an
den CORS-Proxys — dem häufigsten Ausfallgrund.

**Wie:** `tools/einfrieren.py "MS 2026" sommer-2026` lädt alles direkt von liga.nu
(ohne Proxy) und schreibt `index.json` (URL → Datei). In `index.html` steht der Ordner
in `ARCHIVE_DIRS`; `fetchURL()` liefert für die aktive Saison die lokale Kopie, sonst
geht es wie bisher über die Proxys. Die Parser blieben unverändert, weil rohes HTML
abgelegt wird — die App sieht dieselben Seiten wie vorher.

**Bewusst so:** Die LK-Listen sind auf liga.nu nicht saisonspezifisch. Eingefroren
zeigt die Sommer-Statistik die LKs vom 19.09.2026, also vom Saisonende — passender
als die Winter-LKs, die die Live-Variante später zeigen würde.

**Nächstes Mal:** Nach Ende der Wintersaison 2026/27 dasselbe Skript mit
`"MS Winter 26/27" winter-2026-27` laufen lassen und den Ordner in `ARCHIVE_DIRS`
eintragen (älteste zuerst).

## 2026-09-08 — Service Worker: `no-cache` ja, Caches löschen nein

Löst den offenen Punkt vom 17.08.2026 (weiter unten). Ansgars Entscheidung.

GitHub Pages liefert die Seite mit `cache-control: max-age=600` aus — der Browser darf
sie also **zehn Minuten** aus eigenem Speicher zeigen, ohne nachzufragen. Genau das ist
der Grund, warum eine Änderung auf dem Handy verzögert ankam. `sw.js` (jetzt `// v3`)
setzt deshalb für **eigene** Dateien `cache: 'no-cache'`; Anfragen an fremde Server
(liga.nu über die CORS-Proxys) bleiben unangetastet.

**Das Cache-Löschen aus der alten v2-Fassung wurde bewusst nicht übernommen** — es
bringt nichts (siehe unten) und wäre nur ein zusätzliches Risiko.

**Nebenbefund: Der Offline-Rückfall ist wirkungslos.** Weder die alte noch die neue
Fassung legt jemals etwas in den Cache — kein `caches.put`, kein `caches.add`. Das
`caches.match()` im Fehlerfall greift also ins Leere, und ohne Netz zeigt die App
nichts. Das ist verkraftbar, weil sie ihre Daten ohnehin live von liga.nu holt, aber
es erklärt, warum bei einem Proxy-Ausfall einfach eine leere Seite dasteht.

Die Konstruktion des umgeleiteten Requests steht in einem `try`/`catch`: Scheitert sie
in irgendeinem Browser, geht die ursprüngliche Anfrage durch, statt dass die Seite tot
ist.

## 2026-09-08 — Saison-Umschalter statt einer festen Saison

liga.nu listet auf der Vereinsseite in der Übergangszeit **beide Runden zusammen**
(Sommer 2026 und Winter 2026/27). Die App zeigte dadurch die Mannschaften beider
Saisons vermischt. Seitdem trennt sie nach der `championship` aus der liga.nu-URL,
und im Kopf stehen zwei Buttons zum Umschalten.

**Die Gruppen-Nummern zählen je Saison neu.** `group=18` ist im Sommer *Damen 30 4er 1*
und im Winter *Damen 40 4er 1* — deshalb hatte die alte Entdopplung eine Winter-Mannschaft
verschluckt. Die Mannschafts-Schlüssel (`g18`) sind nur **innerhalb** einer Saison
eindeutig; daran hängen Einstellungen, Favoriten und der Spielplan-Cache, die deshalb
jetzt je Saison getrennt gespeichert werden.

**Ein Saisonwechsel lädt die Seite neu.** Sauberer als alle Ansichten, Statistiken und
Caches einzeln umzuhängen — und dadurch kann sich nichts vermischen.

**Beim allerersten Start wählt die App die laufende Saison** anhand des nächsten
anstehenden Spiels (`clubMeetings`, ein Abruf). Danach gilt die gespeicherte Wahl.
Ohne das sähe ein Vereinsmitglied im September die leere, durchgespielte Sommerrunde.

**Die Spielberechtigungen im Jugendbereich bleiben saisonübergreifend** — sie gelten
weiter, unabhängig von der gewählten Runde (Ansgars Vorgabe).

## 2026-08-17 — ERLEDIGT (08.09.2026): zwei Service-Worker-Fassungen

Beim Umzug gefunden. Der lokale Ordner und die ausgelieferte Fassung unterscheiden
sich in `sw.js` um 18 Zeilen — **in allen anderen Dateien um null.**

| | Stand | Verhalten |
|---|---|---|
| **Live** (dieses Repo) | 13.06.2026 | einfach: reicht Anfragen durch, Cache nur als Rückfall |
| **Lokal** (alter Ordner) | 29.05.2026 | `// v2`: löscht beim Aktivieren **alle** Caches und erzwingt `no-cache` für eigene Dateien |

Die **lokale** Fassung ist die ausgefeiltere und löst ein bekanntes Problem: Ohne
`no-cache` auf eigenen Dateien wirkt eine Änderung beim Nutzer unter Umständen nicht,
weil der Browser die alte Fassung behält. Sie ist aber **älter** — live läuft die
einfachere.

**Ungeklärt: ob das Absicht war.** Deshalb wurde beim Umzug nichts überschrieben —
die ausgelieferte Fassung bleibt, die andere steht unten vollständig.

### Die lokale Fassung im Wortlaut

```javascript
// v2
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  const req = e.request.url.startsWith(self.location.origin)
    ? new Request(e.request, { cache: 'no-cache' })
    : e.request;
  e.respondWith(fetch(req).catch(() => caches.match(e.request)));
});
```
