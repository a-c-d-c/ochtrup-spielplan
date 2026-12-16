#!/bin/zsh
# Übernimmt die vom Lesezeichen abgelegten Seiten und veröffentlicht sie nach Rückfrage.
cd "$(dirname "$0")" || exit 1
echo "Spielplan Ochtrup – Daten übernehmen"; echo
python3 tools/uebernehmen.py
git add aktuell 2>/dev/null
if git diff --cached --quiet -- aktuell; then
  echo; echo "Nichts zu veröffentlichen."
else
  echo; printf "Jetzt für alle veröffentlichen? (j/n) "; read antwort
  if [[ $antwort == [jJ]* ]]; then
    git commit -q -m "Spieldaten aktualisiert" -- aktuell && git pull -q --rebase --autostash && git push -q \
      && echo "Fertig – in ein bis zwei Minuten für alle sichtbar." \
      || echo "⚠ Veröffentlichen hat nicht geklappt. Die Daten sind gespeichert, aber nicht online."
  else
    echo "Nicht veröffentlicht. Beim nächsten Start wird wieder gefragt."
  fi
fi
echo; printf "Enter zum Schließen "; read
