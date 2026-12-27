/* Wochenplan-Hilfe: gemeinsamer Baukasten für alle Hilfe-Seiten.
   Jede Wochen-Seite setzt window.WOCHE (Themen, Zuordnung der Plan-Nummern) und lädt diese Datei.
   Teil 1 (Rechnen, Zufallsaufgaben, Prüfen) läuft auch ohne Browser und wird von Werkzeuge/test_hilfe.js geprüft. */
(function (root) {
  'use strict';

  // ================= Teil 1: Rechnen =================
  var NAMEN = ['Einer', 'Zehner', 'Hunderter', 'Tausender', 'Zehntausender', 'Hunderttausender', 'Millionen'];
  var KURZ = ['E', 'Z', 'H', 'T', 'ZT', 'HT', 'M'];
  function pu(v) { return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }   // 4048 → 4.048
  function stelle(zahl, i) { return Math.floor(zahl / Math.pow(10, i)) % 10; }

  // Schriftlich addieren: von unten nach oben, erst der Übertrag, dann die Ziffern von unten
  function plus(z) {
    var summe = z.reduce(function (x, y) { return x + y; }, 0), m = Math.max.apply(null, z.map(function (x) { return String(x).length; })), schritte = [], ein = 0, i, k;
    for (i = 0; i < m; i++) {
      var terme = ein ? [ein] : [];
      for (k = z.length - 1; k >= 0; k--) if (i < String(z[k]).length) terme.push(stelle(z[k], i));
      var s = terme.reduce(function (x, y) { return x + y; }, 0), letzte = i === m - 1, schreibe = letzte ? s : s % 10, ueb = letzte ? 0 : Math.floor(s / 10);
      var t = NAMEN[i] + (i === 0 ? ', von unten nach oben' : '') + ': ' + (terme.length > 1 ? terme.join(' + ') + ' = ' + s + '.' : 'Hier steht nur die ' + s + '.');
      if (ueb) t += ' Schreibe ' + schreibe + ', übertrage ' + ueb + '.'; else if (terme.length < 2 || (letzte && s >= 10)) t += ' Schreibe ' + s + '.';
      schritte.push({ i: i, text: t, schreibe: String(schreibe), ueb: ueb }); ein = ueb;
    }
    var erg = Number(schritte.map(function (x) { return x.schreibe; }).reverse().join(''));
    if (erg !== summe) throw new Error('plus geht nicht auf: ' + z.join(' + '));
    return { schritte: schritte, erg: erg, stellen: String(erg).length };
  }

  // Schriftlich multiplizieren mit einer Ziffer f, Stelle für Stelle von rechts. stil 'k3': „schreibe 2, merke 1“ (Ingos Tafelbild Klasse 3)
  function malEin(a, f, stil) {
    var n = String(a).length, schritte = [], ue = 0, erg = '', i;
    for (i = 0; i < n; i++) {
      var zi = stelle(a, i), prod = f * zi, su = prod + ue, letzte = i === n - 1, schreibe = letzte ? su : su % 10, merke = letzte ? 0 : Math.floor(su / 10);
      var t = f + ' · ' + zi + ' ' + KURZ[i] + ' = ' + prod + ' ' + KURZ[i];
      if (ue) t += ', ' + prod + ' ' + KURZ[i] + ' + ' + ue + ' ' + KURZ[i] + ' = ' + su + ' ' + KURZ[i];
      if (stil === 'k3') t += '. Schreibe ' + schreibe + (merke ? ', merke ' + merke : '') + '.';
      else t += merke ? '. Ich schreibe ' + schreibe + ' und merke mir ' + (merke === 1 ? 'einen' : merke) + ' ' + NAMEN[i + 1] + '.' : '. Ich schreibe ' + schreibe + '.';
      schritte.push({ i: i, text: t, schreibe: String(schreibe), merke: merke }); erg = schreibe + erg; ue = merke;
    }
    if (Number(erg) !== a * f) throw new Error('mal geht nicht auf: ' + a + ' · ' + f);
    return { schritte: schritte, erg: a * f };
  }
  // Zerlegt den zweiten Faktor: 23 → [{z:2,k:1,wert:a·20},{z:3,k:0,wert:a·3}], dazu die Überträge beim Zusammenrechnen
  function mal(a, b) {
    var s = String(b), teile = [], i;
    for (i = 0; i < s.length; i++) if (s[i] !== '0') teile.push({ z: Number(s[i]), k: s.length - 1 - i, wert: a * Number(s[i]) * Math.pow(10, s.length - 1 - i) });
    var erg = a * b, ue = 0, uebertraege = [];
    if (teile.reduce(function (x, t) { return x + t.wert; }, 0) !== erg) throw new Error('mal geht nicht auf: ' + a + ' · ' + b);
    for (i = 0; i < String(erg).length; i++) { var su = teile.reduce(function (x, t) { return x + stelle(t.wert, i); }, 0) + ue; ue = Math.floor(su / 10); uebertraege.push(ue); }
    return { teile: teile, erg: erg, uebertraege: uebertraege };
  }

  // Schriftlich subtrahieren: Ergänzen von unten nach oben, Sprechweise wie auf den Folien
  function minus(a, b) {
    var n = String(a).length, lb = String(b).length, schritte = [], ein = 0, i;
    for (i = 0; i < n; i++) {
      var o = Math.floor(a / Math.pow(10, i)) % 10, s = Math.floor(b / Math.pow(10, i)) % 10;
      var hat = i < lb, unten = s + ein, vor = '', t, ziffer, ueb = 0, d;
      // Ingo, 03.12.2026: Sprechweise wie im Unterricht, seit 23.12.2026 mit „fehlt“ – „Wie viel fehlt von … bis …?“ (K3 und K4), Übertrag zuerst: „1 + 3 = 4“
      if (ein && hat) vor = '1 + ' + s + ' = ' + unten + '. '; else if (ein) vor = 'Unten steht nur der Übertrag 1. ';
      if (!hat && !ein) { t = 'Unten steht nichts. Schreibe ' + o + '.'; ziffer = o; }
      else if (o >= unten) {
        d = o - unten;
        if (i === n - 1 && d === 0) { t = 'Wie viel fehlt von ' + unten + ' bis ' + o + '? → 0. Eine 0 ganz vorn schreibst du nicht. Fertig!'; ziffer = ''; }
        else { t = 'Wie viel fehlt von ' + unten + ' bis ' + o + '? → ' + d; ziffer = d; }
      } else { d = o + 10 - unten; t = 'Wie viel fehlt von ' + unten + ' bis ' + (o + 10) + '? → ' + d + ' → Übertrag 1'; ziffer = d; ueb = 1; }
      ein = ueb;
      schritte.push({ i: i, text: NAMEN[i] + ': ' + vor + t, ziffer: ziffer, ueb: ueb });
    }
    var erg = Number(schritte.map(function (x) { return x.ziffer === '' ? 0 : x.ziffer; }).reverse().join(''));
    if (ein || b > a || a > 9999999 || erg !== a - b) throw new Error('minus geht nicht auf: ' + a + ' − ' + b);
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
  // nicht = Liste von Paaren [a, b], die als Probe nicht vorkommen dürfen (Planaufgaben der Woche).
  // 06.12.2026 (Fable-Prüfung K4, Etappe 3) auch für div, halb, malprobe, mal zweistellig, mal cent. Bei Cent-Aufgaben steht a in Cent.
  function nichtPaar(p, a, b) { return !!(p.nicht && p.nicht.some(function (x) { return Array.isArray(x) && x[0] === a && x[1] === b; })); }

  function einheiten(p, rnd) {
    var G = p.gross, K = p.klein, F = p.faktor, art = wahl(rnd, p.arten), g = ri(rnd, 1, p.maxGross || 9);
    var k = rnd() < 0.35 && F >= 100 ? ri(rnd, 1, 9) : ri(rnd, 1, F - 1), n = g * F + k;
    // nichtWert (06.12.2026, Etappe 3): Werte in der kleinen Einheit, die als Probe nicht vorkommen dürfen, z. B. [46, 72] für 4 cm 6 mm und 7 cm 2 mm
    if (p.nichtWert && art !== 'bisGross') { var vw = 0;
      while (p.nichtWert.indexOf(n) >= 0) { if (++vw > 500) throw new Error('einheiten: nichtWert schließt alles aus');
        g = ri(rnd, 1, p.maxGross || 9); k = rnd() < 0.35 && F >= 100 ? ri(rnd, 1, 9) : ri(rnd, 1, F - 1); n = g * F + k; } }
    var regel = '1 ' + G + ' = ' + F + ' ' + K;
    // bisMax (05.12.2026, Fable-Prüfung): Ziel 1 bis bisMax große Einheiten, z. B. 175 cm + __ = 2 m. Ohne bisMax wie bisher bis 1.
    // nichtStart (05.12.2026, Gegenprüfung): Startwerte, die als Aufgabe auf einem Blatt stehen, z. B. [650, 380, 925]
    if (art === 'bisGross') { var sw = p.schritt || 50, zg, T, nb, vs = 0;
      do { zg = ri(rnd, 1, p.bisMax || 1); T = zg * F; nb = ri(rnd, 1, T / sw - 1) * sw; } while (p.nichtStart && p.nichtStart.indexOf(nb) >= 0 && ++vs < 500);
      if (vs >= 500) throw new Error('bisGross: nichtStart schließt alles aus');
      return { art: 'luecken', teile: [pu(nb) + ' ' + K + ' + ', { a: String(T - nb) }, ' ' + K + ' = ' + zg + ' ' + G], tipp: regel + '. Erst bis zum nächsten Hunderter, dann weiter.',
        weg: [{ typ: 'liste', zeilen: [regel].concat(zg > 1 ? [zg + ' ' + G + ' = ' + pu(T) + ' ' + K] : []).concat([pu(nb) + ' ' + K + ' + ' + pu(T - nb) + ' ' + K + ' = ' + pu(T) + ' ' + K + ' = ' + zg + ' ' + G]) }] }; }
    if (art === 'zuKlein') return { art: 'luecken', teile: [g + ' ' + G + ' ' + k + ' ' + K + ' = ', { a: String(n) }, ' ' + K], tipp: regel,
      weg: [{ typ: 'liste', zeilen: [regel, g + ' ' + G + ' = ' + pu(g * F) + ' ' + K, pu(g * F) + ' ' + K + ' + ' + k + ' ' + K + ' = ' + pu(n) + ' ' + K] }] };
    if (art === 'zuGemischt') return { art: 'luecken', teile: [pu(n) + ' ' + K + ' = ', { a: String(g) }, ' ' + G + ' ', { a: String(k) }, ' ' + K], tipp: regel,
      weg: [{ typ: 'liste', zeilen: [regel, pu(n) + ' ' + K + ' = ' + pu(g * F) + ' ' + K + ' + ' + k + ' ' + K, pu(n) + ' ' + K + ' = ' + g + ' ' + G + ' ' + k + ' ' + K] }] };
    if (F !== 100 && F !== 1000) throw new Error('Komma nur mit Faktor 100 oder 1000');
    var st3 = F === 1000 ? 3 : 2, ks = String(k); while (ks.length < st3) ks = '0' + ks;
    var komma = g + ',' + ks, wort = st3 === 3 ? 'drei' : 'zwei';
    var wegK = ['Vor dem Komma stehen die ' + p.grossName + '.', 'Nach dem Komma stehen immer ' + wort + ' Stellen: die ' + p.kleinName + '.', g + ' ' + G + ' ' + k + ' ' + K + ' = ' + komma + ' ' + G + ' = ' + pu(n) + ' ' + K];
    if (art === 'komma') return { art: 'luecken', teile: [g + ' ' + G + ' ' + k + ' ' + K + ' = ', { a: komma }, ' ' + G], tipp: 'Nach dem Komma stehen immer ' + wort + ' Stellen.', weg: [{ typ: 'liste', zeilen: wegK }] };
    if (art === 'kommaZuKlein') return { art: 'luecken', teile: [komma + ' ' + G + ' = ', { a: String(n) }, ' ' + K], tipp: regel, weg: [{ typ: 'liste', zeilen: wegK }] };
    throw new Error('unbekannte Art: ' + art);
  }

  // zuletzt = Aufgabe von eben (nur für fragen): Dieselbe Frage kommt nie zweimal hintereinander, wenn die Liste eine andere hat (27.12.2026)
  function zufall(p, rnd, zuletzt) {
    rnd = rnd || Math.random;
    var a, b, q, i, u;
    if (p.typ === 'minus' && p.tausend) {                                       // 1000 − b, dreimal Übertrag
      for (i = 0; i < 20000; i++) { b = ri(rnd, 112, 899); if (b % 10 && !(p.nicht && b === p.nicht[1])) return { art: 'minus', a: 1000, b: b, schreiben: !!p.schreiben }; }
    }
    if (p.typ === 'minus') {
      for (i = 0; i < 20000; i++) {
        a = ri(rnd, 100, 999); b = p.stellenB === 2 ? ri(rnd, 10, 99) : ri(rnd, 100, 999);
        if (a - b < 100) continue;
        u = minus(a, b).schritte.map(function (x) { return x.ueb; });
        if (p.nullOben && Math.floor(a / 10) % 10 !== 0) continue;
        if (u[0] === p.ue[0] && u[1] === p.ue[1] && !u[2] && !(p.nicht && a === p.nicht[0] && b === p.nicht[1])) return { art: 'minus', a: a, b: b, schreiben: !!p.schreiben };
      }
      throw new Error('keine Minusaufgabe gefunden');
    }
    if (p.typ === 'div' && p.cent) {                                            // 9,36 € : 4
      for (i = 0; i < 20000; i++) {
        b = ri(rnd, 2, 9); q = ri(rnd, 21, 499); a = q * b; if (a > 9999 || q % 10 === 0 || nichtPaar(p, a, b)) continue;
        var ec = function (c) { var s = String(c); while (s.length < 3) s = '0' + s; return pu(Number(s.slice(0, -2))) + ',' + s.slice(-2); };
        return { art: 'luecken', teile: ['Rechne: ' + ec(a) + ' € : ' + b + ' = ', { a: ec(q) }, ' €'], tipp: 'Rechne in Cent: ' + ec(a) + ' € = ' + a + ' ct.',
          weg: [{ typ: 'liste', zeilen: ['In Cent umrechnen: ' + ec(a) + ' € = ' + a + ' ct', 'Mit der Ampel teilen: ' + a + ' ct : ' + b + ' = ' + q + ' ct', 'Zurück in Euro: ' + q + ' ct = ' + ec(q) + ' €'] }, { typ: 'div', a: a, b: b }] };
      }
    }
    if (p.typ === 'div') {
      for (i = 0; i < 20000; i++) {
        b = ri(rnd, 2, 9); a = ri(rnd, p.von || 100, p.bis || 999); q = Math.floor(a / b);
        if (!!(a % b) !== !!p.rest || q < 12) continue;
        if (p.null && String(q).indexOf('0') < 0) continue;
        if (nichtPaar(p, a, b)) continue;
        var t = [p.text || 'Rechne im Heft mit der Ampel: ', a + ' : ' + b + ' = ', { a: String(q) }];
        if (p.rest) t.push(' R ', { a: String(a % b) });
        return { art: 'luecken', teile: t, tipp: '1. Teilen · 2. Mal und minus · 3. Runterholen', weg: [{ typ: 'div', a: a, b: b }] };
      }
    }
    if (p.typ === 'halb') {
      for (i = 0; i < 20000; i++) {
        b = ri(rnd, 2, 9); q = ri(rnd, 12, 98); a = q * b;
        if (q % 10 === 0 || a < (p.von || 100) || a > (p.bis || 999) || nichtPaar(p, a, b)) continue;   // von/bis (06.12.2026): Bereich des Dividenden
        return { art: 'luecken', teile: ['Teile halbschriftlich: ', a + ' : ' + b + ' = ', { a: String(q) }], tipp: 'Zerlege in eine leichte Aufgabe und den Rest.', weg: [{ typ: 'halb', a: a, b: b }] };
      }
    }
    if (p.typ === 'plus') {
      // 05.12.2026 (Fable-Prüfung): summanden (Standard 2), bereich je Summand (Standard 100–899), min/max der Summe (Standard bis 999),
      // ue = ein Übertragsmuster [Einer, Zehner] oder eine Liste davon, aus der jedes passt; ohne ue ist jedes Muster recht.
      var anz = p.summanden || 2, ber = p.bereich || [100, 899], mx = p.max === undefined ? 999 : p.max, mn = p.min || 0;
      var ues = !p.ue ? null : Array.isArray(p.ue[0]) ? p.ue : [p.ue];
      for (i = 0; i < 20000; i++) {
        var zp = [], su = 0;
        for (var j = 0; j < anz; j++) { zp.push(ri(rnd, ber[0], ber[1])); su += zp[j]; }
        if (su > mx || su < mn) continue;
        u = plus(zp).schritte.map(function (x) { return x.ueb; });
        if (!ues || ues.some(function (e) { return u[0] === e[0] && u[1] === e[1]; })) return { art: 'plus', z: zp };
      }
      throw new Error('keine Plusaufgabe gefunden');
    }
    if (p.typ === 'mal' && p.zweistellig) {                                    // 176 · 23: zweistelliger Faktor
      for (i = 0; i < 20000; i++) { a = ri(rnd, 112, 987); b = ri(rnd, 12, 98); if (b % 10 === 0 || a % 10 === 0 || nichtPaar(p, a, b)) continue;
        return { art: 'luecken', teile: ['Rechne schriftlich im Heft: ' + a + ' · ' + b + ' = ', { a: String(a * b) }], tipp: 'Für jede Stelle eine Zeile. Die Null bei den Zehnern nicht vergessen. Am Ende addieren.', weg: [{ typ: 'mal', a: a, b: b }] }; }
    }
    if (p.typ === 'mal' && p.cent) {                                            // 0,79 € · 4
      for (i = 0; i < 20000; i++) { a = ri(rnd, 11, 499); b = ri(rnd, 2, 9); if (a % 10 === 0 || nichtPaar(p, a, b)) continue;
        var eu = function (c) { var s = String(c); while (s.length < 3) s = '0' + s; return pu(Number(s.slice(0, -2))) + ',' + s.slice(-2); };
        return { art: 'luecken', teile: ['Rechne: ' + eu(a) + ' € · ' + b + ' = ', { a: eu(a * b) }, ' €'], tipp: 'Rechne erst ohne Komma. Das Komma steht vor den letzten zwei Ziffern.', weg: [{ typ: 'mal', a: a, b: b, cent: true }] }; }
    }
    if (p.typ === 'mal') {
      var kz = p.nullen || 0, z1;
      for (i = 0; i < 20000; i++) {
        a = ri(rnd, 112, 987); z1 = ri(rnd, 2, 9);
        if (a % 10 === 0) continue;
        var merken = malEin(a, z1).schritte.filter(function (x) { return x.merke; }).length;
        if (p.merken !== undefined && merken !== p.merken) continue;
        if (p.max && a * z1 > p.max) continue;
        b = z1 * Math.pow(10, kz);
        if (p.nicht && p.nicht.some(function (x) { return x[0] === a && x[1] === b; })) continue;   // 05.12.2026: Planaufgaben der Woche nicht als Probe
        return { art: 'luecken', teile: ['Rechne schriftlich im Heft: ', a + ' · ' + b + ' = ', { a: String(a * b) }],
          tipp: kz ? 'Rechne erst ohne die Null' + (kz > 1 ? 'en' : '') + '. Hänge dann ' + (kz > 1 ? 'zwei Nullen' : 'die Null') + ' an.' : 'Fange rechts bei den Einern an.', weg: [{ typ: 'mal', a: a, b: b, stil: p.stil }] };
      }
      throw new Error('keine Malaufgabe gefunden');
    }
    if (p.typ === 'ueberschlag') {
      var auf = p.auf || 10, o = p.op || '+', wort = auf === 100 ? 'Hunderter' : 'Zehner';
      for (i = 0; i < 20000; i++) {
        a = ri(rnd, 112, o === '+' ? 489 : 989); b = ri(rnd, 112, o === '+' ? 489 : 989);
        if (o !== '+' && a - b < 150) continue;
        var ha = Math.floor(a / (auf / 10)) % 10, hb = Math.floor(b / (auf / 10)) % 10;
        if (ha === 5 || hb === 5 || a % auf === 0 || b % auf === 0) continue;
        var ra = Math.round(a / auf) * auf, rb = Math.round(b / auf) * auf, re = o === '+' ? ra + rb : ra - rb;
        if (re <= 0) continue;
        return { art: 'luecken', teile: ['Überschlag, runde auf ' + wort + ': ', a + ' ' + o + ' ' + b + ' ≈ ', { a: String(ra) }, ' ' + o + ' ', { a: String(rb) }, ' = ', { a: String(re) }], tipp: 'Runde jede Zahl auf ' + wort + '.',
          weg: [{ typ: 'liste', zeilen: [a + ' ≈ ' + ra, b + ' ≈ ' + rb, 'Ü: ' + ra + ' ' + o + ' ' + rb + ' = ' + re] }] };
      }
    }
    // Kopfrechnen und einfache Rechnungen. a, b, q: [von, bis, Schritt]. op: + − · :   weg: Zeilen mit {a} {b} {e} {r}
    if (p.typ === 'rechnen') {
      var op = p.op || '+', zz = function (r) { var st = r[2] || 1; return ri(rnd, Math.ceil(r[0] / st), Math.floor(r[1] / st)) * st; }, erg, rest;
      for (i = 0; i < 20000; i++) {
        rest = 0;
        if (op === ':') { b = zz(p.b); erg = zz(p.q || [2, 10]); rest = p.rest ? ri(rnd, 1, b - 1) : 0; a = erg * b + rest; }
        else { a = zz(p.a); b = zz(p.b); erg = op === '+' ? a + b : op === '−' ? a - b : a * b; }
        if (erg < (p.min === undefined ? 0 : p.min) || (p.max !== undefined && erg > p.max) || a === b) continue;
        if (p.nicht && p.nicht.some(function (x) { return x[0] === a && x[1] === b; })) continue;   // 05.12.2026: Planaufgaben der Woche nicht als Probe
        if (p.ohneZehnerzahl && a % 10 === 0) continue;                          // 27.12.2026: 60 · 9 gibt es nichts zu zerlegen
        // ohneUebergang (05.12.2026): keine Stelle geht über 9 (plus) bzw. unter 0 (minus), z. B. 257 + 30, nicht 636 + 70
        if (p.ohneUebergang && (op === '+' || op === '−')) {
          var ueb = false;
          for (var st = 1; st <= Math.max(a, b); st *= 10) { var za = Math.floor(a / st) % 10, zb = Math.floor(b / st) % 10; if (op === '+' ? za + zb > 9 : za < zb) ueb = true; }
          if (ueb) continue;
        }
        var tl = [(p.text || '') + pu(a) + ' ' + op + ' ' + pu(b) + ' = ', { a: String(erg) }];
        if (p.rest) tl.push(' R ', { a: String(rest) });
        // {zerlegung}/{teilprodukte} (05.12.2026): 134 · 2 = 100 · 2 + 30 · 2 + 4 · 2 = 200 + 60 + 8
        var stz = String(a).split('').map(function (c, k, l) { return Number(c) * Math.pow(10, l.length - 1 - k); }).filter(function (x) { return x; });
        var zerl = stz.map(function (x) { return x + ' · ' + b; }).join(' + '), tprod = stz.map(function (x) { return x * b; }).join(' + ');
        // {a0}/{e0} (27.12.2026): ohne die Nullen am Ende des Ergebnisses, 2.400 : 4 = 600 → 24 : 4 = 6
        var nullen = Math.pow(10, /0*$/.exec(String(erg))[0].length); if (!erg) nullen = 1;
        var fuell = function (s) { return s.replace(/\{a0\}/g, pu(a / nullen)).replace(/\{e0\}/g, pu(erg / nullen)).replace(/\{zerlegung\}/g, zerl).replace(/\{teilprodukte\}/g, tprod).replace(/\{a\}/g, pu(a)).replace(/\{b\}/g, pu(b)).replace(/\{e\}/g, pu(erg)).replace(/\{r\}/g, rest); };
        // wegArt (27.12.2026, HM4-13): „Zeig mir den Weg“ mit echten Schritten, danach die Zeilen aus weg (z. B. die Probe).
        // 'schriftlich' = Rechenraster (nur + und −), 'schritte' = zweite Zahl stellenweise: 25.500 + 3.000 = 28.500, dann 28.500 + 400 = 28.900
        var weg = [], plusMinus = op === '+' || op === '−';
        if (p.wegArt && !plusMinus) throw new Error('wegArt geht nur mit + und −');
        if (p.wegArt === 'schriftlich') weg.push(op === '+' ? { typ: 'rechnung', z: [a, b] } : { typ: 'minus', a: a, b: b });
        if (p.wegArt === 'schritte') {
          var stand = a, zs = String(b).split('').map(function (c, k, l) { return Number(c) * Math.pow(10, l.length - 1 - k); }).filter(function (x) { return x; });
          weg.push({ typ: 'liste', zeilen: zs.map(function (x) { var neu = op === '+' ? stand + x : stand - x, t = pu(stand) + ' ' + op + ' ' + pu(x) + ' = ' + pu(neu); stand = neu; return t; }) });
        }
        if (p.weg && p.weg.length) weg.push({ typ: 'liste', zeilen: p.weg.map(fuell) });
        return { art: 'luecken', teile: tl, tipp: p.tipp || '', weg: weg };
      }
      throw new Error('keine Rechenaufgabe gefunden');
    }
    // Halbschriftlich schrittweise: erst die Zehner, dann die Einer
    if (p.typ === 'schrittweise') {
      var so = p.op || '+';
      for (i = 0; i < 20000; i++) {
        a = ri(rnd, 120, 899); b = ri(rnd, 12, 98);
        if (b % 10 === 0) continue;
        var bz = b - b % 10, be = b % 10, zw = so === '+' ? a + bz : a - bz, e3 = so === '+' ? zw + be : zw - be;
        if (e3 < 100 || e3 > 999) continue;
        return { art: 'luecken', teile: ['Rechne schrittweise im Heft: ' + a + ' ' + so + ' ' + b + ' = ', { a: String(e3) }], tipp: 'Erst die Zehner, dann die Einer.',
          weg: [{ typ: 'liste', zeilen: ['Erst die Zehner: ' + a + ' ' + so + ' ' + bz + ' = ' + zw, 'Dann die Einer: ' + zw + ' ' + so + ' ' + be + ' = ' + e3, 'Ergebnis: ' + a + ' ' + so + ' ' + b + ' = ' + e3] }] };
      }
    }
    // Fehlende Ziffer in der ersten Zahl (schriftlich plus oder minus)
    if (p.typ === 'luecke') {
      var lop = p.op || '+';
      for (i = 0; i < 20000; i++) {
        a = ri(rnd, 100, 999); b = ri(rnd, 100, 999);
        var le = lop === '−' ? a - b : a + b;
        if (le < 100 || le > 999) continue;
        var lst = ri(rnd, 0, 2), las = String(a).split(''); las[2 - lst] = '□';
        return { art: 'luecken', teile: ['Welche Ziffer fehlt? ' + las.join('') + ' ' + lop + ' ' + b + ' = ' + le + '. Die Ziffer heißt ', { a: String(stelle(a, lst)) }],
          tipp: lop === '−' ? 'Die Plusaufgabe hilft dir: unten plus Ergebnis gleich oben.' : 'Rechne Spalte für Spalte von unten nach oben und achte auf den Übertrag.',
          weg: [lop === '−' ? { typ: 'minus', a: a, b: b } : { typ: 'rechnung', z: [a, b] }] };
      }
    }
    // Quersumme und Teilbarkeit durch 3 oder 9
    if (p.typ === 'quersumme') {
      a = ri(rnd, 102, 9999); var qs = String(a).split('').reduce(function (x, y) { return x + Number(y); }, 0), tz = p.durch || wahl(rnd, [3, 9]);
      return { art: 'luecken', teile: ['Die Quersumme von ' + pu(a) + ' ist ', { a: String(qs) }, '. Ist ' + pu(a) + ' durch ' + tz + ' teilbar? Schreibe ja oder nein: ', { a: qs % tz ? 'nein' : 'ja' }],
        tipp: 'Addiere alle Ziffern. Ist die Quersumme durch ' + tz + ' teilbar, ist es auch die Zahl.',
        weg: [{ typ: 'liste', zeilen: [String(a).split('').join(' + ') + ' = ' + qs, qs % tz ? qs + ' ist nicht durch ' + tz + ' teilbar. Also ist ' + pu(a) + ' nicht durch ' + tz + ' teilbar.' : qs + ' ist durch ' + tz + ' teilbar. Also ist auch ' + pu(a) + ' durch ' + tz + ' teilbar.'] }] };
    }
    // Probe zur Minusaufgabe: Stimmt das Ergebnis?
    if (p.typ === 'minusprobe') {
      for (i = 0; i < 20000; i++) {
        a = ri(rnd, 300, 999); b = ri(rnd, 112, a - 100);
        var c = a - b; if (rnd() < 0.5) c += wahl(rnd, [10, -10, 100, -100]);
        if (c < 10 || c > 999) continue;
        var ok2 = b + c === a;
        return { art: 'luecken', teile: ['Stimmt ' + a + ' − ' + b + ' = ' + c + '? Rechne die Probe: ' + b + ' + ' + c + ' = ', { a: String(b + c) }, '. Stimmt die Aufgabe? Schreibe ja oder nein: ', { a: ok2 ? 'ja' : 'nein' }],
          tipp: 'Probe: unten plus Ergebnis gleich oben.',
          weg: [{ typ: 'liste', zeilen: [b + ' + ' + c + ' = ' + (b + c), ok2 ? 'Das ist die obere Zahl. Die Aufgabe stimmt.' : 'Das ist nicht ' + a + '. Die Aufgabe ist falsch. Richtig ist ' + a + ' − ' + b + ' = ' + (a - b) + '.'] }] };
      }
    }
    // Zeitspanne zwischen zwei Uhrzeiten (über die volle Stunde springen)
    if (p.typ === 'zeitspanne') {
      var s0 = ri(rnd, 7, 16) * 60 + ri(rnd, 1, 11) * 5, d = ri(rnd, 13, 34) * 5, e0 = s0 + d, voll = Math.ceil(s0 / 60) * 60;
      var uz = function (m) { return Math.floor(m / 60) + ':' + zwei(m % 60); }, hz = Math.floor((e0 - voll) / 60), rz = e0 - voll - hz * 60;
      var zl = ['Bis zur vollen Stunde: ' + uz(s0) + ' Uhr → ' + uz(voll) + ' Uhr = ' + (voll - s0) + ' min'];
      if (hz) zl.push('Dann: ' + uz(voll) + ' Uhr → ' + uz(voll + hz * 60) + ' Uhr = ' + hz + ' h');
      if (rz) zl.push('Dann: ' + uz(voll + hz * 60) + ' Uhr → ' + uz(e0) + ' Uhr = ' + rz + ' min');
      zl.push('Zusammen: ' + Math.floor(d / 60) + ' h ' + (d % 60) + ' min');
      return { art: 'luecken', teile: ['Von ' + uz(s0) + ' Uhr bis ' + uz(e0) + ' Uhr sind es ', { a: String(Math.floor(d / 60)) }, ' h ', { a: String(d % 60) }, ' min.'],
        tipp: 'Springe zuerst bis zur vollen Stunde.', weg: [{ typ: 'liste', zeilen: zl }] };
    }
    // Uhrzeit am Nachmittag oder Abend in der 24-Stunden-Schreibweise
    if (p.typ === 'uhr24') {
      var hh = ri(rnd, 1, 11), mm = ri(rnd, 0, 11) * 5;
      return { art: 'luecken', teile: [hh + ':' + zwei(mm) + ' Uhr ' + (hh >= 6 ? 'am Abend' : 'am Nachmittag') + ' = ', { a: (hh + 12) + ':' + zwei(mm) }, ' Uhr'],
        tipp: 'Am Nachmittag und am Abend rechne ich 12 Stunden dazu.', weg: [{ typ: 'liste', zeilen: [hh + ' + 12 = ' + (hh + 12), hh + ':' + zwei(mm) + ' Uhr ' + (hh >= 6 ? 'am Abend' : 'am Nachmittag') + ' = ' + (hh + 12) + ':' + zwei(mm) + ' Uhr'] }] };
    }
    if (p.typ === 'malprobe') {
      for (i = 0; i < 20000; i++) {
        b = ri(rnd, 2, 9); q = ri(rnd, 102, Math.floor(999 / b)); a = q * b;
        if (nichtPaar(p, a, b)) continue;
        return { art: 'luecken', teile: ['Stimmt ' + a + ' : ' + b + ' = ' + q + '? Prüfe mit der Malaufgabe: ', q + ' · ' + b + ' = ', { a: String(a) }], tipp: 'Rechne Ergebnis mal ' + b + '.',
          weg: [{ typ: 'liste', zeilen: [q + ' · ' + b + ' = ' + a, 'Das ist die Zahl vom Anfang. Also stimmt ' + a + ' : ' + b + ' = ' + q + '.'] }] };
      }
      throw new Error('keine Malprobe gefunden');
    }
    if (p.typ === 'einheiten') return einheiten(p, rnd);
    if (p.typ === 'fragen') {
      var eben = zuletzt ? JSON.stringify(zuletzt.teile) : '', andere = p.liste.filter(function (x) { return JSON.stringify(x.teile) !== eben; });
      var f = wahl(rnd, andere.length ? andere : p.liste); return { art: 'luecken', teile: f.teile, tipp: f.tipp || '', weg: f.weg ? [{ typ: 'liste', zeilen: f.weg }] : [], r: f.r };
    }
    throw new Error('unbekannte Probe: ' + p.typ);
  }

  // ---------- Prüfen ----------
  function norm(s) {
    s = String(s == null ? '' : s).trim().replace(/\s+/g, '').toLowerCase();
    if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');                // 26.010 → 26010 (Tausenderpunkt)
    s = s.replace(/\./g, ',');
    var km = /^(\d+),(\d*)$/.exec(s);                                             // Kommazahl nach dem Wert: 4,500 = 4,50 = 4,5; 4,0 = 4 (Fable-Prüfung K4, 06.12.2026)
    if (km) { var nk = km[2].replace(/0+$/, ''); return String(Number(km[1])) + (nk ? ',' + nk : ''); }
    return /^\d+$/.test(s) ? String(Number(s)) : s;
  }
  // Wort-Antworten wie Endungen und Vorsilben (27.12.2026): „-er“, „–er“ und „ver-“ gelten wie „er“ und „ver“.
  // Nur wenn die Antwort Buchstaben und keine Ziffern hat. In Mathe zählt jedes Minuszeichen weiter.
  function ohneStrich(s, soll) { return /[a-zäöüß]/i.test(soll) && !/\d/.test(soll) ? s.replace(/^[\s\-\u2010-\u2015\u2212]+|[\s\-\u2010-\u2015\u2212]+$/g, '') : s; }
  // s = Ergebnisziffern von links, so breit wie das Ergebnis
  function pruefePlus(z, s) {
    var r = plus(z), n = r.stellen, soll = String(r.erg).split(''), st, i;
    for (st = 0; st < n; st++) {
      i = n - 1 - st;
      if ((s[i] || '') !== soll[i]) {
        var sch = r.schritte[Math.min(st, r.schritte.length - 1)], vorher = st > 0 && r.schritte[st - 1] && r.schritte[st - 1].ueb;
        return { ok: false, falsch: ['s' + i], text: 'Schau dir die ' + NAMEN[st] + ' noch einmal an.' + (sch.ueb && st < r.schritte.length ? ' Tipp: Schreibe den Übertrag auf.' : vorher ? ' Tipp: Denk an die kleine 1.' : '') };
      }
    }
    return { ok: true, falsch: [], text: 'Richtig! Jetzt schaffst du die Aufgabe in deinem Plan.' };
  }
  function pruefeLuecken(aufgabe, eingaben) {
    var soll = aufgabe.teile.filter(function (t) { return typeof t === 'object'; }), falsch = [], nurGross = true;
    soll.forEach(function (t, i) {
      var ein = ohneStrich(String(eingaben[i] == null ? '' : eingaben[i]), t.a), a = ohneStrich(t.a, t.a);
      if (t.exakt) {   // Deutsch: Groß- und Kleinschreibung zählt
        var e = ein.trim().replace(/\s+/g, ' ');
        if (e !== a) { falsch.push(i); if (e.toLowerCase() !== a.toLowerCase()) nurGross = false; }
        return;
      }
      if (/:/.test(t.a)) ein = ein.replace(/[.,]/g, ':');                       // 14.30 oder 14,30 gilt als 14:30
      if (norm(ein) !== norm(a)) { falsch.push(i); nurGross = false; }
    });
    // Nur Groß- und Kleinschreibung falsch (Ingo, 30.11.2026): eigene Meldung statt Sach-Tipp
    if (falsch.length && nurGross) return { ok: false, falsch: falsch, text: 'Fast! Achte auf Groß- und Kleinschreibung.' };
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
      if (soll[i] === '' && ein.s[i] === '0') continue;                          // 27.12.2026 (HM3-15): 1000 − 368, eine 0 ganz vorn ist nicht falsch
      if ((ein.s[i] || '') !== soll[i]) {
        var s = r.schritte[st], vorher = st > 0 && r.schritte[st - 1].ueb;
        return { ok: false, falsch: ['s' + i], text: 'Schau dir die ' + NAMEN[st] + ' noch einmal an.' + (s.ueb ? ' Tipp: Oben 10 dazu, unten 1 mehr.' : vorher ? ' Tipp: Denk an die kleine 1.' : '') };
      }
    }
    return { ok: true, falsch: [], text: 'Richtig! Jetzt schaffst du die Aufgabe in deinem Plan.' };
  }

  var API = { NAMEN: NAMEN, KURZ: KURZ, pu: pu, minus: minus, plus: plus, malEin: malEin, mal: mal, div: div, halb: halb, zufall: zufall, norm: norm, pruefeLuecken: pruefeLuecken, pruefeMinus: pruefeMinus, pruefePlus: pruefePlus };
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
  // Bild aus assets/bilder/. Erscheint mit einem Schritt, darunter optional eine Bildunterschrift.
  BAU.bild = function (bs) {
    var fig = h('figure', { klasse: 'b-bild zu' }, h('img', { src: '../assets/bilder/' + bs.datei, alt: bs.alt, loading: 'lazy' }), bs.unter ? h('figcaption', { text: bs.unter }) : null);
    return { el: fig, schritte: [function () { zeig(fig); }] };
  };
  BAU.frage = function (bs) {
    var box = h('div', { klasse: 'b-frage' });
    [].concat(bs.text).forEach(function (z) { box.appendChild(h('p', { klasse: 'gross', text: z })); });
    if (bs.hinweis) box.appendChild(h('p', { klasse: 'hinweis', text: bs.hinweis }));
    var l = h('p', { klasse: 'loesung zu', text: bs.loesung }); box.appendChild(l);
    // zwei Schritte (06.12.2026): erst Frage und Hinweis zeigen, dann mit dem nächsten Klick die Lösung
    return { el: box, schritte: [function () {}, function () { zeig(l); }] };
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
    var kopf = KURZ.slice(0, n).reverse();
    function zeile(kl, vorn, inhalt) {
      g.appendChild(h('div', { klasse: 'rand ' + kl, text: vorn }));
      inhalt.forEach(function (t, i) { var d = h('div', { klasse: kl, 'data-z': i }); if (typeof t === 'string') d.textContent = t; else d.appendChild(t); g.appendChild(d); });
    }
    function feld(id, i) { return h('input', { inputmode: 'numeric', maxlength: 1, autocomplete: 'off', 'aria-label': (id === 'b' ? 'untere Zahl' : 'Ergebnis') + ', ' + NAMEN[n - 1 - i], 'data-f': id + i }); }
    var idx = z(a).map(function (_, i) { return i; });
    zeile('kopf', '', kopf);   // ohne kleine rote 10 über dem Minuenden, wie auf den Folien (Ingo, 24.12.2026)
    zeile('za', '', z(a));
    zeile('zb' + (eingabe && eingabe.b ? ' ein' : ''), '–', eingabe && eingabe.b ? idx.map(function (i) { return feld('b', i); }) : z(b));
    zeile('klein zue strich', '', z(''));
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
    r.schritte.forEach(function (s, nr) { schritte.push(function () {
      aus(); ['za', 'zb', 'zs'].forEach(function (k) { g.zelle(k, s.i).classList.add('aktiv'); });
      g.zelle('zs', s.i).textContent = s.ziffer;
      if (s.ueb) g.zelle('zue', s.i + 1).textContent = '1';
      sag(bs.schritte && bs.schritte[nr] ? bs.schritte[nr] : s.text);   // eigene Sprechweise der Folie (z. B. Klasse 4)
    }); });
    (bs.schritte_plus || []).forEach(function (t) { schritte.push(function () { aus(); sag(t); }); });
    return { el: h('div', {}, h('p', { text: 'Wir rechnen ' + pu(bs.a) + ' − ' + pu(bs.b) + '.' }), box), schritte: schritte };
  };
  // Rechenraster Plus: Summanden, Übertragzeile, Ergebnis. eingabe = true: Ergebnisfelder zum Eintippen
  function plusRaster(z, eingabe) {
    var r = plus(z), n = Math.max(3, r.stellen), g = h('div', { klasse: 'raster', style: 'grid-template-columns:44px repeat(' + n + ',64px)' });
    var zf = function (x) { var t = x === '' ? '' : String(x); while (t.length < n) t = ' ' + t; return t.split('').map(function (c) { return c.trim(); }); };
    function zeile(kl, vorn, inhalt) {
      g.appendChild(h('div', { klasse: 'rand ' + kl, text: vorn }));
      inhalt.forEach(function (t, i) { var d = h('div', { klasse: kl, 'data-z': i }); if (typeof t === 'string') d.textContent = t; else d.appendChild(t); g.appendChild(d); });
    }
    zeile('kopf', '', KURZ.slice(0, n).reverse());
    z.forEach(function (x, i) { zeile('za', i === z.length - 1 ? '+' : '', zf(x)); });
    zeile('klein zue strich', '', zf(''));
    zeile('zs' + (eingabe ? ' ein' : ''), '', eingabe ? zf('').map(function (_, i) { return i < n - r.stellen ? '' : h('input', { inputmode: 'numeric', maxlength: 1, autocomplete: 'off', 'aria-label': 'Ergebnis, ' + NAMEN[n - 1 - i], 'data-f': 's' + (i - (n - r.stellen)) }); }) : zf(''));
    g.zelle = function (kl, vonRechts) { return g.querySelector('.' + kl + '[data-z="' + (n - 1 - vonRechts) + '"]'); };
    g.spalte = function (vonRechts) { return g.querySelectorAll('.za[data-z="' + (n - 1 - vonRechts) + '"], .zs[data-z="' + (n - 1 - vonRechts) + '"]'); };
    g.stellen = r.stellen;
    return g;
  }
  BAU.rechnung = function (bs) {
    var r = plus(bs.z), g = plusRaster(bs.z, false), ol = h('ol', { klasse: 'sprich' }), schritte = [];
    function sag(t) { ol.querySelectorAll('.neu').forEach(function (e) { e.classList.remove('neu'); }); ol.appendChild(h('li', { klasse: 'neu', text: t })); }
    function aus() { g.querySelectorAll('.aktiv').forEach(function (e) { e.classList.remove('aktiv'); }); }
    r.schritte.forEach(function (s, nr) { schritte.push(function () {
      aus(); g.spalte(s.i).forEach(function (e) { e.classList.add('aktiv'); });
      s.schreibe.split('').reverse().forEach(function (c, j) { g.zelle('zs', s.i + j).textContent = c; });
      if (s.ueb) g.zelle('zue', s.i + 1).textContent = String(s.ueb);
      // 28.11.2026: Die letzte Spalte schreibt beide Ziffern auf einmal (98763 + 45678). Der Übertrag in die neue Stelle
      // gehört trotzdem ins Raster, wie auf dem Lösungsblatt und auf der Erklärkarte.
      if (nr === r.schritte.length - 1 && s.schreibe.length > 1) { var zu = g.zelle('zue', s.i + 1); if (zu) zu.textContent = s.schreibe.slice(0, -1); }
      sag(bs.schritte && bs.schritte[nr] ? bs.schritte[nr] : s.text);
    }); });
    (bs.schritte || []).slice(r.schritte.length).concat(bs.schritte_plus || []).forEach(function (t) { schritte.push(function () { aus(); sag(t); }); });
    return { el: h('div', {}, h('p', { text: 'Wir rechnen ' + bs.z.map(pu).join(' + ') + '.' }), h('div', { klasse: 'reihe' }, g, ol)), schritte: schritte };
  };
  BAU.mal = function (bs) {
    var a = bs.a, b = bs.b || bs.f, m = mal(a, b), erg = m.erg;
    if (bs.cent) {
      var eur = function (c) { var s = String(c); while (s.length < 3) s = '0' + s; return pu(Number(s.slice(0, -2))) + ',' + s.slice(-2) + ' €'; };
      return BAU.liste({ zeilen: ['Ich rechne zuerst ohne Komma: ' + pu(a) + ' · ' + b + ' = ' + pu(erg) + '.', 'Das Komma steht vor den letzten zwei Ziffern.', 'Ich schreibe das € dazu: ' + eur(a) + ' · ' + b + ' = ' + eur(erg) + '.'] });
    }
    var top = (String(a) + '·' + String(b)).split(''), einzeln = m.teile.length === 1, n = Math.max(top.length, String(erg).length);
    var reihen = ['top'].concat(einzeln ? [] : m.teile.map(function (_, i) { return 't' + i; }), ['merk', 'erg']);
    var g = h('div', { klasse: 'raster div', style: 'grid-template-columns:repeat(' + n + ',48px)' }), zellen = {};
    reihen.forEach(function (rk, ri2) { for (var c = 0; c < n; c++) {
      var d = h('div', { klasse: rk === 'merk' ? 'klein' : '' }); zellen[rk + '/' + c] = d; g.appendChild(d);
      if (rk === 'top' || (!einzeln && ri2 === reihen.length - 3)) d.classList.add('strich');
    } });
    function setz(rk, vonRechts, t, farbe) { var d = zellen[rk + '/' + (n - 1 - vonRechts)]; d.textContent = t; d.classList.add(farbe, 'neu'); }
    top.forEach(function (c, i) { zellen['top/' + (n - top.length + i)].textContent = c; });
    var ol = h('ol', { klasse: 'sprich' }), schritte = [];
    function sag(t) { g.querySelectorAll('.neu').forEach(function (e) { e.classList.remove('neu'); }); ol.querySelectorAll('.neu').forEach(function (e) { e.classList.remove('neu'); }); ol.appendChild(h('li', { klasse: 'neu', text: t })); }
    if (einzeln) {
      var z1 = m.teile[0].z, kz = m.teile[0].k, r = malEin(a, z1, bs.stil);
      r.schritte.forEach(function (s, nr) { schritte.push(function () {
        sag((kz && nr === 0 ? 'Erst mal ' + z1 + ': ' : '') + s.text);
        s.schreibe.split('').reverse().forEach(function (c, j) { setz('erg', s.i + kz + j, c, 'gruen'); });
        if (s.merke) setz('merk', s.i + kz + 1, String(s.merke), 'rot');
      }); });
      if (kz) schritte.push(function () { sag('Dann mal ' + pu(Math.pow(10, kz)) + ': Ich hänge ' + (kz === 1 ? 'die Null' : 'zwei Nullen') + ' an.'); for (var j = 0; j < kz; j++) setz('erg', j, '0', 'gruen'); });
    } else {
      m.teile.forEach(function (t, i) { schritte.push(function () {
        sag(pu(a) + ' · ' + pu(t.z * Math.pow(10, t.k)) + ' = ' + pu(t.wert));
        String(t.wert).split('').reverse().forEach(function (c, j) { setz('t' + i, j, c, 'gruen'); });
      }); });
      schritte.push(function () {
        sag('Zusammen: ' + pu(erg));
        String(erg).split('').reverse().forEach(function (c, j) { setz('erg', j, c, 'gruen'); });
        m.uebertraege.forEach(function (u, i) { if (u && i + 1 < n) setz('merk', i + 1, String(u), 'rot'); });
      });
    }
    (bs.schritte_plus || []).forEach(function (t) { schritte.push(function () { sag(t); }); });
    return { el: h('div', {}, h('p', { text: 'Wir rechnen ' + pu(a) + ' · ' + pu(b) + '.' }), h('div', { klasse: 'reihe' }, g, ol)), schritte: schritte };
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
        if (letzte && bs.probe !== false) ol.appendChild(h('li', { klasse: 'probe', text: 'Probe: ' + pu(r.q) + ' · ' + bs.b + (r.r ? ' + ' + r.r : '') + ' = ' + pu(bs.a) }));
      });
      row += 2;
    });
    var ampel = h('p', { klasse: 'ampel' }, h('span', { klasse: 'gruen', text: '1. Teilen' }), ' · ', h('span', { klasse: 'orange', text: '2. Mal und minus' }), ' · ', h('span', { klasse: 'rot', text: '3. Runterholen' }));
    var ue = bs.ue ? h('p', { klasse: 'merk', text: 'Erst der Überschlag: ' + bs.ue }) : null;
    return { el: h('div', {}, h('p', { text: 'Wir rechnen ' + pu(bs.a) + ' : ' + bs.b + '.' }), ue, ampel, h('div', { klasse: 'reihe' }, g, ol)), schritte: schritte };
  };

  // ---------- Erklärung eines Themas: alle Bausteine, Schritt für Schritt ----------
  var thema, schritte, pos, probe, versuche, probeFeld;
  function erklaere(bausteine, merk) {
    var ziel = $('erklaerung'); ziel.innerHTML = ''; schritte = []; pos = 0;
    bausteine.forEach(function (bs, nr) {
      var b = BAU[bs.typ](bs), wrap = h('div', { klasse: 'baustein' + (nr ? ' zu' : '') });
      if (bs.titel) wrap.appendChild(h('h4', { text: bs.titel }));
      wrap.appendChild(b.el); ziel.appendChild(wrap);
      // Baustein ohne eigene Schritte (z. B. tabelle mit fest = alle Zeilen): ein Schritt, der nur ihn zeigt (06.12.2026)
      (b.schritte.length ? b.schritte : [function () {}]).forEach(function (f, i) { schritte.push(function () { if (i === 0) wrap.classList.remove('zu'); f(); if (i === 0 && nr) wrap.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }); });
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
  // Antwort ist nur <, = oder > (27.12.2026): drei Tasten zum Antippen, auf der iPad-Tastatur liegen die Zeichen erst auf der dritten Ebene
  function zeichenTasten(feld) {
    var box = h('div', { klasse: 'knoepfe zeichen', role: 'group', 'aria-label': 'Tippe das Zeichen an' });
    [['<', 'kleiner als'], ['=', 'gleich'], ['>', 'größer als']].forEach(function (z) {
      var b = h('button', { klasse: 'zweit', type: 'button', 'aria-label': z[1], text: z[0] });
      b.onclick = function () { feld.value = z[0]; feld.classList.remove('falsch'); };
      box.appendChild(b);
    });
    return box;
  }
  function neueProbe() {
    var ziel = $('probeAufgabe'); ziel.innerHTML = ''; versuche = 0;
    $('meldung').textContent = ''; $('meldung').className = ''; $('weg').hidden = true;
    probe = zufall(thema.probe, null, probe);
    if (probe.art === 'minus') {
      ziel.appendChild(h('p', { text: 'Rechne: ' + probe.a + ' − ' + probe.b + (probe.schreiben ? '. Schreibe die zweite Zahl selbst darunter.' : '') }));
      probeFeld = minusRaster(probe.a, probe.b, { b: probe.schreiben }); ziel.appendChild(probeFeld);
    } else if (probe.art === 'plus') {
      ziel.appendChild(h('p', { text: 'Rechne: ' + probe.z.join(' + ') }));
      probeFeld = plusRaster(probe.z, true); ziel.appendChild(probeFeld);
    } else {
      var p = h('p', { klasse: 'luecken' }), nr = 0, zeichen = [];
      probe.teile.forEach(function (t) {
        if (typeof t === 'string') p.appendChild(h('span', { text: t }));
        else if (/^\d+$/.test(t.a)) p.appendChild(h('input', { inputmode: 'numeric', autocomplete: 'off', size: Math.max(3, t.a.length + 1), 'aria-label': 'Antwort ' + (++nr), 'data-l': nr - 1 }));
        else if (/^[<=>]$/.test(t.a)) { var zf = h('input', { inputmode: 'none', autocomplete: 'off', maxlength: 1, size: 3, 'aria-label': 'Antwort ' + (++nr), 'data-l': nr - 1 }); p.appendChild(zf); zeichen.push(zf); }
        // Wörter (Deutsch, 29.11.2026): keine Autokorrektur und keine automatische Großschreibung, sonst schreibt das iPad die Antwort für das Kind
        else p.appendChild(h('input', { inputmode: 'text', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', size: Math.max(3, t.a.length + 1), 'aria-label': 'Antwort ' + (++nr), 'data-l': nr - 1 }));
      });
      ziel.appendChild(p); probeFeld = p;
      zeichen.forEach(function (f) { ziel.appendChild(zeichenTasten(f)); });
    }
  }
  function pruefen() {
    var e, lies;
    probeFeld.querySelectorAll('.falsch').forEach(function (x) { x.classList.remove('falsch'); });
    if (probe.art === 'minus') {
      lies = function (k) { var l = []; for (var i = 0; i < probeFeld.stellen; i++) { var f = probeFeld.querySelector('[data-f="' + k + i + '"]'); l.push(f ? f.value.trim() : ''); } return l; };
      e = pruefeMinus(probe.a, probe.b, probe.schreiben, { b: probe.schreiben ? lies('b') : null, s: lies('s') });
      e.falsch.forEach(function (id) { probeFeld.querySelector('[data-f="' + id + '"]').parentElement.classList.add('falsch'); });
    } else if (probe.art === 'plus') {
      var sp = []; for (var i2 = 0; i2 < probeFeld.stellen; i2++) sp.push(probeFeld.querySelector('[data-f="s' + i2 + '"]').value.trim());
      e = pruefePlus(probe.z, sp);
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
    var bausteine = probe.art === 'minus' ? [{ typ: 'minus', a: probe.a, b: probe.b, schreiben: probe.schreiben }] : probe.art === 'plus' ? [{ typ: 'rechnung', z: probe.z }] : probe.weg;
    if (!bausteine || !bausteine.length) {                                     // kein eigener Weg: Tipp und richtige Lösung zeigen
      var loes = probe.teile.map(function (t) { return typeof t === 'string' ? t : t.a; }).join('');
      bausteine = [{ typ: 'liste', zeilen: (probe.tipp ? ['Tipp: ' + probe.tipp] : []).concat(['So ist es richtig: ' + loes]) }];
    }
    $('titel').textContent = 'So geht deine Aufgabe';
    erklaere(bausteine, ''); $('titel').scrollIntoView({ behavior: 'smooth' });
  }

  // ---------- Film zum Thema (23.12.2026): kommt zur Erklärung dazu, ersetzt sie nie ----------
  // Lädt erst, wenn das Kind auf Abspielen tippt (preload=none), und hält an, sobald ein anderes Thema aufgeht.
  // Ein Thema kann einen Film haben oder eine Liste mit zwei Filmen (24.12.2026).
  function filmZeigen(f) {
    var L = !f ? [] : f.length === undefined ? [f] : f;
    filmKarte('', L[0]); filmKarte('2', L[1]);
  }
  function filmKarte(nr, f) {
    var v = $('filmBild' + nr), k = $('filmKnopf' + nr), w = $('filmBild' + (nr ? '' : '2')); if (!v) return;
    if (v.pause) v.pause();
    $('film' + nr).hidden = !f; if (!f) return;
    var pfad = '../assets/filme/' + f.datei;
    if (v.getAttribute('src') !== pfad + '.mp4') { v.setAttribute('poster', pfad + '.jpg'); v.setAttribute('src', pfad + '.mp4'); }
    v.setAttribute('aria-label', 'Film: ' + f.titel);
    $('filmText' + nr).textContent = '„' + f.titel + '“, ' + f.dauer + '. Setz Kopfhörer auf.';
    k.textContent = 'Film abspielen';
    v.onplay = function () { k.textContent = 'Anhalten'; if (w && w.pause) w.pause(); }; v.onpause = function () { k.textContent = 'Film abspielen'; };
    k.onclick = function () { if (v.paused) v.play(); else v.pause(); };
  }

  // ---------- Themen und Nummern ----------
  function oeffne(key, ueberschrift) {
    thema = W.themen[key];
    var verweis = !!thema.verweis;
    filmZeigen(verweis ? null : thema.film);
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
  $('kopfUnter').textContent = (W.fach || 'Mathe') + ' · Klasse ' + W.klasse + ' · Woche ' + W.woche;
  // Nummern-Knöpfe. zuordnung = Plan-Nummer -> Thema
  function baueNummern(zuordnung) {
    filmZeigen(null);
    $('nummern').innerHTML = ''; $('verweis').hidden = true; $('thema').hidden = true;
    Object.keys(zuordnung).forEach(function (nr) {
      var b = h('button', { 'aria-pressed': 'false', 'aria-label': 'Aufgabe ' + nr, text: nr });
      b.onclick = function () {
        document.querySelectorAll('#nummern button').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', 'true');
        var key = zuordnung[nr]; oeffne(key, 'Aufgabe ' + nr + ': ' + W.themen[key].titel);
        (W.themen[key].verweis ? $('verweis') : $('thema')).scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
      $('nummern').appendChild(b);
    });
  }
  // Wochen mit eigenen Blättern je Figur (seit 04.12.2026): W.figuren = {delfin:{'7':'F'}, seestern:{'7':'E'}}.
  // Das Kind tippt zuerst auf die Figur seines Plans, dann gelten für diese Figur die abweichenden Nummern.
  // null blendet eine Nummer für diese Figur aus (05.12.2026): Bei ihr ist das eine Wahlaufgabe, z. B. {seestern:{'8':null,'9':null}}.
  if (W.figuren) {
    var FIGNAMEN = { delfin: 'Delfin', seepferdchen: 'Seepferdchen', seestern: 'Seestern' };   // nicht NAMEN: das sind die Stellennamen oben
    var frage = document.querySelector('main .frage'), nav = h('nav', { id: 'figuren', 'aria-label': 'Figur auf deinem Wochenplan' });
    var vor = h('p', { klasse: 'frage', text: 'Welche Figur ist oben auf deinem Wochenplan? Tippe sie an.' });
    frage.parentNode.insertBefore(vor, frage); frage.parentNode.insertBefore(nav, frage);
    frage.hidden = true; $('nummern').hidden = true;
    Object.keys(FIGNAMEN).forEach(function (f) {
      var b = h('button', { 'aria-pressed': 'false', 'aria-label': FIGNAMEN[f] });
      b.appendChild(h('img', { src: '../assets/bilder/figur-' + f + '.png', alt: '' }));
      b.onclick = function () {
        nav.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', 'true');
        var z = {}, eigen = W.figuren[f] || {};
        Object.keys(W.aufgaben).forEach(function (nr) { if (eigen[nr] === null) return; z[nr] = eigen[nr] || W.aufgaben[nr]; });
        frage.hidden = false; $('nummern').hidden = false; baueNummern(z);
        frage.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
      nav.appendChild(b);
    });
  } else baueNummern(W.aufgaben);
  $('weiter').onclick = weiter;
  $('vonvorn').onclick = function () { erklaere(thema.bausteine, thema.merk); };
  $('pruefen').onclick = pruefen;
  $('neu').onclick = neueProbe;
  $('weg').onclick = zeigWeg;
})(typeof window !== 'undefined' ? window : globalThis);
