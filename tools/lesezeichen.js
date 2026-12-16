/* Lesezeichen „An Spielplan übergeben". Liest NUR die gerade geöffnete liga.nu-Seite,
   ruft nichts zusätzlich ab und legt sie als Datei in den Download-Ordner.
   Die Spalte mit Namen und Telefonnummern der Mannschaftsführer bleibt draußen. */
(function () {
  var typ = location.pathname.split('/').pop();
  var p = new URLSearchParams(location.search);
  var erlaubt = ['clubTeams', 'clubMeetings', 'groupPage', 'meetingReport', 'clubRankinglistLK'];
  if (!/(^|\.)liga\.nu$/.test(location.hostname) || erlaubt.indexOf(typ) < 0) {
    alert('Diese Seite kann der Spielplan nicht übernehmen.\nBitte Begegnungen, Mannschaften, eine Tabelle, die LK-Vereinsübersicht oder einen Spielbericht öffnen.');
    return;
  }
  if (document.body.textContent.indexOf('Ochtrup') < 0) { alert('Auf dieser Seite kommt Ochtrup nicht vor.\nZeigt liga.nu eine Fehlermeldung, bitte neu laden.'); return; }
  var tabellen = [].slice.call(document.querySelectorAll('table.result-set'));
  if (!tabellen.length) { alert('Auf dieser Seite steht keine Tabelle.'); return; }

  var schluessel = typ;
  if (typ === 'groupPage') schluessel += '|' + p.get('championship') + '|' + p.get('group');
  if (typ === 'meetingReport') schluessel += '|' + p.get('meeting');
  if (typ === 'clubRankinglistLK') {
    if (!/^[01]$/.test(p.get('gender') || '') || p.get('club') !== '2015325') {
      alert('Bitte die LK-Liste über die Seite „Spielplan aktualisieren" öffnen, damit Herren und Damen richtig zugeordnet werden.');
      return;
    }
    schluessel += '|' + p.get('gender');
  }
  var daten = { format: 1, schluessel: schluessel, stand: new Date().toISOString() };
  var text = function (z) { return z ? z.textContent.replace(/\s+/g, ' ').trim() : ''; };

  if (typ === 'clubMeetings') {
    daten.spiele = [];
    var letztes = '';
    tabellen[0].querySelectorAll('tr').forEach(function (tr) {
      var z = [].slice.call(tr.cells);
      if (z.length < 10 || z[0].tagName === 'TH') return;
      var d = text(z[1]).match(/\d{2}\.\d{2}\.\d{4}( \d{2}:\d{2})?/);
      if (d) letztes = d[0];
      var teams = [z[4], z[5]].map(function (c) {
        var a = c.querySelector('a[href*="teamPortrait"]');
        return a ? new URL(a.href).searchParams : new URLSearchParams();
      });
      if (!letztes || !teams[0].get('championship')) return;
      var bericht = z[9].querySelector('a[href*="meetingReport"]');
      var info = text(z[9]);
      daten.spiele.push({
        saison: teams[0].get('championship'), heimId: teams[0].get('team'), gastId: teams[1].get('team'),
        datum: letztes.slice(0, 10), zeit: letztes.slice(11) || '??:??',
        /* nur der Link-Text — daneben steht bei Auswärtsspielen noch „[Routenplan]" */
        heim: text(z[4].querySelector('a[href*="teamPortrait"]')), gast: text(z[5].querySelector('a[href*="teamPortrait"]')),
        ergebnis: (text(z[6]).match(/^\d+:\d+$/) || [/zurückgezogen/i.test(text(tr)) ? 'zurückgezogen' : 'offen'])[0],
        hinweis: /^ursprünglich/i.test(info) ? info : '',
        bericht: bericht ? bericht.href : ''
      });
    });
    if (!daten.spiele.length) { alert('Keine Begegnungen gefunden.'); return; }
  } else {
    daten.html = tabellen.map(function (t) {
      var k = t.cloneNode(true);
      if (typ === 'clubTeams') k.querySelectorAll('tr').forEach(function (tr) {
        if (tr.querySelector('a[href*="groupPage"]') && tr.cells[1]) tr.cells[1].textContent = '';
      });
      return k.outerHTML;
    }).join('\n');
  }
  var a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(daten)], { type: 'application/json' }));
  a.download = 'spielplan-ochtrup_' + schluessel.replace(/[^\w]+/g, '-') + '_' + Date.now() + '.json';
  a.click();
  alert('Übergeben: ' + (daten.spiele ? daten.spiele.length + ' Begegnungen' : document.title.replace(/\s+/g, ' ').trim()));
})();
