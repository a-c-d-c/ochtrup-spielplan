/* Lesezeichen „An Spielplan übergeben". Liest NUR die gerade geöffnete liga.nu-Seite,
   ruft nichts zusätzlich ab und legt sie als Datei in den Download-Ordner.
   Über „Spieltag übernehmen" geöffnet, führt es durch die fehlenden Spielberichte: Jeder
   Klick übergibt die offene Seite und blättert im selben Tab zur nächsten weiter.
   Die Spalte mit Namen und Telefonnummern der Mannschaftsführer bleibt draußen. */
(function () {
  var typ = location.pathname.split('/').pop();
  var p = new URLSearchParams(location.search);
  /* Noch offene Berichte (Adressen), nur für diesen Tab gemerkt */
  var LISTE = 'spielplan-offen', offen = [], gesamt = 0, ohne = 0;
  try { var g = JSON.parse(sessionStorage.getItem(LISTE)) || {}; offen = g.offen || []; gesamt = g.gesamt || 0; ohne = g.ohne || 0; } catch (e) {}
  var nummer = function (url) { return new URL(url).searchParams.get('meeting'); };
  var gefuehrt = typ === 'meetingReport' && offen.some(function (u) { return nummer(u) === p.get('meeting'); });
  var merken = function () { sessionStorage.setItem(LISTE, JSON.stringify({ offen: offen, gesamt: gesamt, ohne: ohne })); };
  var abhaken = function () { offen = offen.filter(function (u) { return nummer(u) !== p.get('meeting'); }); merken(); };
  var fehler = function (text) {
    if (!gefuehrt) { alert(text); return; }
    if (!confirm(text + '\n\nDiesen Bericht überspringen? (Abbrechen, um die Seite neu zu laden und es noch einmal zu versuchen.)')) return;
    ohne++; abhaken();
    if (offen.length) location.href = offen[0]; else alert('Das war der letzte Bericht. Übersprungen: ' + ohne + '. Beim nächsten Mal wird er wieder angeboten.');
  };
  var hinweis = function (text) {
    var alt = document.getElementById('spielplan-hinweis'); if (alt) alt.remove();
    var d = document.createElement('div'); d.id = 'spielplan-hinweis'; d.textContent = text;
    d.style.cssText = 'position:fixed;z-index:2147483647;top:20px;left:50%;transform:translateX(-50%);max-width:80%;padding:16px 24px;border-radius:12px;background:#2545b0;color:#fff;font:600 18px/1.4 -apple-system,sans-serif;white-space:pre-line;text-align:center;box-shadow:0 6px 30px rgba(0,0,0,.4)';
    document.body.appendChild(d);
  };
  var erlaubt = ['clubTeams', 'clubMeetings', 'groupPage', 'meetingReport', 'clubRankinglistLK'];
  if (!/(^|\.)liga\.nu$/.test(location.hostname) || erlaubt.indexOf(typ) < 0) {
    alert('Diese Seite kann der Spielplan nicht übernehmen.\nBitte Begegnungen, Mannschaften, eine Tabelle, die LK-Vereinsübersicht oder einen Spielbericht öffnen.');
    return;
  }
  if (document.body.textContent.indexOf('Ochtrup') < 0) { fehler('Auf dieser Seite kommt Ochtrup nicht vor.\nZeigt liga.nu eine Fehlermeldung, bitte neu laden.'); return; }
  var tabellen = [].slice.call(document.querySelectorAll('table.result-set'));
  if (!tabellen.length) { fehler('Auf dieser Seite steht keine Tabelle.'); return; }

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

  /* Weiter zum nächsten fehlenden Bericht. Welche schon übernommen sind, steht hinter # in
     der Adresse (kommt von aktualisieren.html und wird nicht an liga.nu gesendet). */
  var text1 = 'Übergeben: ' + (daten.spiele ? daten.spiele.length + ' Begegnungen' : document.title.replace(/\s+/g, ' ').trim());
  var fertig = location.hash.match(/^#fertig=([\d,]*)$/);
  if (typ === 'clubMeetings' && fertig) {
    var da = fertig[1].split(',');
    offen = daten.spiele.filter(function (s) { return s.bericht && /^\d+:\d+$/.test(s.ergebnis) && da.indexOf(nummer(s.bericht)) < 0; })
      .map(function (s) { return s.bericht; });
    gesamt = offen.length; ohne = 0; merken();
    if (!gesamt) { hinweis(text1 + '\nFertig – es fehlt kein Spielbericht.'); return; }
    text1 += gesamt === 1 ? '\n1 neuer Spielbericht, er öffnet sich …' : '\n' + gesamt + ' neue Spielberichte, der erste öffnet sich …';
  } else if (gefuehrt) {
    abhaken();
    text1 = 'Bericht ' + (gesamt - offen.length) + ' von ' + gesamt + ' übergeben.';
    if (!offen.length) { hinweis(text1 + '\nFertig' + (ohne ? ', übersprungen: ' + ohne + '. Beim nächsten Mal wieder dabei.' : ', alles übergeben. Du kannst den Tab schließen.')); return; }
    text1 += '\nDer nächste öffnet sich …';
  } else { hinweis(text1); return; }
  hinweis(text1);
  setTimeout(function () { location.href = offen[0]; }, 1500);   /* Download erst abschließen lassen */
})();
