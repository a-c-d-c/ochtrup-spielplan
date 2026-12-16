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
ERLAUBT = re.compile(r'^(clubTeams|clubMeetings|groupPage\|MS [\w /]+\|\d+|meetingReport\|\d+)$')
TELEFON = re.compile(r'\(?(?<![\d.:=/])(?:0|\+49)[1-9]\d{1,4}[) /-]*\d[\d /-]{4,}\d')

def lesen(pfad, sonst):
    return json.loads(pfad.read_text(encoding='utf-8')) if pfad.exists() else sonst

def schreiben(pfad, daten):
    pfad.write_text(json.dumps(daten, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')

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
