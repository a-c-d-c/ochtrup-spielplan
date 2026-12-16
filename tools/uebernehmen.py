#!/usr/bin/env python3
"""Übernimmt die vom Lesezeichen abgelegten Dateien nach aktuell/.

    python3 tools/uebernehmen.py [--ohne-berichte] [Eingangsordner]      (sonst ~/Downloads)

--ohne-berichte (so ruft die Automatik auf): Spielberichte bleiben liegen. Sie enthalten
Spielernamen, auch von Jugendlichen, und sollen nie ohne Rückfrage online gehen.

Ruft nichts aus dem Netz ab. Fertige Eingangsdateien wandern nach .uebernommen/
(nicht im Repository). Was nach einer Telefonnummer aussieht, wird abgewiesen —
das Repository ist öffentlich. Abgewiesenes landet in .uebernommen/abgewiesen/."""
import json, re, sys
from pathlib import Path

WURZEL  = Path(__file__).resolve().parent.parent
ZIEL    = WURZEL / 'aktuell'
ABLAGE  = WURZEL / '.uebernommen'
ERLAUBT = re.compile(r'^(clubTeams|clubMeetings|clubRankinglistLK\|[01]|groupPage\|MS [\w /]+\|\d+|meetingReport\|\d+)$')
TELEFON = re.compile(r'\(?(?<![\d.:=/])(?:0|\+49)[1-9]\d{1,4}[) /-]*\d[\d /-]{4,}\d')

def lesen(pfad, sonst):
    return json.loads(pfad.read_text(encoding='utf-8')) if pfad.exists() else sonst

def schreiben(pfad, daten):
    pfad.write_text(json.dumps(daten, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')

def tag(s):
    return s['datum'][6:] + s['datum'][3:5] + s['datum'][:2]

def entfallene(spiele, neu, stand):
    """Spiele, die es auf liga.nu nicht mehr gibt (gestrichen oder Heimrecht getauscht).

    Nur wenn die Übergabe die Saison im Wesentlichen vollständig enthält — sonst ließe ein
    Filter (eine Mannschaft, nur Heimspiele, kurzer Zeitraum) gültige Spiele verschwinden.
    Zeichen dafür: mindestens 80 % der bekannten Spiele, und kein gespieltes fehlt."""
    weg = []
    for saison in {s['saison'] for s in neu}:
        da  = {(s['heimId'], s['gastId']): s for s in neu if s['saison'] == saison}
        alt = [s for s in spiele.values() if s['saison'] == saison and s['ergebnis'] != 'zurückgezogen']
        fehlt = [s for s in alt if (s['heimId'], s['gastId']) not in da]
        if len(da) < 0.8 * len(alt) or any(s['ergebnis'] != 'offen' for s in fehlt):
            continue
        von, bis = min(map(tag, da.values())), max(map(tag, da.values()))
        weg += [s for s in fehlt if von <= tag(s) <= bis and s['stand'] < stand]
    return weg

def main():
    ohne_berichte = '--ohne-berichte' in sys.argv
    ordner  = [a for a in sys.argv[1:] if not a.startswith('--')]
    eingang = Path(ordner[0]) if ordner else Path.home() / 'Downloads'
    ABLAGE.mkdir(exist_ok=True)
    neu = []
    for pfad in eingang.glob('spielplan-ochtrup_*.json'):
        if ohne_berichte and pfad.name.startswith('spielplan-ochtrup_meetingReport'):
            continue
        try:
            d = json.loads(pfad.read_text(encoding='utf-8'))
            if d.get('format') != 1 or not ERLAUBT.match(d['schluessel']):
                raise ValueError('unbekannter Inhalt')
            sichtbar = re.sub(r'<[^>]*>', ' ', d.get('html', '')) + json.dumps(
                [{k: v for k, v in s.items() if k != 'bericht'} for s in d.get('spiele', [])])
            if TELEFON.search(sichtbar):
                raise ValueError('enthält möglicherweise eine Telefonnummer')
            if d['schluessel'] == 'clubTeams' and 'groupPage' not in d['html']:
                raise ValueError('enthält keine Mannschaften')
            if d['schluessel'].startswith('clubRankinglistLK') and len(re.findall(r'>\s*LK\d', d['html'])) < 20:
                raise ValueError('enthält kaum LK-Einträge')
            neu.append((d['stand'], pfad, d))
        except (ValueError, KeyError, TypeError) as e:
            print(f'  ! abgewiesen: {pfad.name} – {e}')
            (ABLAGE / 'abgewiesen').mkdir(exist_ok=True)
            pfad.replace(ABLAGE / 'abgewiesen' / pfad.name)
    if not neu:
        print('Keine neuen Dateien vom Lesezeichen gefunden.')
        return 1

    ZIEL.mkdir(exist_ok=True)
    index  = lesen(ZIEL / 'index.json', {'stand': '', 'seiten': {}})
    spiele = {(s['saison'], s['heimId'], s['gastId']): s for s in lesen(ZIEL / 'spiele.json', [])}
    for stand, pfad, d in sorted(neu, key=lambda x: x[0]):      # älteste zuerst, neueste gewinnt
        key = d['schluessel']
        alt = index['seiten'].get(key, {})
        if key == 'clubMeetings':
            # Als „zurückgezogen" merken statt löschen: Die App blendet solche Spiele aus,
            # auch wenn sie auf einer älteren Gruppenseite noch stehen
            for s in entfallene(spiele, d['spiele'], stand):
                s.update(ergebnis='zurückgezogen', stand=stand)
                print(f'  – entfallen: {s["datum"]} {s["heim"]} – {s["gast"]}')
            # Ein Zeitraum ersetzt nur seine eigenen Spiele, der Rest bleibt stehen
            for s in d['spiele']:
                k = (s['saison'], s['heimId'], s['gastId'])
                if k not in spiele or spiele[k]['stand'] <= stand:
                    spiele[k] = {**s, 'stand': stand}
            print(f'  ✓ {len(d["spiele"])} Begegnungen')
        if alt.get('stand', '') <= stand:
            eintrag = {'stand': stand}
            if key != 'clubMeetings':
                eintrag['datei'] = re.sub(r'\W+', '-', key) + '.html'
                (ZIEL / eintrag['datei']).write_text(d['html'], encoding='utf-8')
                print(f'  ✓ {key}')
            index['seiten'][key] = eintrag
        index['stand'] = max(index['stand'], stand)
        pfad.replace(ABLAGE / pfad.name)
    schreiben(ZIEL / 'spiele.json', sorted(spiele.values(), key=lambda s: (s['datum'][6:], s['datum'][3:5], s['datum'][:2], s['zeit'], s['heim'])))
    schreiben(ZIEL / 'index.json', index)
    return 0

if __name__ == '__main__':
    sys.exit(main())
