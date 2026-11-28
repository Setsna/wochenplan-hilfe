/* Wochenplan-Hilfe: gemeinsamer Baukasten für alle Hilfe-Seiten.
   Jede Wochen-Seite setzt window.WOCHE (Themen, Zuordnung der Plan-Nummern) und lädt diese Datei.
   Teil 1 (Rechnen, Zufallsaufgaben, Prüfen) läuft auch ohne Browser und wird von Werkzeuge/test_hilfe.js geprüft. */
(function (root) {
  'use strict';

  // ================= Teil 1: Rechnen =================
  var NAMEN = ['Einer', 'Zehner', 'Hunderter', 'Tausender'];

  // Schriftlich subtrahieren: Ergänzen von unten nach oben, Sprechweise wie auf den Folien
  function minus(a, b) {
    var n = String(a).length, lb = String(b).length, schritte = [], ein = 0, i;
    for (i = 0; i < n; i++) {
      var o = Math.floor(a / Math.pow(10, i)) % 10, s = Math.floor(b / Math.pow(10, i)) % 10;
      var hat = i < lb, unten = s + ein, vor = '', t, ziffer, ueb = 0, d;
      if (ein && hat) vor = s + ' + 1 = ' + unten + '. '; else if (ein) vor = 'Unten steht nur der Übertrag 1. ';
      if (!hat && !ein) { t = 'Unten steht nichts. Schreibe ' + o + '.'; ziffer = o; }
      else if (o >= unten) {
        d = o - unten;
        if (i === n - 1 && d === 0) { t = unten + ' plus 0 gleich ' + o + '. Fertig!'; ziffer = ''; }
        else { t = unten + ' plus ' + d + ' gleich ' + o + '. Schreibe ' + d + '.'; ziffer = d; }
      } else { d = o + 10 - unten; t = unten + ' plus ' + d + ' gleich ' + (o + 10) + '. Schreibe ' + d + ', übertrage 1.'; ziffer = d; ueb = 1; }
      ein = ueb;
      schritte.push({ i: i, text: NAMEN[i] + ': ' + vor + t, ziffer: ziffer, ueb: ueb });
    }
    var erg = Number(schritte.map(function (x) { return x.ziffer === '' ? 0 : x.ziffer; }).reverse().join(''));
    if (ein || b > a || a > 9999 || erg !== a - b) throw new Error('minus geht nicht auf: ' + a + ' − ' + b);
    return { schritte: schritte, erg: erg, stellen: n };
  }

  // Schriftlich dividieren mit dem Ampelsystem (Runden wie in den Folien: Teilen, Mal und minus, Runterholen)
  function div(a, b) {
    var ds = String(a), n = ds.length, k = 1;
    while (k < n && Number(ds.slice(0, k)) < b) k++;
    var cur = Number(ds.slice(0, k)), pos = k - 1, q = '', runden = [];
    for (;;) {
      var qd = Math.floor(cur / b), p = qd * b, rem = cur - p, down = pos + 1 < n ? ds[pos + 1] : null;
      runden.push({ cur: cur, qd: qd, p: p, rem: rem, pos: pos, down: down }); q += qd;
      if (down === null) break;
      cur = rem * 10 + Number(down); pos++;
    }
    if (Number(q) !== Math.floor(a / b) || String(Number(q)) !== q || runden[runden.length - 1].rem !== a % b) throw new Error('div geht nicht auf: ' + a + ' : ' + b);
    return { runden: runden, q: Number(q), r: a % b };
  }

  // Halbschriftlich dividieren: zerlegen, jeden Teil teilen, zusammenrechnen
  function halb(a, b, teile) {
    if (a % b) throw new Error('halb nur ohne Rest: ' + a + ' : ' + b);
    if (!teile) { teile = String(a / b).split('').map(function (z, i, l) { return Number(z) * Math.pow(10, l.length - 1 - i) * b; }).filter(function (t) { return t > 0; }); }
    var summe = teile.reduce(function (x, y) { return x + y; }, 0);
    if (summe !== a || teile.some(function (t) { return t % b; })) throw new Error('Zerlegung passt nicht: ' + a + ' : ' + b);
    var q = teile.map(function (t) { return t / b; });
    return { teile: teile, q: q, erg: a / b };
  }

  // ---------- Zufallsaufgaben. Rückgabe {art:'minus',…} oder {art:'luecken', teile:[Text | {a:Antwort}], tipp, weg:[Bausteine]} ----------
  function ri(rnd, von, bis) { return von + Math.floor(rnd() * (bis - von + 1)); }
  function wahl(rnd, liste) { return liste[Math.floor(rnd() * liste.length)]; }
  function zwei(k) { return (k < 10 ? '0' : '') + k; }

  function einheiten(p, rnd) {
    var G = p.gross, K = p.klein, F = p.faktor, art = wahl(rnd, p.arten), g = ri(rnd, 1, p.maxGross || 9);
    var k = rnd() < 0.35 && F >= 100 ? ri(rnd, 1, 9) : ri(rnd, 1, F - 1), n = g * F + k;
    var regel = '1 ' + G + ' = ' + F + ' ' + K;
    if (art === 'zuKlein') return { art: 'luecken', teile: [g + ' ' + G + ' ' + k + ' ' + K + ' = ', { a: String(n) }, ' ' + K], tipp: regel,
      weg: [{ typ: 'liste', zeilen: [regel, g + ' ' + G + ' = ' + g * F + ' ' + K, g * F + ' ' + K + ' + ' + k + ' ' + K + ' = ' + n + ' ' + K] }] };
    if (art === 'zuGemischt') return { art: 'luecken', teile: [n + ' ' + K + ' = ', { a: String(g) }, ' ' + G + ' ', { a: String(k) }, ' ' + K], tipp: regel,
      weg: [{ typ: 'liste', zeilen: [regel, n + ' ' + K + ' = ' + g * F + ' ' + K + ' + ' + k + ' ' + K, n + ' ' + K + ' = ' + g + ' ' + G + ' ' + k + ' ' + K] }] };
    if (F !== 100) throw new Error('Komma nur mit Faktor 100');
    var komma = g + ',' + zwei(k), wegK = ['Vor dem Komma stehen die ' + p.grossName + '.', 'Nach dem Komma stehen immer zwei Stellen: die ' + p.kleinName + '.', g + ' ' + G + ' ' + k + ' ' + K + ' = ' + komma + ' ' + G + ' = ' + n + ' ' + K];
    if (art === 'komma') return { art: 'luecken', teile: [g + ' ' + G + ' ' + k + ' ' + K + ' = ', { a: komma }, ' ' + G], tipp: 'Nach dem Komma stehen immer zwei Stellen.', weg: [{ typ: 'liste', zeilen: wegK }] };
    if (art === 'kommaZuKlein') return { art: 'luecken', teile: [komma + ' ' + G + ' = ', { a: String(n) }, ' ' + K], tipp: regel, weg: [{ typ: 'liste', zeilen: wegK }] };
    throw new Error('unbekannte Art: ' + art);
  }

  function zufall(p, rnd) {
    rnd = rnd || Math.random;
    var a, b, q, i, u;
    if (p.typ === 'minus') {
      for (i = 0; i < 20000; i++) {
        a = ri(rnd, 100, 999); b = p.stellenB === 2 ? ri(rnd, 10, 99) : ri(rnd, 100, 999);
        if (a - b < 100) continue;
        u = minus(a, b).schritte.map(function (x) { return x.ueb; });
        if (u[0] === p.ue[0] && u[1] === p.ue[1] && !u[2] && !(p.nicht && a === p.nicht[0] && b === p.nicht[1])) return { art: 'minus', a: a, b: b, schreiben: !!p.schreiben };
      }
      throw new Error('keine Minusaufgabe gefunden');
    }
    if (p.typ === 'div') {
      for (i = 0; i < 20000; i++) {
        b = ri(rnd, 2, 9); a = ri(rnd, 100, 999); q = Math.floor(a / b);
        if (!!(a % b) !== !!p.rest || q < 12) continue;
        var t = [p.text || 'Rechne im Heft mit der Ampel: ', a + ' : ' + b + ' = ', { a: String(q) }];
        if (p.rest) t.push(' R ', { a: String(a % b) });
        return { art: 'luecken', teile: t, tipp: '1. Teilen · 2. Mal und minus · 3. Runterholen', weg: [{ typ: 'div', a: a, b: b }] };
      }
    }
    if (p.typ === 'halb') {
      for (i = 0; i < 20000; i++) {
        b = ri(rnd, 2, 9); q = ri(rnd, 12, 98); a = q * b;
        if (q % 10 === 0 || a < 100 || a > 999) continue;
        return { art: 'luecken', teile: ['Teile halbschriftlich: ', a + ' : ' + b + ' = ', { a: String(q) }], tipp: 'Zerlege in eine leichte Aufgabe und den Rest.', weg: [{ typ: 'halb', a: a, b: b }] };
      }
    }
    if (p.typ === 'mal') {
      b = ri(rnd, 2, 9); q = ri(rnd, 102, Math.floor(999 / b)); a = q * b;
      return { art: 'luecken', teile: ['Stimmt ' + a + ' : ' + b + ' = ' + q + '? Prüfe mit der Malaufgabe: ', q + ' · ' + b + ' = ', { a: String(a) }], tipp: 'Rechne Ergebnis mal ' + b + '.',
        weg: [{ typ: 'liste', zeilen: [q + ' · ' + b + ' = ' + a, 'Das ist die Zahl vom Anfang. Also stimmt ' + a + ' : ' + b + ' = ' + q + '.'] }] };
    }
    if (p.typ === 'einheiten') return einheiten(p, rnd);
    if (p.typ === 'fragen') { var f = wahl(rnd, p.liste); return { art: 'luecken', teile: f.teile, tipp: f.tipp || '', weg: f.weg ? [{ typ: 'liste', zeilen: f.weg }] : [] }; }
    throw new Error('unbekannte Probe: ' + p.typ);
  }

  // ---------- Prüfen ----------
  function norm(s) { s = String(s == null ? '' : s).trim().replace(/\./g, ',').replace(/\s+/g, '').toLowerCase(); return /^\d+$/.test(s) ? String(Number(s)) : s; }
  function pruefeLuecken(aufgabe, eingaben) {
    var soll = aufgabe.teile.filter(function (t) { return typeof t === 'object'; }), falsch = [];
    soll.forEach(function (t, i) { if (norm(eingaben[i]) !== norm(t.a)) falsch.push(i); });
    return { ok: !falsch.length, falsch: falsch, text: falsch.length ? 'Das stimmt noch nicht.' + (aufgabe.tipp ? ' Tipp: ' + aufgabe.tipp : '') : 'Richtig! Jetzt schaffst du die Aufgabe in deinem Plan.' };
  }
  // ein = {b:[Ziffern von links] oder null, s:[Ziffern von links]}
  function pruefeMinus(a, b, schreiben, ein) {
    var r = minus(a, b), n = r.stellen, zf = function (z) { var t = String(z); while (t.length < n) t = ' ' + t; return t.split('').map(function (c) { return c.trim(); }); }, i, st;
    if (schreiben) {
      var sb = zf(b), fb = [];
      for (i = 0; i < n; i++) if ((ein.b[i] || '') !== sb[i]) fb.push('b' + i);
      if (fb.length) return { ok: false, falsch: fb, text: 'Schreibe zuerst ' + b + ' unter ' + a + '. Einer unter Einer, Zehner unter Zehner!' };
    }
    var soll = zf(a - b);
    for (st = 0; st < n; st++) {
      i = n - 1 - st;
      if ((ein.s[i] || '') !== soll[i]) {
        var s = r.schritte[st], vorher = st > 0 && r.schritte[st - 1].ueb;
        return { ok: false, falsch: ['s' + i], text: 'Schau dir die ' + NAMEN[st] + ' noch einmal an.' + (s.ueb ? ' Tipp: Oben 10 dazu, unten 1 mehr.' : vorher ? ' Tipp: Denk an die kleine 1.' : '') };
      }
    }
    return { ok: true, falsch: [], text: 'Richtig! Jetzt schaffst du die Aufgabe in deinem Plan.' };
  }

  var API = { NAMEN: NAMEN, minus: minus, div: div, halb: halb, zufall: zufall, norm: norm, pruefeLuecken: pruefeLuecken, pruefeMinus: pruefeMinus };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.HILFE = API;
  if (typeof document === 'undefined' || !root.WOCHE) return;

  // ================= Teil 2: Seite =================
  var W = root.WOCHE;
  function h(tag, attrs) {
    var e = document.createElement(tag), i, k;
    for (k in attrs || {}) { if (k === 'text') e.textContent = attrs[k]; else if (k === 'klasse') e.className = attrs[k]; else e.setAttribute(k, attrs[k]); }
    for (i = 2; i < arguments.length; i++) if (arguments[i]) e.appendChild(typeof arguments[i] === 'string' ? document.createTextNode(arguments[i]) : arguments[i]);
    return e;
  }
  function $(id) { return document.getElementById(id); }
  function zeig(e) { e.classList.remove('zu'); e.classList.add('neu'); }

  // ---------- Bausteine: jeder liefert {el, schritte:[Funktion]} ----------
  var BAU = {};
  BAU.liste = function (bs) {
    var ul = h('ul', { klasse: 'b-liste' }), zeilen = bs.zeilen.map(function (z) { var li = h('li', { klasse: 'zu', text: z }); ul.appendChild(li); return li; });
    return { el: ul, schritte: zeilen.map(function (li) { return function () { zeig(li); }; }) };
  };
  BAU.karten = function (bs) {
    var box = h('div', { klasse: 'b-karten' }), karten = bs.karten.map(function (k) {
      var c = h('div', { klasse: 'k zu' }, h('p', { klasse: 'kopf', text: k[0] }));
      [].concat(k[1]).forEach(function (z) { c.appendChild(h('p', { text: z })); });
      box.appendChild(c); return c;
    });
    return { el: box, schritte: karten.map(function (c) { return function () { zeig(c); }; }) };
  };
  BAU.tabelle = function (bs) {
    var tb = h('tbody'), fest = bs.fest || 0, versteckt = [];
    bs.zeilen.forEach(function (z, i) {
      var tr = h('tr', i >= fest ? { klasse: 'zu' } : {});
      z.forEach(function (c) { tr.appendChild(h('td', { text: c })); });
      tb.appendChild(tr); if (i >= fest) versteckt.push(tr);
    });
    var kopf = h('tr'); bs.kopf.forEach(function (c) { kopf.appendChild(h('th', { scope: 'col', text: c })); });
    return { el: h('div', { klasse: 'b-tabelle' }, h('table', {}, h('thead', {}, kopf), tb)), schritte: versteckt.map(function (tr) { return function () { zeig(tr); }; }) };
  };
  BAU.frage = function (bs) {
    var box = h('div', { klasse: 'b-frage' });
    [].concat(bs.text).forEach(function (z) { box.appendChild(h('p', { klasse: 'gross', text: z })); });
    if (bs.hinweis) box.appendChild(h('p', { klasse: 'hinweis', text: bs.hinweis }));
    var l = h('p', { klasse: 'loesung zu', text: bs.loesung }); box.appendChild(l);
    return { el: box, schritte: [function () { zeig(l); }] };
  };
  BAU.halb = function (bs) {
    var r = halb(bs.a, bs.b, bs.teile), zeilen = ['Zerlegen: ' + bs.a + ' = ' + r.teile.join(' + ')];
    r.teile.forEach(function (t, i) { zeilen.push('Teilen: ' + t + ' : ' + bs.b + ' = ' + r.q[i]); });
    zeilen.push('Zusammen: ' + r.q.join(' + ') + ' = ' + r.erg + '. Also: ' + bs.a + ' : ' + bs.b + ' = ' + r.erg);
    return BAU.liste({ zeilen: zeilen });
  };

  // Rechenraster Minus. eingabe = null (Erklärung) oder {b:true|false} (Probeaufgabe mit Feldern)
  function minusRaster(a, b, eingabe) {
    var n = Math.max(3, String(a).length), g = h('div', { klasse: 'raster', style: 'grid-template-columns:44px repeat(' + n + ',64px)' });
    var z = function (x) { var t = x === '' ? '' : String(x); while (t.length < n) t = ' ' + t; return t.split('').map(function (c) { return c.trim(); }); };
    var kopf = ['T', 'H', 'Z', 'E'].slice(4 - n);
    function zeile(kl, vorn, inhalt) {
      g.appendChild(h('div', { klasse: 'rand ' + kl, text: vorn }));
      inhalt.forEach(function (t, i) { var d = h('div', { klasse: kl, 'data-z': i }); if (typeof t === 'string') d.textContent = t; else d.appendChild(t); g.appendChild(d); });
    }
    function feld(id, i) { return h('input', { inputmode: 'numeric', maxlength: 1, autocomplete: 'off', 'aria-label': (id === 'b' ? 'untere Zahl' : 'Ergebnis') + ', ' + NAMEN[n - 1 - i], 'data-f': id + i }); }
    var idx = z(a).map(function (_, i) { return i; });
    zeile('kopf', '', kopf); zeile('klein z10', '', z(''));
    zeile('za', '', z(a));
    zeile('zb' + (eingabe && eingabe.b ? ' ein' : ''), '–', eingabe && eingabe.b ? idx.map(function (i) { return feld('b', i); }) : z(b));
    zeile('klein zu strich', '', z(''));
    zeile('zs' + (eingabe ? ' ein' : ''), '', eingabe ? idx.map(function (i) { return feld('s', i); }) : z(''));
    g.zelle = function (kl, vonRechts) { return g.querySelector('.' + kl + '[data-z="' + (n - 1 - vonRechts) + '"]'); };
    g.stellen = n;
    return g;
  }
  BAU.minus = function (bs) {
    var r = minus(bs.a, bs.b), g = minusRaster(bs.a, bs.schreiben ? '' : bs.b, null), ol = h('ol', { klasse: 'sprich' });
    var box = h('div', { klasse: 'reihe' }, g, ol), schritte = [];
    function sag(t) { ol.querySelectorAll('.neu').forEach(function (e) { e.classList.remove('neu'); }); ol.appendChild(h('li', { klasse: 'neu', text: t })); }
    function aus() { g.querySelectorAll('.aktiv').forEach(function (e) { e.classList.remove('aktiv'); }); }
    if (bs.schreiben) schritte.push(function () {
      var t = String(bs.b); while (t.length < g.stellen) t = ' ' + t;
      t.split('').forEach(function (c, i) { g.querySelector('.zb[data-z="' + i + '"]').textContent = c.trim(); });
      sag('Schreibe die Zahlen untereinander: Einer unter Einer, Zehner unter Zehner.');
    });
    r.schritte.forEach(function (s) { schritte.push(function () {
      aus(); ['za', 'zb', 'zs'].forEach(function (k) { g.zelle(k, s.i).classList.add('aktiv'); });
      g.zelle('zs', s.i).textContent = s.ziffer;
      if (s.ueb) { g.zelle('z10', s.i).textContent = '10'; g.zelle('zu', s.i + 1).textContent = '1'; }
      sag(s.text);
    }); });
    return { el: h('div', {}, h('p', { text: 'Wir rechnen ' + bs.a + ' − ' + bs.b + '.' }), box), schritte: schritte };
  };
  BAU.div = function (bs) {
    var r = div(bs.a, bs.b), kopf = bs.a + ':' + bs.b + '=', qx = kopf.length, zeilen = 2 * r.runden.length + 1;
    var breit = qx + String(r.q).length + (r.r ? 2 : 0), g = h('div', { klasse: 'raster div', style: 'grid-template-columns:repeat(' + (breit + 1) + ',48px)' }), zellen = {};
    for (var rr = 0; rr < zeilen; rr++) for (var cc = -1; cc < breit; cc++) { var d = h('div', {}); zellen[rr + '/' + cc] = d; g.appendChild(d); }
    function setz(col, row, t, farbe) { var d = zellen[row + '/' + col]; d.textContent = t; d.className = farbe + ' neu'; }
    kopf.split('').forEach(function (c, i) { zellen['0/' + i].textContent = c; });
    var ol = h('ol', { klasse: 'sprich' }), schritte = [], row = 1;
    function sag(teile) { g.querySelectorAll('.neu').forEach(function (e) { e.classList.remove('neu'); }); ol.querySelectorAll('.neu').forEach(function (e) { e.classList.remove('neu'); });
      var li = h('li', { klasse: 'neu' }); teile.forEach(function (t) { li.appendChild(h('span', { klasse: t[0], text: t[1] })); }); ol.appendChild(li); }
    r.runden.forEach(function (x, i) {
      var rw = row, letzte = x.down === null;
      schritte.push(function () {
        sag([['gruen', '1. Teilen: Wie oft passt die ' + bs.b + ' in die ' + x.cur + '? ' + x.qd + ' mal. '], ['orange', '2. Mal und minus: Denn ' + x.qd + ' mal ' + bs.b + ' ist gleich ' + x.p + '.']]);
        setz(qx + i, 0, String(x.qd), 'gruen');
        var ps = String(x.p), left = x.pos - ps.length + 1;
        setz(left - 1, rw, '−', 'orange'); ps.split('').forEach(function (c, j) { setz(left + j, rw, c, 'orange'); });
        for (var c2 = left - 1; c2 <= x.pos; c2++) zellen[rw + '/' + c2].classList.add('strich');
      });
      schritte.push(function () {
        var rs = String(x.rem), teile = [['orange', x.cur + ' minus ' + x.p + ' gleich ' + x.rem + '. ']];
        teile.push(letzte ? ['rot', x.rem ? 'Fertig! Es bleibt der Rest ' + x.rem + '.' : 'Fertig! Es bleibt kein Rest.'] : ['rot', '3. Runterholen: Ich hole die ' + x.down + ' runter.']);
        sag(teile);
        rs.split('').forEach(function (c, j) { setz(x.pos - rs.length + 1 + j, rw + 1, c, 'orange'); });
        if (!letzte) setz(x.pos + 1, rw + 1, x.down, 'rot');
        else if (x.rem) { setz(qx + r.runden.length, 0, 'R', 'rot'); setz(qx + r.runden.length + 1, 0, String(x.rem), 'rot'); }
        if (letzte && bs.probe !== false) ol.appendChild(h('li', { klasse: 'probe', text: 'Probe: ' + r.q + ' · ' + bs.b + (r.r ? ' + ' + r.r : '') + ' = ' + bs.a }));
      });
      row += 2;
    });
    var ampel = h('p', { klasse: 'ampel' }, h('span', { klasse: 'gruen', text: '1. Teilen' }), ' · ', h('span', { klasse: 'orange', text: '2. Mal und minus' }), ' · ', h('span', { klasse: 'rot', text: '3. Runterholen' }));
    return { el: h('div', {}, h('p', { text: 'Wir rechnen ' + bs.a + ' : ' + bs.b + '.' }), ampel, h('div', { klasse: 'reihe' }, g, ol)), schritte: schritte };
  };

  // ---------- Erklärung eines Themas: alle Bausteine, Schritt für Schritt ----------
  var thema, schritte, pos, probe, versuche, probeFeld;
  function erklaere(bausteine, merk) {
    var ziel = $('erklaerung'); ziel.innerHTML = ''; schritte = []; pos = 0;
    bausteine.forEach(function (bs, nr) {
      var b = BAU[bs.typ](bs), wrap = h('div', { klasse: 'baustein' + (nr ? ' zu' : '') });
      if (bs.titel) wrap.appendChild(h('h4', { text: bs.titel }));
      wrap.appendChild(b.el); ziel.appendChild(wrap);
      b.schritte.forEach(function (f, i) { schritte.push(function () { if (i === 0) wrap.classList.remove('zu'); f(); if (i === 0 && nr) wrap.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }); });
    });
    $('merk').hidden = true; $('merk').textContent = merk ? 'Merke: ' + merk : '';
    $('weiter').disabled = false;
    weiter();
  }
  function weiter() {
    $('erklaerung').querySelectorAll('.b-liste .neu, .b-karten .neu, .b-tabelle .neu, .b-frage .neu').forEach(function (e) { e.classList.remove('neu'); });
    if (pos < schritte.length) schritte[pos++]();
    if (pos >= schritte.length) { $('weiter').disabled = true; if ($('merk').textContent) $('merk').hidden = false; }
  }

  // ---------- Probeaufgabe ----------
  function neueProbe() {
    var ziel = $('probeAufgabe'); ziel.innerHTML = ''; versuche = 0;
    $('meldung').textContent = ''; $('meldung').className = ''; $('weg').hidden = true;
    probe = zufall(thema.probe);
    if (probe.art === 'minus') {
      ziel.appendChild(h('p', { text: 'Rechne: ' + probe.a + ' − ' + probe.b + (probe.schreiben ? '. Schreibe die zweite Zahl selbst darunter.' : '') }));
      probeFeld = minusRaster(probe.a, probe.b, { b: probe.schreiben }); ziel.appendChild(probeFeld);
    } else {
      var p = h('p', { klasse: 'luecken' }), nr = 0;
      probe.teile.forEach(function (t) {
        if (typeof t === 'string') p.appendChild(h('span', { text: t }));
        else p.appendChild(h('input', { inputmode: /^\d+$/.test(t.a) ? 'numeric' : 'text', autocomplete: 'off', size: Math.max(3, t.a.length + 1), 'aria-label': 'Antwort ' + (++nr), 'data-l': nr - 1 }));
      });
      ziel.appendChild(p); probeFeld = p;
    }
  }
  function pruefen() {
    var e, lies;
    probeFeld.querySelectorAll('.falsch').forEach(function (x) { x.classList.remove('falsch'); });
    if (probe.art === 'minus') {
      lies = function (k) { var l = []; for (var i = 0; i < probeFeld.stellen; i++) { var f = probeFeld.querySelector('[data-f="' + k + i + '"]'); l.push(f ? f.value.trim() : ''); } return l; };
      e = pruefeMinus(probe.a, probe.b, probe.schreiben, { b: probe.schreiben ? lies('b') : null, s: lies('s') });
      e.falsch.forEach(function (id) { probeFeld.querySelector('[data-f="' + id + '"]').parentElement.classList.add('falsch'); });
    } else {
      var felder = [].slice.call(probeFeld.querySelectorAll('input'));
      e = pruefeLuecken(probe, felder.map(function (f) { return f.value; }));
      e.falsch.forEach(function (i) { felder[i].classList.add('falsch'); });
    }
    $('meldung').textContent = e.text; $('meldung').className = e.ok ? 'gut' : 'nein';
    if (!e.ok && ++versuche >= 2) $('weg').hidden = false;
  }
  function zeigWeg() {
    var bausteine = probe.art === 'minus' ? [{ typ: 'minus', a: probe.a, b: probe.b, schreiben: probe.schreiben }] : probe.weg;
    $('titel').textContent = 'So geht deine Aufgabe';
    erklaere(bausteine, ''); $('titel').scrollIntoView({ behavior: 'smooth' });
  }

  // ---------- Themen und Nummern ----------
  function oeffne(key, ueberschrift) {
    thema = W.themen[key];
    var verweis = !!thema.verweis;
    $('verweis').hidden = !verweis; $('thema').hidden = verweis;
    if (verweis) {
      $('verweisTitel').textContent = ueberschrift; $('verweisText').textContent = thema.text;
      var kn = $('verweisKnoepfe'); kn.innerHTML = '';
      thema.verweis.forEach(function (v) { var b = h('button', { klasse: 'haupt', text: v.knopf }); b.onclick = function () { oeffne(v.thema, W.themen[v.thema].titel); $('verweis').hidden = false; $('thema').scrollIntoView({ behavior: 'smooth' }); }; kn.appendChild(b); });
      $('verweisMerk').hidden = !thema.merk; $('verweisMerk').textContent = thema.merk || '';
      return;
    }
    $('titel').textContent = ueberschrift;
    erklaere(thema.bausteine, thema.merk);
    $('probe').hidden = !thema.probe; $('ohneProbe').hidden = !!thema.probe || !thema.ohneProbe; $('ohneProbe').textContent = thema.ohneProbe || '';
    if (thema.probe) neueProbe();
  }
  document.title = 'Hilfe · ' + W.lb + ' · Woche ' + W.woche;
  $('kopfTitel').textContent = 'Hilfe: ' + W.lb;
  $('kopfUnter').textContent = 'Mathe · Klasse ' + W.klasse + ' · Woche ' + W.woche;
  Object.keys(W.aufgaben).forEach(function (nr) {
    var b = h('button', { 'aria-pressed': 'false', 'aria-label': 'Aufgabe ' + nr, text: nr });
    b.onclick = function () {
      document.querySelectorAll('#nummern button').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
      b.setAttribute('aria-pressed', 'true');
      var key = W.aufgaben[nr]; oeffne(key, 'Aufgabe ' + nr + ': ' + W.themen[key].titel);
      (W.themen[key].verweis ? $('verweis') : $('thema')).scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    $('nummern').appendChild(b);
  });
  $('weiter').onclick = weiter;
  $('vonvorn').onclick = function () { erklaere(thema.bausteine, thema.merk); };
  $('pruefen').onclick = pruefen;
  $('neu').onclick = neueProbe;
  $('weg').onclick = zeigWeg;
})(typeof window !== 'undefined' ? window : globalThis);
