#!/bin/zsh
# Automatik: Wird von macOS gestartet, sobald sich im Download-Ordner etwas ändert
# (~/Library/LaunchAgents/com.ansgar.spielplan-ochtrup.plist). Übernimmt die vom
# Lesezeichen abgelegten Seiten und veröffentlicht sie. Ruft nichts von liga.nu ab.
# Veröffentlicht nur aktuell/ — andere, noch nicht freigegebene Änderungen nie.
#   Ausschalten: launchctl bootout gui/$(id -u)/com.ansgar.spielplan-ochtrup
export PATH=/usr/bin:/bin GIT_SSH_COMMAND='ssh -o BatchMode=yes -o ConnectTimeout=20'
EINGANG="${1:-$HOME/Downloads}"
cd "$(dirname "$0")/.." || exit 1
melde() { echo "$(date '+%d.%m.%Y %H:%M:%S') $1"; osascript -e 'on run a' -e 'display notification (item 1 of a) with title "Spielplan Ochtrup"' -e 'end run' "$1" >/dev/null 2>&1; }

if ! ls "$EINGANG" >/dev/null 2>&1; then melde "Kein Zugriff auf den Download-Ordner."; exit 1; fi
setopt null_glob
[[ -n $(find "$EINGANG" -maxdepth 1 -name 'spielplan-ochtrup_meetingReport*.json' -mmin -1 2>/dev/null) ]] &&
  melde "Spielbericht liegt bereit. Er enthält Spielernamen und geht nur über „Spielplan aktualisieren.command“ online."
dateien=("$EINGANG"/spielplan-ochtrup_(club|group)*.json)
(( ${#dateien} )) || exit 0
sleep 4     # falls kurz nacheinander mehrere Seiten übergeben werden

ausgabe=$(python3 tools/uebernehmen.py --ohne-berichte "$EINGANG" 2>&1); code=$?
echo "$ausgabe"
[[ $ausgabe == *abgewiesen:* ]] && melde "Eine Datei wurde abgewiesen und nicht veröffentlicht. Bitte Claude fragen."
(( code )) && { [[ $ausgabe == *Traceback* ]] && melde "Übernahme fehlgeschlagen. Bitte Claude fragen."; exit 0; }

[[ $(git branch --show-current) == main ]] || { melde "Daten übernommen, aber nicht veröffentlicht (anderer Git-Zweig)."; exit 1; }
git add aktuell && git diff --cached --quiet -- aktuell || git commit -q -m "Spieldaten aktualisiert" -- aktuell
git fetch -q || { melde "Daten übernommen, aber GitHub ist nicht erreichbar."; exit 1; }
# Liegen fremde, unveröffentlichte Commits vor, gehen sie nicht ungefragt mit
if git log --format= --name-only origin/main..HEAD | grep -v '^aktuell/' | grep -q .; then
  melde "Daten übernommen, aber nicht veröffentlicht: Es gibt noch nicht freigegebene Änderungen."; exit 1
fi
[[ -z $(git log --oneline origin/main..HEAD) ]] && { melde "Keine Änderungen gegenüber dem veröffentlichten Stand."; exit 0; }
if git pull -q --rebase --autostash && git push -q; then melde "Spielplan aktualisiert. In ein bis zwei Minuten für alle sichtbar."
else melde "Daten übernommen, aber das Hochladen ist fehlgeschlagen."; exit 1; fi
