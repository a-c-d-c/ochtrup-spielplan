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
warten() { dateien=("$EINGANG"/spielplan-ochtrup_*.json); (( ${#dateien} )); }

verarbeiten() {
  ausgabe=$(python3 tools/uebernehmen.py "$EINGANG" 2>&1); code=$?
  echo "$ausgabe"
  [[ $ausgabe == *abgewiesen:* ]] && melde "Eine Datei wurde abgewiesen und nicht veröffentlicht. Bitte Claude fragen."
  [[ $ausgabe == *Traceback* ]] && { melde "Übernahme fehlgeschlagen. Bitte Claude fragen."; return 1; }
  (( code )) && return 0

  [[ $(git branch --show-current) == main ]] || { melde "Daten übernommen, aber nicht veröffentlicht (anderer Git-Zweig)."; return 1; }
  git add aktuell && git diff --cached --quiet -- aktuell || git commit -q -m "Spieldaten aktualisiert" -- aktuell
  git fetch -q || { melde "Daten übernommen, aber GitHub ist nicht erreichbar."; return 1; }
  # Liegen fremde, unveröffentlichte Commits vor, gehen sie nicht ungefragt mit
  if git log --format= --name-only origin/main..HEAD | grep -v '^aktuell/' | grep -q .; then
    melde "Daten übernommen, aber nicht veröffentlicht: Es gibt noch nicht freigegebene Änderungen."; return 1
  fi
  [[ -z $(git log --oneline origin/main..HEAD) ]] && { melde "Keine Änderungen gegenüber dem veröffentlichten Stand."; return 0; }
  if git pull -q --rebase --autostash && git push -q; then melde "Spielplan aktualisiert. In ein bis zwei Minuten für alle sichtbar."
  else melde "Daten übernommen, aber das Hochladen ist fehlgeschlagen."; return 1; fi
  return 0
}

# Werden mehrere Seiten nacheinander übergeben, erst sammeln (20 s Ruhe, höchstens 5 min).
# Danach erneut nachsehen: Was während des Hochladens ankommt, löst keinen neuen Start aus.
while warten; do
  sleep 4
  for i in {1..60}; do
    [[ -n $(find "$EINGANG" -maxdepth 1 -name 'spielplan-ochtrup_*.json' -mtime -20s 2>/dev/null) ]] || break
    sleep 5
  done
  verarbeiten || exit 1
done
