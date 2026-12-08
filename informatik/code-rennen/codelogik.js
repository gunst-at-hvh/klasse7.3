/* Code-Rennen – reine Spiellogik (ohne Browser-Abhängigkeit, auch in Node testbar) */
(function(root, factory){
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CodeLogik = factory();
})(typeof self !== 'undefined' ? self : this, function(){

  /* ---------- Wortpool (nur A–Z, keine Umlaute: ASCII!) ---------- */
  const THEMES = {
    computer: ('PC IT OS ID IP UI ' +
      'BIT RAM ROM USB LAN CPU URL APP WEB PIN NET LOG ZIP PDF TOR GPU SSD HDD DNS ' +
      'BYTE MAUS CHIP CODE LINK MAIL WLAN BLOG CHAT SPAM NETZ TEXT ICON MENU BILD KERN BOOT DISK HOST PORT ' +
      'ASCII DATEN VIRUS TASTE MODEM CLOUD KABEL ROBOT LOGIN EMAIL PIXEL KLICK BLOCK DRUCK SOUND VIDEO KOPIE ' +
      'LAPTOP ROUTER SERVER SIGNAL SCREEN BINAER SYSTEM TABLET HACKER CURSOR SENDEN ORDNER STREAM UPLOAD PLAYER ' +
      'BROWSER MONITOR DRUCKER TREIBER FENSTER SCANNER MAILBOX ADRESSE EMPFANG DIGITAL PROZESS DATEIEN ' +
      'SPEICHER SCHALTER INTERNET PASSWORT PROGRAMM NETZWERK TASTATUR FIREWALL DOWNLOAD SOFTWARE HARDWARE NOTEBOOK').split(' '),
    schule: ('JA ZU DA WO SO ES IM ' +
      'BUS EIS TEE ZOO OMA OPA KUH SEE MAI TAG ' +
      'HEFT BUCH ZEIT WAND BANK NOTE HAUS BALL TURM WALD ' +
      'PAUSE MATHE TAFEL STIFT SPORT MUSIK PIZZA KEBAB HANDY TIGER TISCH FISCH BLUME APFEL NUDEL RADIO ' +
      'SCHULE KLASSE LEHRER BERLIN FERIEN TASCHE FREUND DELFIN PAPIER KREIDE BANANE KUCHEN LINEAL TREPPE ' +
      'PINGUIN ELEFANT GITARRE NACHBAR KLINGEL FAMILIE SONNTAG ' +
      'KROKODIL RUCKSACK FREIZEIT SCHULHOF GESCHENK HAUSTIER FREUNDIN').split(' ')
  };
  const THEME_NAMES = {mix: 'Alles gemischt', computer: 'Computer & Netz', schule: 'Schule & Alltag'};

  /* ---------- Hinweis-Bausteine (Chat) ---------- */
  const HINTS = {
    decode: [
      'Welche Schalter stehen auf I? Nur die zählen.',
      'Schau auf die Zahlen über den Schaltern (128, 64, 32 …).',
      'Die 64 gehört immer dazu, die ist fest.',
      'Zähle die Stellenwerte der I-Schalter zusammen.',
      'Danach suchst du die Zahl in der ASCII-Tabelle.',
      'Du schaffst das! 💪'
    ],
    send: [
      'Such den Buchstaben in der ASCII-Tabelle, daneben steht die Zahl.',
      'Fang bei der größten Spalte an, die noch in die Zahl passt.',
      'Rechne: Zahl minus 64, dann die Rest-Spalten.',
      'Die Live-Summe zeigt dir, wie weit du schon bist.',
      'Fast! Schau, welcher Schalter noch falsch steht.',
      'Du schaffst das! 💪'
    ]
  };

  /* ---------- Bits / Buchstaben ---------- */
  const code = ch => ch.charCodeAt(0);
  const bits8 = ch => code(ch).toString(2).padStart(8, '0');
  const ones = ch => { let v = code(ch) & 31, n = 0; while (v){ n += v & 1; v >>= 1; } return n; };   // Schwierigkeit: Einsen in den 5 freien Stellen
  const wordScore = w => [...w].reduce((s, c) => s + ones(c), 0) / w.length;
  const sumBits = arr => arr.reduce((s, b, i) => s + (b ? 1 << (arr.length - 1 - i) : 0), 0);

  function poolOf(theme, len){
    const all = theme === 'mix' ? [].concat(THEMES.computer, THEMES.schule) : (THEMES[theme] || []);
    return all.filter(w => w.length === len);
  }

  /* ---------- Wortwahl: beide Teams ähnlich schwer ---------- */
  /* ---------- Mehrere Buchstaben pro Kind (wenige Spieler): fair nach Tempo und Schwierigkeit ---------- */
  function assignMulti(pids, word, speedOf, rnd){
    rnd = rnd || Math.random;
    const n = pids.length, len = word.length, base = Math.floor(len / n), extra = len % n;
    const ps = pids.map(p => ({p, s: speedOf(p) + rnd() * 0.01})).sort((a, b) => a.s - b.s);
    const cap = {}, load = {}, out = {};
    ps.forEach((x, k) => { cap[x.p] = base + (k < extra ? 1 : 0); load[x.p] = 0; out[x.p] = []; });
    const letters = [...word].map((c, i) => ({i, d: 1 + ones(c) + rnd() * 0.3})).sort((a, b) => b.d - a.d);
    letters.forEach(l => {
      const cand = ps.filter(x => out[x.p].length < cap[x.p]).sort((a, b) => (load[a.p] + l.d) * a.s - (load[b.p] + l.d) * b.s)[0];
      out[cand.p].push(l.i); load[cand.p] += l.d;
    });
    Object.keys(out).forEach(k => out[k].sort((a, b) => a - b));
    return out;
  }
  function pickWords(nA, nB, theme, used, rnd){
    rnd = rnd || Math.random; used = used || new Set();
    const get = (n, useUsed) => {
      let p = poolOf(theme, n).filter(w => !useUsed || !used.has(w));
      if (!p.length) p = poolOf('mix', n).filter(w => !useUsed || !used.has(w));
      if (!p.length) p = poolOf('mix', n);
      return p;
    };
    const A = get(nA, true), B = get(nB, true);
    const pairs = [];
    for (const a of A) for (const b of B){ if (a === b) continue; pairs.push({a, b, d: Math.abs(wordScore(a) - wordScore(b))}); }
    if (!pairs.length) return {a: A[0], b: B[B.length > 1 ? 1 : 0]};
    const best = Math.min(...pairs.map(p => p.d));
    const cand = pairs.filter(p => p.d <= Math.max(0.2, best));
    const pick = cand[Math.floor(rnd() * cand.length)];
    return {a: pick.a, b: pick.b};
  }

  /* ---------- Teams: schnelle + langsame mischen ----------
     speedOf(pid) = kleinere Zahl = schneller. Bei ungerader Zahl bekommt das größere Team den Schnellsten. */
  function snakeTeams(pids, speedOf, round, rnd){
    rnd = rnd || Math.random;
    const sorted = pids.map(p => ({p, s: speedOf(p) * (1 + (rnd() - 0.5) * 0.1)})).sort((x, y) => x.s - y.s).map(x => x.p);
    const n = sorted.length, X = (round % 2) ? 'A' : 'B', Y = X === 'A' ? 'B' : 'A';
    const out = {A: [], B: []};
    let list = sorted, first = X;
    if (n % 2 === 1){ out[X].push(sorted[0]); list = sorted.slice(1); first = Y; }
    const other = first === 'A' ? 'B' : 'A';
    list.forEach((p, i) => { const k = i === 0 ? 0 : Math.floor((i + 1) / 2); out[(k % 2 === 0) ? first : other].push(p); });
    return out;
  }

  /* ---------- Buchstaben-Plätze verteilen: schwere an die Schnelleren ---------- */
  function assignSlots(pids, word, speedOf, rnd){
    rnd = rnd || Math.random;
    const idx = [...word].map((c, i) => ({i, o: ones(c) + rnd() * 0.5})).sort((a, b) => b.o - a.o).map(x => x.i);
    const known = pids.some(p => speedOf(p) !== speedOf(pids[0]));
    const ps = known ? pids.map(p => ({p, s: speedOf(p) + rnd() * 0.01})).sort((a, b) => a.s - b.s).map(x => x.p)
                     : pids.map(p => ({p, s: rnd()})).sort((a, b) => a.s - b.s).map(x => x.p);
    const out = {};
    ps.forEach((p, k) => { out[p] = idx[k]; });
    return out;
  }

  /* ---------- Geschwindigkeit (kleiner = schneller), schwere Buchstaben zählen weniger ---------- */
  function adjTime(t, letter){ return t / (0.7 + 0.15 * ones(letter)); }
  function median(a){ const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }

  return {THEMES, THEME_NAMES, HINTS, code, bits8, ones, wordScore, sumBits, poolOf, pickWords, snakeTeams, assignSlots, assignMulti, adjTime, median};
});
