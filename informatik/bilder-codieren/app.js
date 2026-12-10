'use strict';
const CFG = window.BC_CONFIG || {};
const TEST = !!window.BC_FORCE_TEST;
if (!TEST && new URLSearchParams(location.search).has('test')) {   // alter Link mit ?test -> feste Test-Adresse
  const q = new URLSearchParams(location.search); q.delete('test');
  const path = location.pathname.replace(/\/bilder-codieren(\/(index\.html)?)?$/, '/bilder-codieren-test/');   // klappt auch ohne Schrägstrich am Ende
  location.replace(location.origin + path + (q.toString() ? '?' + q.toString() : ''));
  throw new Error('Weiterleitung zur Test-Adresse');   // Rest dieses Skripts nicht mehr ausfuehren
}   // Testversion fuer Kollegen: eigene, getrennte Daten
const ROOT = TEST ? 'bc/test' : (CFG.dataPath || 'bc');
const SK = TEST ? 'bct_' : 'bc_';   // Praefix fuer localStorage/sessionStorage
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const normName = n => String(n).trim().replace(/\s+/g, ' ');
const keyOf = n => normName(n).toLowerCase().replace(/[.$#\[\]\/]/g, '_');
const okBits = b => typeof b === 'string' && /^[01]{64}$/.test(b);
function decOf(b){ try { return BigInt('0b' + b).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u2009'); } catch(e){ return ''; } }
function ago(t){ if(!t) return '–'; const s = Math.max(0, (Date.now()-t)/1000|0); if(s<60) return 'vor '+s+' s'; if(s<3600) return 'vor '+(s/60|0)+' min'; if(s<86400) return 'vor '+(s/3600|0)+' h'; return 'vor '+(s/86400|0)+' d'; }
function hhmm(t){ const d = new Date(t); return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'); }

/* ================= Speicher: Firebase (REST) oder lokal ================= */
const DB = (() => {
  const qd = new URLSearchParams(location.search).get('db');
  const url = qd === 'local' ? '' : (qd || CFG.dbUrl || '');
  if (url) {
    const base = url.replace(/\/+$/, '');
    const u = p => base + '/' + ROOT + '/' + p + '.json';
    const chk = r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r; };
    return {
      mode: 'cloud',
      async get(p){ return (await chk(await fetch(u(p)))).json(); },
      async set(p, v){ await chk(await fetch(u(p), {method:'PUT', body: JSON.stringify(v)})); },
      async patch(p, v){ await chk(await fetch(u(p), {method:'PATCH', body: JSON.stringify(v)})); },
      async pushChat(v){ v.t = {'.sv':'timestamp'}; await chk(await fetch(u('chat'), {method:'POST', body: JSON.stringify(v)})); },
      async chat(){ const r = await chk(await fetch(base + '/' + ROOT + '/chat.json?orderBy=%22%24key%22&limitToLast=80')); return (await r.json()) || {}; },
      async clearChat(){ await chk(await fetch(u('chat'), {method:'DELETE'})); }
    };
  }
  const K = SK + 'local_db';
  const rd = () => { try { return JSON.parse(localStorage.getItem(K) || '{}'); } catch(e){ return {}; } };
  const wr = o => localStorage.setItem(K, JSON.stringify(o));
  const walk = (o, p, create) => { const parts = p.split('/').filter(Boolean); for (const k of parts) { if (o == null || typeof o !== 'object') return undefined; if (!(k in o)) { if (!create) return undefined; o[k] = {}; } o = o[k]; } return o; };
  const parent = (root, p) => { const parts = p.split('/').filter(Boolean); const last = parts.pop(); const par = walk(root, parts.join('/'), true); return [par, last]; };
  return {
    mode: 'local',
    async get(p){ const v = walk(rd(), p, false); return v === undefined ? null : v; },
    async set(p, v){ const r = rd(); const [par, k] = parent(r, p); if (v === null || v === undefined) delete par[k]; else par[k] = v; wr(r); },
    async patch(p, v){ const r = rd(); const [par, k] = parent(r, p); par[k] = Object.assign(par[k] || {}, v); wr(r); },
    async pushChat(v){ v.t = Date.now(); const r = rd(); r.chat = r.chat || {}; r.chat[Date.now().toString(36) + Math.random().toString(36).slice(2,6)] = v; wr(r); },
    async chat(){ const c = rd().chat || {}; const ks = Object.keys(c).sort().slice(-80); const o = {}; ks.forEach(k => o[k] = c[k]); return o; },
    async clearChat(){ const r = rd(); delete r.chat; wr(r); }
  };
})();

/* ================= Aufgaben ================= */
const R = a => a; // Zeilen als 8 Strings
const TASKS = [
  {id:'intro', type:'intro', label:'Einführung', title:'So funktioniert es'},
  {id:'herz', type:'copy', label:'Herz', title:'Herz nachbauen', target:R(['01100110','11111111','11111111','11111111','01111110','00111100','00011000','00000000'])},
  {id:'geist', type:'copy', label:'Geist', title:'Geist nachbauen', target:R(['00111100','01111110','11011011','11011011','11111111','11111111','11111111','11011011'])},
  {id:'haken', type:'copy', label:'Haken', title:'Haken nachbauen', target:R(['00000001','00000011','00000110','10001100','11011000','01110000','00100000','00000000'])},
  {id:'smile', type:'word', label:'Smiley 😀', title:'Lachender Smiley', hint:'Augen und ein Mund, der nach oben geht. Ein Kreis als Rand sieht gut aus, ist aber Arbeit – probiere es.'},
  {id:'cry', type:'word', label:'Smiley 😢', title:'Weinender Smiley', hint:'Was ist anders als beim lachenden? Der Mund! Und eine Träne darf nicht fehlen.'},
  {id:'auto', type:'word', label:'Auto', title:'Auto', hint:'Von der Seite gesehen: Dach, Karosserie und zwei Räder.'},
  {id:'haus', type:'word', label:'Haus', title:'Haus', hint:'Dach als Dreieck, darunter ein Rechteck. Tür oder Fenster als Lücke.'},
  {id:'baum', type:'word', label:'Baum', title:'Baum', hint:'Eine runde Krone und ein Stamm.'},
  {id:'stern', type:'word', label:'Stern', title:'Stern', hint:'Spitzen in alle Richtungen – achte auf Symmetrie.'},
  {id:'rakete', type:'word', label:'Rakete', title:'Rakete', hint:'Spitze, Rumpf, zwei Flossen und unten die Flamme.'},
  {id:'frei', type:'word', label:'Eigenes', title:'Dein eigenes Bild', hint:'Male, was du willst. Wenn deine Idee zu groß ist: weglassen, was nicht passt!'}
];
const TBY = Object.fromEntries(TASKS.map(t => [t.id, t]));
const bitsOfRows = rows => rows.map(r => (r + '00000000').slice(0, 8)).join('');
const rowsOfBits = b => Array.from({length:8}, (_, i) => b.slice(i*8, i*8+8));

/* ================= Zustand Schüler ================= */
let ME = null, PROG = {}, dirty = new Set(), timers = [], syncState = 'ok', flushing = false;
function clearTimers(){ timers.forEach(clearInterval); timers = []; }
function every(ms, fn){ timers.push(setInterval(fn, ms)); }
function go(fn, ...a){ clearTimers(); window.scrollTo(0, 0); fn(...a); }
function setSync(s){ syncState = s; const e = $('sync'); if (e) e.textContent = s==='ok' ? (DB.mode==='cloud' ? '☁ gespeichert' : '💾 lokal gespeichert') : s==='busy' ? '⏳ speichert …' : '⚠ offline – wird nachgeholt'; }
function shell(html){
  $('app').innerHTML = `<div class="top"><b>🖼️ Bilder aus 0 und 1</b><span class="sp"></span>${ME ? `<span id="sync" class="sync"></span><button class="lnk" id="rankBtn">🏆 Rangliste</button><button class="lnk" id="menuBtn">Menü</button><span class="who">${esc(ME.name)}</span>` : ''}</div>${TEST ? '<div style="background:#ffd400;color:#161a20;padding:6px 14px;font-size:14px;font-weight:700">🧪 Testversion für Kollegen – eigene Daten, getrennt von der Klasse. Lehreransicht (unten „Lehrkraft“): Passwort <code>test</code></div>' : ''}<main>${html}</main>`;
  if (ME) { setSync(syncState); $('menuBtn').onclick = () => go(renderMenu); $('rankBtn').onclick = () => go(renderStats); }
}
function svgPic(b, size, anim){
  let r = '';
  if (okBits(b)) for (let i = 0; i < 64; i++) if (b[i] === '1') { const y = (i/8)|0; r += `<rect x="${i%8}" y="${y}" width="1" height="1" fill="#161a20"${anim ? ` class="rp" style="animation-delay:${y*110}ms"` : ''}/>`; }
  return `<svg class="pic" width="${size}" height="${size}" viewBox="0 0 8 8" shape-rendering="crispEdges"><rect width="8" height="8" fill="#fff"/>${r}</svg>`;
}

/* ---- Speichern mit Wiederholung ---- */
function saveProg(id, bits, done){
  const old = PROG[id];
  PROG[id] = {b: bits, d: (done || (old && old.d)) ? 1 : 0, t: Date.now()};
  try { localStorage.setItem(SK + 'prog_' + ME.key, JSON.stringify(PROG)); } catch(e){}
  dirty.add(id); flush();
}
async function flush(){
  if (flushing || !ME) return; flushing = true;
  while (dirty.size) {
    setSync('busy');
    const id = [...dirty][0], sent = PROG[id];
    try { await DB.set(`users/${ME.key}/prog/${id}`, sent); if (PROG[id] === sent) dirty.delete(id); /* nur abhaken, wenn nichts Neueres gespeichert wurde */ await DB.patch('users/' + ME.key, {seen: Date.now(), name: ME.name}); }
    catch(e){ setSync('off'); flushing = false; setTimeout(flush, 5000); return; }
  }
  setSync('ok'); flushing = false;
}

/* ================= Login ================= */
function renderLogin(msg){
  ME = null;
  shell(`<h1>Wer bist du?</h1>
    <p>Tippe deinen Namen. Warst du schon einmal hier, tippe <b>genau denselben Namen</b> – dann geht es dort weiter, wo du aufgehört hast.</p>
    <input id="nm" class="nm" maxlength="20" placeholder="Dein Name" autocomplete="off">
    <button class="btn big" id="go">Los geht's</button>
    <div id="lmsg" class="msg ${msg ? 'err' : ''}">${msg || ''}</div>
    ${DB.mode === 'local' ? '<div class="warn small">Testmodus: Es ist noch keine Online-Datenbank eingetragen. Die Daten bleiben nur auf diesem Gerät.</div>' : ''}
    <p class="small"><a href="#" id="tLink">Lehrkraft</a></p>`);
  const run = () => login($('nm').value, false);
  $('go').onclick = run;
  $('nm').addEventListener('keydown', e => { if (e.key === 'Enter') run(); });
  $('tLink').onclick = e => { e.preventDefault(); go(renderTeacherGate); };
  $('nm').focus();
}
async function login(name, confirmed){
  name = normName(name);
  const key = keyOf(name);
  if (!key) { $('lmsg').className = 'msg err'; $('lmsg').textContent = 'Bitte einen Namen eingeben.'; return; }
  let u = null;
  try { u = await DB.get('users/' + key); }
  catch(e){ const m = $('lmsg'); if (m) { m.className = 'msg err'; m.textContent = 'Keine Verbindung zur Datenbank. Bitte noch einmal versuchen.'; } return; }
  const mine = localStorage.getItem(SK + 'me') === key;
  if (u && !mine && !confirmed) {
    $('lmsg').className = 'msg';
    $('lmsg').innerHTML = `<div class="card">Den Namen <b>${esc(u.name || name)}</b> gibt es schon (zuletzt aktiv ${ago(u.seen)}).<br>Bist du das?
      <div class="row"><button class="btn" id="yes">Ja, das bin ich</button><button class="btn alt" id="no">Nein, anderer Name</button></div></div>`;
    $('yes').onclick = () => login(name, true);
    $('no').onclick = () => { $('lmsg').innerHTML = ''; $('nm').value = ''; $('nm').focus(); };
    return;
  }
  ME = {key, name: (u && u.name) || name};
  localStorage.setItem(SK + 'me', key); localStorage.setItem(SK + 'name', ME.name);
  PROG = (u && u.prog) || {};
  try {
    const loc = JSON.parse(localStorage.getItem(SK + 'prog_' + key) || '{}');
    for (const id in loc) if (!PROG[id] || (loc[id].t || 0) > (PROG[id].t || 0)) { PROG[id] = loc[id]; dirty.add(id); }
  } catch(e){}
  try { await DB.patch('users/' + key, u ? {seen: Date.now(), name: ME.name} : {name: ME.name, seen: Date.now(), created: Date.now()}); } catch(e){ setSync('off'); }
  flush();
  go(renderMenu);
}

/* ================= Menü ================= */
function tile(t){
  const p = PROG[t.id]; const done = p && p.d; const started = p && !p.d;
  const pic = p && okBits(p.b) ? svgPic(p.b, 36) : '';
  return `<button class="tile ${done ? 'done' : ''}" data-id="${t.id}"><span class="tt">${done ? '✔ ' : ''}${esc(t.label)}</span>${pic}<span class="st">${done ? 'fertig' : started ? 'angefangen' : 'noch offen'}</span></button>`;
}
function renderMenu(){
  const n = TASKS.filter(t => PROG[t.id] && PROG[t.id].d).length;
  shell(`<h1>Hallo ${esc(ME.name)}!</h1>
    <p>Ein Bild besteht aus Pixeln. Hier baust du Bilder nur aus <b>Nullen und Einsen</b>. <b>1 = schwarz, 0 = weiß.</b></p>
    <div class="bar"><i style="width:${n / TASKS.length * 100}%"></i></div><p class="small">${n} von ${TASKS.length} Stationen fertig</p>
    <h2>Start</h2><div class="grid">${tile(TBY.intro)}</div>
    <h2>Teil 1 – Nachbauen</h2><p class="small">Schau dir die Vorlage genau an und baue sie mit Nullen und Einsen nach.</p>
    <div class="grid">${['herz','geist','haken'].map(i => tile(TBY[i])).join('')}</div>
    <h2>Teil 2 – Selbst erfinden</h2><p class="small">Hier gibt es keine Vorlage, nur ein Wort. Überlege, wie man das in 8×8 Pixeln malen kann.</p>
    <div class="grid">${['smile','cry','auto','haus','baum','stern','rakete','frei'].map(i => tile(TBY[i])).join('')}</div>
    <h2>Teil 3 – Bilderpost</h2><p class="small">Schicke deine Bilder als Zahlenkette an die Klasse und decodiere die Bilder der anderen.</p>
    <div class="grid"><button class="tile" id="toChat"><span class="tt">💬 Bilderpost</span><span class="st">Chat öffnen</span></button></div>
    <p class="small" style="margin-top:30px"><a href="#" id="logout">Abmelden / anderer Name</a></p>`);
  document.querySelectorAll('.tile[data-id]').forEach(b => b.onclick = () => go(renderTask, b.dataset.id));
  $('toChat').onclick = () => go(renderChat);
  $('logout').onclick = e => { e.preventDefault(); localStorage.removeItem(SK + 'me'); go(renderLogin); };
}

/* ================= Editor ================= */
function makeEditor(host, opts){
  // opts: rows(8 strings), onChange(rows), wrong(set of indices) optional
  let showCells = true, rows = opts.rows.slice(), hist = [rows.join('|')], hi = 0, showNums = false, wrong = new Set();
  host.innerHTML = `<div class="ed"><div class="rows" id="edRows">${rows.map((_, i) => `<label><span class="ln">${i+1}</span><input class="ri" data-i="${i}" maxlength="8" inputmode="numeric" autocomplete="off" aria-label="Zeile ${i+1}"><span class="rv"></span></label>`).join('')}</div>
    <div class="prev" id="edPrev"></div><div id="edThumb" class="thumb"></div></div>
    <div class="tools"><button id="edUndo">↶ Zurück</button><button id="edRedo">↷ Wieder</button><button id="edInv">◐ Tauschen 0↔1</button><button id="edClr">🗑 Leeren</button><button id="edCN">🔢 Zahlen im Bild</button><label><input type="checkbox" id="edNum"> Dezimalzahl je Zeile</label></div>
    <p class="dec" id="edDec"></p>
    <p class="small">Tippe Nullen und Einsen in die Zeilen – nach 8 Ziffern springt der Cursor weiter. Du kannst auch direkt auf ein Pixel rechts tippen.</p>`;
  const inputs = [...host.querySelectorAll('.ri')];
  const prev = host.querySelector('#edPrev');
  function paint(){
    inputs.forEach((inp, i) => { if (inp.value !== rows[i]) inp.value = rows[i]; });
    host.querySelectorAll('.rv').forEach((e, i) => e.textContent = showNums ? parseInt((rows[i] + '00000000').slice(0, 8), 2) : '');
    let h = '';
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const ch = rows[r][c]; const i = r*8 + c;
      h += `<div class="cell ${ch === '1' ? 'b' : ''} ${showCells ? 'n' : ''} ${wrong.has(i) ? 'x' : ''}" data-r="${r}" data-c="${c}">${ch === undefined ? (showCells ? '' : '·') : (showCells ? ch : '')}</div>`;
    }
    prev.innerHTML = h;
    host.querySelector('#edThumb').innerHTML = svgPic(bitsOfRows(rows), 64) + '<div class="small">Miniatur<br>(live)</div>';
    const dd = host.querySelector('#edDec'); if (dd) dd.textContent = 'Das ganze Bild (64 Bit) als eine Dezimalzahl: ' + decOf(bitsOfRows(rows));
  }
  function commit(newRows, push){
    rows = newRows;
    if (push) { const s = rows.join('|'); if (s !== hist[hi]) { hist = hist.slice(0, hi + 1); hist.push(s); hi = hist.length - 1; if (hist.length > 200) { hist.shift(); hi--; } } }
    wrong = new Set(); paint(); opts.onChange && opts.onChange(rows);
  }
  inputs.forEach((inp, i) => {
    inp.addEventListener('input', () => {
      const v = inp.value.replace(/[^01]/g, '').slice(0, 8);
      const nr = rows.slice(); nr[i] = v; commit(nr, true);
      if (v.length === 8 && i < 7 && inp === document.activeElement) inputs[i+1].focus();
    });
    inp.addEventListener('keydown', e => {
      if (e.key === 'Backspace' && inp.value === '' && i > 0) { e.preventDefault(); inputs[i-1].focus(); }
      else if (e.key === 'ArrowDown' || e.key === 'Enter') { e.preventDefault(); if (i < 7) inputs[i+1].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (i > 0) inputs[i-1].focus(); }
    });
    inp.addEventListener('paste', e => {
      const t = (e.clipboardData || window.clipboardData).getData('text').replace(/[^01]/g, '');
      e.preventDefault(); if (!t) return;
      const nr = rows.slice(); let s = t;
      for (let k = i; k < 8 && s.length; k++) { nr[k] = s.slice(0, 8); s = s.slice(8); }
      commit(nr, true);
    });
  });
  prev.addEventListener('click', e => {
    const c = e.target.closest('.cell'); if (!c) return;
    const r = +c.dataset.r, col = +c.dataset.c;
    const nr = rows.slice(); let s = (nr[r] + '00000000').slice(0, 8).split('');
    s[col] = s[col] === '1' ? '0' : '1';
    // vorherige Luecken der Zeile bleiben Nullen
    nr[r] = s.join(''); commit(nr, true);
  });
  const mv = d => { const n = hi + d; if (n < 0 || n >= hist.length) return; hi = n; commit(hist[hi].split('|').map(x => x), false); };
  host.querySelector('#edUndo').onclick = () => mv(-1);
  host.querySelector('#edRedo').onclick = () => mv(1);
  host.querySelector('#edInv').onclick = () => commit(rows.map(r => (r + '00000000').slice(0, 8).replace(/[01]/g, d => d === '1' ? '0' : '1')), true);
  host.querySelector('#edClr').onclick = () => commit(Array(8).fill(''), true);
  const cnBtn = host.querySelector('#edCN');
  const cnLook = () => { cnBtn.style.background = showCells ? '#ffe98a' : ''; cnBtn.textContent = showCells ? '🔢 Zahlen im Bild: AN' : '🔢 Zahlen im Bild: AUS'; };
  cnBtn.onclick = () => { showCells = !showCells; cnLook(); paint(); }; cnLook();
  host.querySelector('#edNum').onchange = e => { showNums = e.target.checked; paint(); };
  paint();
  return { rows: () => rows, markWrong(set){ wrong = set; paint(); } };
}

/* ================= Aufgabenseite ================= */
function nextOf(id){ const i = TASKS.findIndex(t => t.id === id); return TASKS[i+1] || null; }
function renderTask(id){
  const t = TBY[id];
  if (t.type === 'intro') return renderIntro();
  const p = PROG[id];
  const startRows = p && okBits(p.b) ? rowsOfBits(p.b) : Array(8).fill('');
  const isCopy = t.type === 'copy';
  shell(`<p><a href="#" id="back">← Menü</a></p><h1>${esc(t.title)}</h1>
    ${isCopy ? `<div class="vorlage">${svgPic(bitsOfRows(t.target), 56)}<div><b>Vorlage</b><br><span class="small">So klein ist sie wirklich. Schau genau hin!<br>Schwarz = 1, weiß = 0.</span></div></div>` : `<p><b>Baue dieses Bild nur mit Nullen und Einsen.</b> Es gibt keine Vorlage – du erfindest es selbst.</p><p class="small">💡 ${esc(t.hint)}</p>`}
    <div id="edHost"></div>
    <div class="row"><button class="btn big" id="chk">${isCopy ? '✔ Prüfen' : '✔ Fertig'}</button><button class="btn alt big" id="nx" style="display:none">Weiter →</button></div>
    <div id="res" class="msg"></div>`);
  $('back').onclick = e => { e.preventDefault(); go(renderMenu); };
  let saveT = null;
  const ed = makeEditor($('edHost'), {rows: startRows, onChange: rows => {
    $('res').textContent = ''; $('res').className = 'msg';
    clearTimeout(saveT);
    saveT = setTimeout(() => { if (rows.some(r => r.length)) saveProg(id, bitsOfRows(rows), false); }, 700);
  }});
  const showNext = () => { const n = nextOf(id); const b = $('nx'); b.style.display = ''; b.textContent = n ? 'Weiter: ' + n.label + ' →' : 'Zur Bilderpost →'; b.onclick = () => go(n && n.type !== 'intro' ? renderTask : renderChat, n && n.id); };
  if (p && p.d) showNext();
  const chkBtn = $('chk'); let holdBad = null;
  const release = () => { if (holdBad) { ed.markWrong(new Set()); holdBad = null; } };
  const doCheck = () => {
    clearTimeout(saveT);
    const bits = bitsOfRows(ed.rows());
    const res = $('res');
    if (isCopy) {
      const tb = bitsOfRows(t.target); const bad = new Set();
      for (let i = 0; i < 64; i++) if (bits[i] !== tb[i]) bad.add(i);
      if (!bad.size) { saveProg(id, bits, true); res.className = 'msg ok'; res.textContent = '🎉 Genau richtig! Alle 64 Pixel stimmen.'; showNext(); return null; }
      saveProg(id, bits, false); res.className = 'msg err';
      res.textContent = bad.size + (bad.size === 1 ? ' Pixel stimmt' : ' Pixel stimmen') + ' noch nicht. Halte „Prüfen“ gedrückt – solange du hältst, siehst du die falschen Pixel mit ✕.';
      return bad;
    }
    const ones = [...bits].filter(c => c === '1').length;
    if (ones < 5) { res.className = 'msg err'; res.textContent = 'Da ist noch fast nichts zu sehen. Male dein Bild mit Einsen!'; return null; }
    saveProg(id, bits, true); res.className = 'msg ok'; res.textContent = '✔ Gespeichert. Das kannst du gleich in der Bilderpost verschicken.'; showNext(); return null;
  };
  chkBtn.addEventListener('pointerdown', e => { if (e.button > 0) return; holdBad = doCheck(); if (holdBad) ed.markWrong(holdBad); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => chkBtn.addEventListener(ev, release));
  chkBtn.addEventListener('contextmenu', e => e.preventDefault());
  chkBtn.addEventListener('click', e => { if (e.detail === 0) { const b = doCheck(); if (b) { ed.markWrong(b); setTimeout(() => ed.markWrong(new Set()), 2500); } } }); // Tastatur
}
const IMG_B64 = "////////////////v/////////////3//f/////////////////////////////////73ve973ve973ve2973ve973ve973ve97333vd973ve973ve+9/3ve973ve973ve/73///+3///////////+//////////////f//9/////////////v/////////////////97+97+973ve973vf1vd73ve973ve6973u9/+977973ve973vf3//73ve973ve+973/9/+//////////////73/////////////7//2//+7f////////7//2/////////v///7f//7u//u873ve97379//d73ne973v3e9/vv/7///v973ve973739/f73ve973v2+99/v73/vt///////////99/////////////7v/3+7/77f//////9/3//2///////99v/f///+/3/7/u7d3bu79v/d3+7d3bu7d//Xf7939/fu//v//////973f/////////9f//t9/t///+/f+/d3t+9///99u/f37u/f/b3/9///fbv+/7+//3r//3339/+/fz/+/vf33t/3/e//v/3+//3/3fvv19/+/+//+/vf//v//t///vff7/tt7//f/37/t/u+9t/v/79//v//+2/+/33v//33/3v//v/v////v/77/7v38t////f///7/vvvv+9v+/3vf9/t3/9v//t//+2++777b2//f/79/t/3/e379/97/7///9t/9//37///v/v3//9+3///v7937/v73/b//9++/7/9+/bvf7fb+/+3/v7///9vf/t//9t+993+379//+7+/+//vzf3992//+//77b/+///+/v3e73///7/vf3/397/9v393f3//f/u97///9/3u9u3/ve37v7/99/fv/ef+7ffv973373+//9//7fu/3/7+77/+/f/92//e/v//v73u97v/e7////7v+//+3//3v/+/f7/e9/3///7/e8/+3fb3/d/92/u3fvu+9/v3e97v73e/7+/+7/e/v3f/33/v/3vv973v3////339973+3/u/+/v/u/v/fuXv/v/vvv3ve7v3393/e/u//t/fvv9/7f///3/bf//3vP/vv/t/79+/9u/9/ffv7v/bv33t//t2v//u/v2/3rv+9t+7t6/fvb+3fvf3/73d/f3//7vv7uve2////v/3ff/7//f9/7b3/d/fT3b/vvv///+7de/9v/ft73vft73//2/3d/vf7vvfvttt7f9/t/3ff7/u/f/vu7f+3/3f/b/vfvf//7+37f93/+77f+/d/e/9t/2/fXf2//fdttv7/v9t//2/7/d+93f+3/237ff/f7te///+7tuX/97f+37d79//d/bf/v/ft+3u+62227///bd39u/z/7t9997f9t+3ff2/v79////2tu/9/t+9v2799737/b/2/fe39vvt5qqtv/+9tm/7/e377t/vb2/23+/e/t/u/7///+219/37btd/v7v9/f/7f/t9/9v7f6tq27V//37fv//97e3/d3e1v9tv32t/b9r///7+1Vfb9u1tv7+/bd/+/+3//ff/7f332ttXrf/9/1///+329//rb9t/VW99W3+3Xv++/ftbb1X6q1b/f9223/t/1f/71//W/fuq69df/vv/t///q9X///r/zX+7Xv7Vf69v//799Veutv922v7/aqq36vvu7/e3/+r7+qtXV1/6+++t33/bt7///3+vu/t9/W2/3q/++/31X766/3vrf/3221vt/f6v11ff7Xf6q61XX+rr/9Xuv9VXX//9f1tX9X399X/dX/7/+uq/vtV/e/Vv/fqq1+v//bfft1/Vt+qrqq+/1dd/297f9t+3//7+qtd99d37fv19/Xd1ar67qu7ru1+17tqrq/+91173btevqqva27br7f97fu71/3vv/v7W9/33vdv99f/et21tvV6rr6u731Wuua/t/d1XXdd+rr6qtdrXttbr3fr+7vX/++96u1d3/fb91+vV3d63ettrdravq7u/VV67z+/93VdfV3qtfutrbattva3v1X7u1f/r7Xr6r3f99f3f96tdtbVaqtbbWr/Xu/9Vfr+vb/XdV16var327t7W7bdVbbbVeu6l/6vq+/Ve7/339f9rW1VqtVVau7bbe6933qr+v11v63VWrV6q3a37q1tW1dVbbdb1rWv/Vevrur2vu/vr3e72rXWqtVZW1bdtrvu9Vf9dfu/X+u6uvXdbW1atVaqqtW7at3dW7+6q96t1eq23ddetta3rVW1VWta1bdra/bVb96127td3bd669u72tbaqqqqq1atvb1bd7Vr3rbdt2ttr11tbW1qqqqqqqqq2tbXttru3Wvftu292vXrd7a1rVVVVVVVbW1rbW23W3e9ddta13dbXarbVrWqqqqqqqtXvbbb2u2ta61t73rbrbbdauqqqqSSVVVVaqbbbrd29t13trWtrXbba61bVVVVSpKqra17bbXbratrrdtdtvbbbba3aqqqklSpKrVVqrbbbXbdttpt6ttbbbba2arVVEkiSqVKtq2rbVara21vtrdtrbbbbW6tVUqqlSSVVVVq3Ve73b23tdtattbbaquqtVUpJEiSUqqqrWt61WrW2q1trdq7VVttVVVVVJKlSUpVVtatqrtfa2r2tXaratuttWtVVKJIECSVKqq1tVdVqbVdm6urda1taqutVVKVJUVKSKVVVtbttu6tqurdXa7XVbbatVVKSJCQISVUqqqrNV21au1Wauq1utqrVVVVKSUkJQiSJVVVWtbXa7dXa6srb2qttW2qqqqQQoCkSVKqtqtavd1atV212tvbataqqqqkSpAAAiSKVVVta+72qtWqrVW9da1aqqqqUqAEABESVUqqqqq3X7atb1Vu771WqtaqqSkVUAAEgSJVVVVX2+rVaqq2q7VutWtaqqVEQAAAAFSVKqqrbX1fa1bfqr3f21WqqqqqkpUgAAECSKSq2q+r9fqrdVWu9XeqqqqqlEhAAAAAKCUqqqq1fV6tbN/td1utbVVVVVKlFIAAAIKRSVVVX9e196vqu9ru+9VWqqpKEkAAAAAQRKUlVXVtb11+v+7/ta7qqqqpUUgSQAAAhRIUqqre29rv19W7VW93VVVVVSqlQAAAACBJUpSV6713tXq+3e7a2vVVVSSkEBIAAACJEkpSqr1rrX+v67dbv29aqqqqkqVAgAAAAESRSqvX3fuq9V3t9ura/VVSUkkACAAAACURJSqterat917rtq23d6qqlUlUqkIAAACAREqpN69ttq3rfd322tr+qVSqIgAQAAAACREgRLr1223bXatrW29vV0pKkpSqgIAAAAAElSrXW223bu7u3u7a2uqqqUlCABIAAACSUQqlve222rt1tbW1t22/0pSkKKpAAAAAAARQlu6222/Wrt/e3tr/6qpSFUUAABAAAASRCl23+221e/W1a2tt//31StIoUkiAAAJABFFv//+23a1e2t21t//7WKQkkgAAAAAACSEHt///22trq2+23t///+0SkkFVIgAAAAAIXX////29vXW122t///9fVKSUAAAAAABBIvf////61tbe2m21////6u/fcUiIIAAJCAu//////2tra2+23/////26td4CAAIAAACP///f///dtrW122///f/3b/7roCEAACACP/////v/9q3e2u1///fv+vVVv+iAAAgAEP/////f//92qq3//vff//+u2//8BAAAAEP/////f//////2//////+/dbf//hAgAAEP///+///v////+////////////////////////////////////////////////////////9////////////////////////////////v/+////////9rVVVtqttttqq37VVKtb/au6t7arVVVbbv/////////////7/+9//7f///7///////////////////////963f///+///////////////+/+9/+//9/33/fu//9/9///////u/tt33t+791V+/31FCAIN/93/7/t3bd72/6///vv//+3u39vXukABart//v/f///7//7+3////v9/e/X/fe+0Xf/v/7v/f///762ru/Xf//v7299f9+972ybW//7//f/d/33//+6+/e/f73br9q11qiAJK1r3/9/9/9rXVVq711f+//3ffV3/vtSAAKrvu///9//3vf/v7v3/////e6/3tev7erd/u9+7+//vfvdrer+3tu/+6+77fv9/X9VV1v7277//v9vf/9/67u9/2767t6urreqgCrurXbr/v/1u9VV1r7u7vf/r7v3+/ftalCKt//fvrvv3+7//33v+/u//v3/fb99v7tWatrW+/fv/ft/ttvf+r9f7Wvva69r1/XtSRW//769vt9e1e++9u/V6rveu731/X1fd1Bfaqrr1+u16/6667t7f3/ve+7vX6/f9t1Spf//vv1+/363777v//fu/++//f399t/qqlqt2/ff39vb/b77/eq9e7V99Ve3b136qpCFa369dvX+/6/331d/197v11/97dv3X31AW7/X192+q6r6uuv97f73vf/7b3/+3/Xv/W72/f7/7/7/3+++3393vf9tv/3u2/t/+oKr37d323tv7vd///fr3e9rvuqve76v1opQFGr93Xfd+3u92qq6/vd1/ve/+97r+v31JUtfr3fdd67e73//77u/37fd9373/9+3v9q7+/3/f/7/9/vtu37v7f79/73X3t1+/u1kr27v2/e39t7ff+/b/X63r1Xv/Xv369u1SFL7u3293bv79dV6/vfX+/v/e1/vXv9+7VKVV+/X7v/fXr//36v//t7vfe/3ff+377tVb779/3vt+/v3d3//rXf3vde9ve/r/bvvqKr3t3fff27v3d3q/f/dfff+9+97fq79fdJf3e/dd9XfvX9/v692/99+297739v719ZVVX99//3/+/ft7fv7/9v32///v/t///97qqur/23ffu7fv//fb+t+3f9ta+1v7Vbd1KCtf1f/d9e/+/a29v1/1/9X//6//b//9//aW+39Vf199W7f/b/f/f7b/tu792/3u37fa2+/9//f97//+7f3d297//v+7/39vf/f9ala+1//d77/u2//3f37321fb/6vt+9t9VREJVf9Vf3v1e/9bX+3/vf/9/tv/f79/3//stv+7/+3e399t//t/3f+297f+/ffv9vfbd1/b///////9/+3v93/b/7/+36/dvd/df9lV/ttVbu2239u/f337ftvtb/X7f/d7f+pUJSv///u//3b+99vf3+/+//t/7/bf//e91ar/bb9v9tv/2/3/dv79t9+/73/f/d3e/7q/t//3/3//3f/fvf/73/917b37fff3f+3tS/223bvt3fdu9vfdv3bb/7/3r+9ev/W/dK1v///vf3d/+9/ff+///77+//7///vf9atXu7u7v/f/3d///fb9++7399379vvvf99tWu7///3f3///dvf//697/333b7/ff/b71Kt/7bbvfXrbbd+/t13/37Xvv/7t+/bfv35f7b//vff////99v3/+3////+7/7+///frtb/+7v//73e+99///t/7f7t2//72/ft9Wlb37//3vb3+999/t7v739bv3+7X/++v1qkqrXtt3u/32/3/+/3/v33//v2//7u+/v/23//////+//+3u97f3/3/////+/3/+////rf/3797+/7///9//33f7ttbt/9f3v/t2qqqtvr172+vrd7v9+3/d3v//v2t9vfe//dUq2/v////+/97+36/////7v//////+99/913/f9+93f/7/9/7/33973/v3///vb/7/d1vu/799/++3/9/3/f/t737u3rbW/f3f7f6vv/b9/937/7b+3+93v//3/////7/3+7+rUvd/79v/vt3/+/2////9/7/7///3v//9/b297///u////2///d/7b977b7bb/v9u96rLb/79/v/v/23/t/f+3/977/7//t/3/9//V/9717f3e2v//v7f9/+7//+/+//73vv+/r377///3///97f//3/7///++++3///v/9fXX////f/f/3//7///v++22/+//t7/v226Ve2+3bf9+239/327t+79///u/vv72///7aq/+///b7//37f//v//////v//f///7//+////3///////+7+//f7fdt//3/9/+77b91/u/v2/+93f2//2///b/f/77vv79u///qqqv9v/9t//+3+///t/f//f/7//b9//e+/at/d/7//+93/+9t/v7//f/d//7/////++/33f//2/////+//+//3++//9/b//f3f///u3//9/+9vf7d//+/+/7/9vf+/93fv+2/vcv/3b7+9//b//7u/d/7/f//e/////3/9+61Vf//7//3///3/////9//3/////7///77/////////3/u/////9//u//v23d7999//1V/bu3/3t//f9+77u3+9/97f3//799799/r7f//tv/97f/9/3//+//v///////////9v3/////7///7///////+///9/7v////+9+v/+7///////3/v+78=";
function loadImg(){ const bin = atob(IMG_B64), a = new Uint8Array(40000); for (let i = 0; i < 5000; i++) { const c = bin.charCodeAt(i); for (let k = 0; k < 8; k++) a[i*8 + k] = (c >> (7 - k)) & 1; } return a; }
/* Bild-Labor: 200x200-Bild, Lupe 16x16, optional Ziffern-Editor */
function labor(host, edit){
  const N = 200, W = 16; let img = loadImg(), sel = {x: 92, y: 84}, drag = false;
  host.innerHTML = `<div class="labWrap${edit ? ' stk' : ''}"><canvas id="lbBig" width="200" height="200"></canvas><div class="labFrame" id="lbFr"></div></div>
    <p class="small">👆 Tippe oder ziehe auf das Bild: Die Lupe springt dorthin (gelber Rahmen).</p>
    <canvas id="lbLupe" width="320" height="320" style="${edit ? 'cursor:pointer' : ''}"></canvas>
    ${edit ? `<div id="lbRows" class="lbRows">${Array.from({length: W}, (_, i) => `<input class="ri16" data-i="${i}" inputmode="numeric" autocomplete="off" aria-label="Zeile ${i+1}">`).join('')}</div>
    <div class="tools"><button id="lbInv">◐ Bereich tauschen 0↔1</button><button id="lbWh">⬜ Bereich weiß</button><button id="lbBl">⬛ Bereich schwarz</button><button id="lbRs">↺ Bild zurücksetzen</button></div>` : ''}`;
  const big = host.querySelector('#lbBig'), bc = big.getContext('2d'), lup = host.querySelector('#lbLupe'), lc = lup.getContext('2d'), fr = host.querySelector('#lbFr');
  const rowsEl = host.querySelector('#lbRows');
  const rowStr = r => { let t = ''; for (let c = 0; c < W; c++) t += img[(sel.y + r) * N + sel.x + c]; return t; };
  function drawBig(){ const d = bc.createImageData(N, N); for (let i = 0; i < N*N; i++) { const v = img[i] ? 0 : 255; d.data[i*4] = d.data[i*4+1] = d.data[i*4+2] = v; d.data[i*4+3] = 255; } bc.putImageData(d, 0, 0); }
  function drawLupe(){
    const cs = 320 / W; lc.clearRect(0, 0, 320, 320); lc.font = 'bold 13px ui-monospace,Menlo,Consolas,monospace'; lc.textAlign = 'center'; lc.textBaseline = 'middle';
    for (let r = 0; r < W; r++) for (let c = 0; c < W; c++) {
      const v = img[(sel.y + r) * N + sel.x + c];
      lc.fillStyle = v ? '#161a20' : '#fff'; lc.fillRect(c*cs, r*cs, cs, cs);
      lc.strokeStyle = '#999'; lc.lineWidth = 1; lc.strokeRect(c*cs + .5, r*cs + .5, cs - 1, cs - 1);
      lc.fillStyle = v ? '#fff' : '#161a20'; lc.fillText(v, c*cs + cs/2, r*cs + cs/2 + 1);
    }
  }
  function frame(){ fr.style.left = sel.x / N * 100 + '%'; fr.style.top = sel.y / N * 100 + '%'; fr.style.width = fr.style.height = W / N * 100 + '%'; }
  function rows(){ if (!rowsEl) return; rowsEl.querySelectorAll('.ri16').forEach((inp, r) => { const t = rowStr(r); if (inp.value !== t) inp.value = t; }); }
  function all(skipRows){ drawBig(); drawLupe(); frame(); if (!skipRows) rows(); }
  const moveTo = e => { const rc = big.getBoundingClientRect(); const px = Math.floor((e.clientX - rc.left) / rc.width * N), py = Math.floor((e.clientY - rc.top) / rc.height * N); sel.x = Math.max(0, Math.min(N - W, px - W/2)); sel.y = Math.max(0, Math.min(N - W, py - W/2)); all(); };
  big.addEventListener('pointerdown', e => { drag = true; big.setPointerCapture(e.pointerId); moveTo(e); });
  big.addEventListener('pointermove', e => { if (drag) moveTo(e); });
  ['pointerup', 'pointercancel'].forEach(ev => big.addEventListener(ev, () => drag = false));
  big.style.touchAction = 'none';
  if (edit) {
    lup.addEventListener('click', e => { const rc = lup.getBoundingClientRect(); const c = Math.floor((e.clientX - rc.left) / rc.width * W), r = Math.floor((e.clientY - rc.top) / rc.height * W); const i = (sel.y + r) * N + sel.x + c; img[i] ^= 1; all(); });
    const setRow = (r, str) => { for (let c = 0; c < W; c++) img[(sel.y + r) * N + sel.x + c] = str[c] === '1' ? 1 : 0; };
    rowsEl.querySelectorAll('.ri16').forEach((inp, r) => {
      inp.addEventListener('input', () => {
        const old = rowStr(r); let v = inp.value, c = inp.selectionStart || 0, nv = old;
        if (v.length > old.length) { const ch = v[c - 1]; if (ch === '0' || ch === '1') nv = old.slice(0, c - 1) + ch + old.slice(c); else c = Math.max(0, c - 1); }
        else if (v.length < old.length) { nv = old.slice(0, c) + '0' + old.slice(c + 1); }
        setRow(r, nv); inp.value = nv; inp.setSelectionRange(c, c); drawBig(); drawLupe();
        if (c >= W && r < W - 1) { const nx = rowsEl.children[r + 1]; nx.focus(); nx.setSelectionRange(0, 0); }
      });
      inp.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown' && r < W - 1) { e.preventDefault(); rowsEl.children[r + 1].focus(); }
        else if (e.key === 'ArrowUp' && r > 0) { e.preventDefault(); rowsEl.children[r - 1].focus(); }
        else if (e.key === 'Backspace' && inp.selectionStart === 0 && r > 0) { e.preventDefault(); const pv = rowsEl.children[r - 1]; pv.focus(); pv.setSelectionRange(W, W); }
      });
    });
    const area = f => { for (let r = 0; r < W; r++) for (let c = 0; c < W; c++) { const i = (sel.y + r) * N + sel.x + c; img[i] = f(img[i]); } all(); };
    host.querySelector('#lbInv').onclick = () => area(v => v ^ 1);
    host.querySelector('#lbWh').onclick = () => area(() => 0);
    host.querySelector('#lbBl').onclick = () => area(() => 1);
    host.querySelector('#lbRs').onclick = () => { img = loadImg(); all(); };
  }
  all();
}
function renderIntro(step){
  step = step || 0;
  const titles = ['Ein Bild?', 'Reinzoomen', 'Selbst verändern', 'Dein Start'];
  const body = [
    `<canvas id="lbOnly" width="200" height="200" style="width:min(100%,420px);image-rendering:pixelated;border:2px solid #161a20;display:block"></canvas>
     <p>Das ist ein Bild. Es sieht fast aus wie ein Foto, besteht aber <b>nur aus schwarzen und weißen Punkten</b>. Keine Grautöne, keine Farben.</p>
     <p>Wie kann ein Computer so etwas speichern? Schauen wir mal ganz nah hin.</p>`,
    `<div id="lab"></div><p>In der Lupe siehst du <b>16 × 16 Pixel</b> riesig. Jedes Pixel ist entweder schwarz oder weiß – und hat eine Zahl:</p>
     <p><b>1 = schwarz &nbsp; 0 = weiß</b></p><p>Mehr speichert der Computer nicht: nur Nullen und Einsen!</p>`,
    `<div id="lab"></div><p>Jetzt <b>du</b>: Ändere die Ziffern unter der Lupe (oder tippe in die Lupe) – und schau, wie sich das große Bild verändert.</p>
     <p class="small">Das ganze Bild hat 200 × 200 = <b>40 000</b> Pixel, also 40 000 Bit. Wir bauen gleich viel kleinere Bilder: nur 8 × 8.</p>`,
    `<p>Probiere eine Zeile aus 8 Pixeln. Tippe auf die Kästchen:</p><div class="strip" id="strip"></div><div class="digits" id="dg"></div>
     <div class="card"><p>Ein 8×8-Bild hat <b>8 Zeilen</b> mit je 8 Pixeln, also 8 × 8 = <b>64 Bit</b>. Du schreibst jede Zeile als acht Nullen und Einsen auf.</p>
     <p>Die Vorlagen sind absichtlich <b>ganz klein</b>. Genau so klein sieht ein Computer-Pixelbild auch aus. Schau genau hin!</p>
     <p class="small">Anmerkung: Eigentlich ist es oft andersherum, denn bei Licht denkt man so: <b>schwarz = Licht aus = 0</b> und <b>weiß = Licht an = 1</b>. Das ist nur eine Absprache. Wir nehmen hier 1 = schwarz, so steht es auch im Schulbuch auf inf-schule.de.</p></div>`
  ];
  shell(`<p><a href="#" id="back">← Menü</a></p><h1>${step + 1}/4 · ${titles[step]}</h1>${body[step]}
    <div class="row"><button class="btn alt big" id="prv" ${step === 0 ? 'disabled' : ''}>← Zurück</button><button class="btn big" id="nxt">${step === 3 ? 'Verstanden – los!' : 'Weiter →'}</button></div>`);
  $('back').onclick = e => { e.preventDefault(); go(renderMenu); };
  $('prv').onclick = () => go(renderIntro, step - 1);
  $('nxt').onclick = () => { if (step === 3) { saveProg('intro', '0'.repeat(64), true); go(renderTask, 'herz'); } else go(renderIntro, step + 1); };
  if (step === 0) { const c = $('lbOnly').getContext('2d'), im = loadImg(), d = c.createImageData(200, 200); for (let i = 0; i < 40000; i++) { const v = im[i] ? 0 : 255; d.data[i*4] = d.data[i*4+1] = d.data[i*4+2] = v; d.data[i*4+3] = 255; } c.putImageData(d, 0, 0); }
  if (step === 1 || step === 2) labor($('lab'), step === 2);
  if (step === 3) {
    let cells = [0,1,1,1,1,0,0,1];
    const draw = () => { $('strip').innerHTML = cells.map((v, i) => `<div class="cell ${v ? 'b' : ''}" data-i="${i}" style="color:${v ? '#fff' : '#161a20'}">${v}</div>`).join(''); $('dg').textContent = cells.join(' '); };
    draw(); $('strip').onclick = e => { const c = e.target.closest('.cell'); if (!c) return; cells[+c.dataset.i] ^= 1; draw(); };
  }
}

/* ================= Bilderpost (Chat) ================= */
function bubble(k, m){
  const d = document.createElement('div');
  d.className = 'bub' + (ME && m.k === ME.key ? ' me' : ''); d.dataset.k = k;
  let open = false;
  const paint = () => {
    d.innerHTML = `<div class="who">${esc(m.n || '?')} · ${m.t ? hhmm(m.t) : ''}</div>` + (open
      ? `${svgPic(m.b, 112, true)}<div class="dec">Dezimal: ${decOf(m.b)}</div><div class="hint">tippen = wieder Zahlen</div>`
      : `<div class="bits">${esc(m.b)}</div><div class="dec">Dezimal: ${decOf(m.b)}</div><div class="hint">🔒 tippen zum Decodieren</div>`);
  };
  d.onclick = () => { open = !open; paint(); };
  paint(); return d;
}
function chatPoller(listEl, mk){
  const seen = new Set();
  const tick = async () => {
    try {
      const c = await DB.chat(); const ks = Object.keys(c).sort();
      const near = listEl.scrollHeight - listEl.scrollTop - listEl.clientHeight < 80;
      let added = false;
      ks.forEach(k => { if (!seen.has(k) && c[k] && okBits(c[k].b)) { seen.add(k); listEl.appendChild(mk(k, c[k])); added = true; } });
      if (added && (near || seen.size === ks.length)) listEl.scrollTop = listEl.scrollHeight;
    } catch(e){}
  };
  tick(); every(2000, tick);
}
function renderChat(){
  const mine = TASKS.filter(t => PROG[t.id] && okBits(PROG[t.id].b) && t.type !== 'intro' && PROG[t.id].b.includes('1'));
  let sel = null, lastSend = 0;
  shell(`<p><a href="#" id="back">← Menü</a></p><h1>💬 Bilderpost</h1>
    <p class="small">Hier siehst du nur Nullen und Einsen. <b>Tippe auf eine Nachricht</b>, um das Bild zu decodieren.</p>
    <div class="chat" id="chat"></div>
    <h2>Dein Bild senden</h2>
    ${mine.length ? `<div class="pick" id="pick">${mine.map(t => `<button data-id="${t.id}">${svgPic(PROG[t.id].b, 44)}<span>${esc(t.label)}</span></button>`).join('')}</div>
    <button class="btn big" id="send" disabled>📤 Senden</button>` : `<p>Du hast noch kein Bild. Baue zuerst eins im <a href="#" id="toMenu">Menü</a>.</p>`}
    <div id="res" class="msg"></div>`);
  $('back').onclick = e => { e.preventDefault(); go(renderMenu); };
  const tm = $('toMenu'); if (tm) tm.onclick = e => { e.preventDefault(); go(renderMenu); };
  chatPoller($('chat'), bubble);
  if (!mine.length) return;
  $('pick').onclick = e => { const b = e.target.closest('button'); if (!b) return; sel = b.dataset.id; document.querySelectorAll('#pick button').forEach(x => x.classList.toggle('sel', x === b)); $('send').disabled = false; };
  $('send').onclick = async () => {
    if (!sel) return;
    if (Date.now() - lastSend < 3000) { $('res').className = 'msg err'; $('res').textContent = 'Kurz warten …'; return; }
    lastSend = Date.now(); $('send').disabled = true;
    const bits = PROG[sel].b;
    await flyAnim(bits);
    try { await DB.pushChat({n: ME.name, k: ME.key, b: bits}); $('res').className = 'msg ok'; $('res').textContent = 'Gesendet!'; }
    catch(e){ $('res').className = 'msg err'; $('res').textContent = 'Senden hat nicht geklappt – bitte noch einmal.'; }
    setTimeout(() => { const s = $('send'); if (s) s.disabled = !sel; }, 1500);
  };
}
function flyAnim(bits){
  return new Promise(res => {
    const ov = document.createElement('div'); ov.className = 'fly';
    ov.innerHTML = '<div class="cap" id="flyCap">Dein Bild: 8 Zeilen …</div>'; document.body.appendChild(ov);
    const vw = innerWidth, vh = innerHeight, cs = Math.min(34, (vw - 40) / 8), gx = (vw - 8*cs) / 2, gy = vh * 0.28;
    const lw = Math.min(12, (vw - 16) / 64), lx = (vw - 64*lw) / 2, ly = gy + 4*cs - cs/2;
    const sp = [];
    for (let i = 0; i < 64; i++) {
      const s = document.createElement('span'); s.textContent = bits[i];
      const left = gx + (i % 8) * cs, top = gy + ((i / 8) | 0) * cs;
      s.style.cssText = `left:${left}px;top:${top}px;width:${cs}px;height:${cs}px;line-height:${cs}px;font-size:${cs*0.75}px;${bits[i]==='1' ? 'background:#161a20;color:#fff;' : 'border:1px solid #bbb;'}`;
      s._l = left; s._t = top; ov.appendChild(s); sp.push(s);
    }
    setTimeout(() => {
      $('flyCap').textContent = 'Zeile für Zeile hintereinander …';
      sp.forEach((s, i) => { const r = (i / 8) | 0; s.style.transition = `transform .8s ease ${r * 110}ms, background .5s ${r*110}ms, border-color .5s`; s.style.transform = `translate(${lx + i*lw - s._l}px,${ly - s._t}px) scale(${lw / cs})`; s.style.background = 'transparent'; s.style.color = '#161a20'; s.style.border = '0'; });
    }, 1100);
    setTimeout(() => { $('flyCap').innerHTML = 'Eine lange Kette – ab in den Chat!<div style="font-size:13px;font-weight:400;margin-top:6px;word-break:break-all;padding:0 14px">Als Dezimalzahl: ' + decOf(bits) + '</div>'; }, 2400);
    setTimeout(() => { ov.style.transform = 'translateY(45vh) scale(.5)'; ov.style.opacity = '0'; }, 3000);
    setTimeout(() => { ov.remove(); res(); }, 3700);
  });
}

/* ================= Statistik / Rangliste ================= */
function statsHtml(users, meKey){
  const cols = TASKS.filter(t => t.type !== 'intro');
  const list = Object.entries(users || {}).map(([k, u]) => {
    const pg = u.prog || {}; const dn = cols.filter(t => pg[t.id] && pg[t.id].d);
    return {k, name: u.name || k, pg, done: dn.length, last: Math.max(0, ...dn.map(t => pg[t.id].t || 0))};
  });
  list.sort((a, b) => b.done - a.done || (a.last || 1e18) - (b.last || 1e18) || a.name.localeCompare(b.name, 'de'));
  const medal = ['🥇', '🥈', '🥉'];
  const rows = list.map((u, i) => `<tr class="${u.k === meKey ? 'me' : ''}"><td>${u.done && i < 3 ? medal[i] : i + 1}</td><td class="nm2">${esc(u.name)}${u.k === meKey ? ' ◀ du' : ''}</td><td><b>${u.done}/${cols.length}</b></td>${cols.map(t => { const p = u.pg[t.id]; return `<td class="sy" title="${esc(t.label)}">${p && p.d ? '■' : (p && okBits(p.b) && p.b.includes('1')) ? '◪' : '□'}</td>`; }).join('')}</tr>`).join('');
  const foot = cols.map(t => list.filter(u => u.pg[t.id] && u.pg[t.id].d).length);
  const full = list.filter(u => u.done === cols.length).length;
  return `<p class="small">${list.length} angemeldet · ${full} komplett fertig · ■ fertig · ◪ angefangen · □ offen · aktualisiert ${hhmm(Date.now())}</p>
    <div style="overflow-x:auto"><table class="stt"><thead><tr><th>#</th><th>Name</th><th>Summe</th>${cols.map(t => `<th>${esc(t.label)}</th>`).join('')}</tr></thead><tbody>${rows || `<tr><td colspan="${cols.length + 3}">Noch niemand angemeldet.</td></tr>`}</tbody>
    <tfoot><tr><td></td><td class="nm2">fertig</td><td></td>${foot.map(n => `<td>${n}</td>`).join('')}</tr></tfoot></table></div>`;
}
function renderStats(){
  shell(`<p><a href="#" id="back">← Menü</a></p><h1>🏆 Rangliste</h1><div id="stat">Lade …</div>`);
  $('back').onclick = e => { e.preventDefault(); go(renderMenu); };
  const load = async () => { try { const u = await DB.get('users'); const el = $('stat'); if (el) el.innerHTML = statsHtml(u, ME && ME.key); } catch(e){} };
  load(); every(5000, load);
}

/* ================= Lehrkraft ================= */
function renderTeacherGate(msg){
  ME = null;
  shell(`<h1>Lehrkraft</h1><p>Passwort:</p><input id="pw" type="password" class="nm" autocomplete="off"><button class="btn big" id="ok">Öffnen</button><div class="msg err" id="m">${msg || ''}</div><p class="small"><a href="#" id="bk">← zurück</a></p>`);
  const run = () => { if ($('pw').value === (TEST ? (CFG.teacherPwTest || 'test') : (CFG.teacherPw || 'hvh73'))) { sessionStorage.setItem(SK + 't', '1'); go(renderTeacher); } else $('m').textContent = 'Falsch.'; };
  $('ok').onclick = run; $('pw').addEventListener('keydown', e => { if (e.key === 'Enter') run(); }); $('bk').onclick = e => { e.preventDefault(); go(renderLogin); };
  $('pw').focus();
}
function renderTeacher(){
  if (sessionStorage.getItem(SK + 't') !== '1') return renderTeacherGate();
  ME = null;
  const qp = new URLSearchParams(location.search), keep = new URLSearchParams(); if (qp.get('db')) keep.set('db', qp.get('db')); 
  const link = location.origin + location.pathname + (keep.toString() ? '?' + keep.toString() : '');
  const cols = TASKS.filter(t => t.type !== 'intro');
  let tab = 'class', users = {};
  shell(`<h1>Lehreransicht</h1>
    ${DB.mode === 'local' ? `<div class="warn"><b>Testmodus:</b> In <code>config.js</code> ist noch keine Datenbank eingetragen. Die Schüler an anderen Geräten sind dann nicht sichtbar. Anleitung steht in <code>NOTIZEN.md</code>.</div>` : ''}
    <p>Schüler-Link: <input id="lk" readonly value="${esc(link)}" style="width:min(100%,440px);font:inherit;padding:4px"> <button class="btn" id="cp">Kopieren</button> <button class="btn alt" id="qrb">QR</button></p>
    <div id="qr" style="max-width:240px"></div>
    <div class="tabs"><button id="tC" class="on">👥 Klasse</button><button id="tH">💬 Chat live</button><button id="tS">🏆 Statistik</button><button id="tX">⚙ Mehr</button></div>
    <div id="pane"></div>`);
  $('cp').onclick = () => { $('lk').select(); try { navigator.clipboard.writeText(link); } catch(e){ document.execCommand('copy'); } $('cp').textContent = 'Kopiert ✔'; setTimeout(() => { const c = $('cp'); if (c) c.textContent = 'Kopieren'; }, 1500); };
  $('qrb').onclick = () => { const q = $('qr'); if (q.innerHTML) { q.innerHTML = ''; return; } try { const qr = qrcode(0, 'M'); qr.addData(link); qr.make(); q.innerHTML = qr.createSvgTag({cellSize: 6, margin: 2, scalable: true}); } catch(e){} };
  const setTab = t => { tab = t; [['C','class'],['H','chat'],['S','stat'],['X','more']].forEach(([x, n]) => $('t' + x).classList.toggle('on', n === t)); draw(); };
  $('tC').onclick = () => setTab('class'); $('tH').onclick = () => setTab('chat'); $('tS').onclick = () => setTab('stat'); $('tX').onclick = () => setTab('more');
  async function loadUsers(){ try { users = (await DB.get('users')) || {}; Object.keys(users).forEach(k => { if (!users[k] || typeof users[k] !== 'object') delete users[k]; }); if (tab === 'class') drawClass(); else if (tab === 'stat' && $('statBox')) $('statBox').innerHTML = statsHtml(users, null); } catch(e){ const p = $('upd'); if (p) p.textContent = '⚠ keine Verbindung'; } }
  function drawClass(){
    const ks = Object.keys(users).sort((a, b) => (users[a].name || a).localeCompare(users[b].name || b, 'de'));
    const rows = ks.map(k => {
      const u = users[k], pg = u.prog || {};
      const n = TASKS.filter(t => pg[t.id] && pg[t.id].d).length;
      const tds = cols.map(t => { const p = pg[t.id]; if (!p || !okBits(p.b) || !p.b.includes('1')) return '<td>–</td>'; return `<td><button data-u="${esc(k)}" data-t="${t.id}" title="${esc(t.label)}">${svgPic(p.b, 26)}<div>${p.d ? '✔' : '…'}</div></button></td>`; }).join('');
      return `<tr><td class="nm2"><button data-u="${esc(k)}">${esc(u.name || k)}</button></td>${tds}<td>${n}/${TASKS.length}</td><td>${ago(u.seen)}</td><td><button data-del="${esc(k)}" title="Schüler löschen">🗑</button></td></tr>`;
    }).join('');
    $('pane').innerHTML = `<p class="small" id="upd">${ks.length} Schüler · aktualisiert ${hhmm(Date.now())} · ✔ fertig, … angefangen</p>
      <div style="overflow-x:auto"><table class="t"><tr><th>Name</th>${cols.map(t => `<th>${esc(t.label)}</th>`).join('')}<th>Summe</th><th>zuletzt</th><th></th></tr>${rows || `<tr><td colspan="${cols.length + 4}">Noch niemand angemeldet.</td></tr>`}</table></div>`;
    $('pane').querySelectorAll('button[data-del]').forEach(b => b.onclick = async () => { const k = b.dataset.del; if (confirm('„' + ((users[k] && users[k].name) || k) + '“ wirklich löschen?')) { await DB.set('users/' + k, null); loadUsers(); } });
    $('pane').querySelectorAll('button[data-u]').forEach(b => b.onclick = () => showUser(b.dataset.u));
  }
  function showUser(k){
    const u = users[k]; if (!u) return; const pg = u.prog || {};
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = `<div><h2 style="margin-top:0">${esc(u.name || k)}</h2><p class="small">zuletzt aktiv ${ago(u.seen)}</p>
      <div style="display:flex;flex-wrap:wrap;gap:10px">${cols.filter(t => pg[t.id] && okBits(pg[t.id].b) && pg[t.id].b.includes('1')).map(t => `<div style="text-align:center">${svgPic(pg[t.id].b, 120)}<div class="small">${pg[t.id].d ? '✔' : '…'} ${esc(t.label)}</div></div>`).join('') || 'Noch keine Bilder.'}</div>
      <div class="row"><button class="btn alt" id="mc">Schließen</button><button class="btn alt" id="md">Schüler löschen</button></div></div>`;
    document.body.appendChild(m);
    m.onclick = e => { if (e.target === m) m.remove(); }; m.querySelector('#mc').onclick = () => m.remove();
    m.querySelector('#md').onclick = async () => { if (confirm('„' + (u.name || k) + '“ wirklich löschen?')) { await DB.set('users/' + k, null); m.remove(); loadUsers(); } };
  }
  function drawChat(){
    $('pane').innerHTML = `<div class="chat" id="tchat" style="height:60vh"></div><p class="small">Live – neue Nachrichten erscheinen automatisch, Bilder sind schon decodiert.</p>`;
    chatPoller($('tchat'), (k, m) => { const d = document.createElement('div'); d.className = 'tmsg'; d.innerHTML = `${svgPic(m.b, 64)}<div><b>${esc(m.n || '?')}</b> <span class="small">${m.t ? hhmm(m.t) : ''}</span><div class="bits">${esc(m.b)}</div><div class="dec">Dezimal: ${decOf(m.b)}</div></div>`; return d; });
  }
  function drawStat(){
    $('pane').innerHTML = `<div class="row"><button class="btn alt" id="fs">⛶ Vollbild für den Beamer</button></div><div id="statBox" class="statbig">${statsHtml(users, null)}</div>`;
    $('fs').onclick = () => { const el = $('statBox'); el.style.background = '#f4f5f7'; el.style.padding = '14px'; (el.requestFullscreen || el.webkitRequestFullscreen || function(){}).call(el); };
  }
  function drawMore(){
    $('pane').innerHTML = `<h2>Datensatz sichern</h2>
      <p class="small">Speichert alle Schüler mit Bildern und den ganzen Chat als Datei auf diesem Gerät.</p>
      <div class="row"><button class="btn" id="ex">💾 Alles speichern (Datei)</button></div>
      <h2>Datensatz laden</h2>
      <p class="small">Wähle eine zuvor gespeicherte Datei.</p>
      <label><input type="radio" name="lm" value="merge" checked> zu den vorhandenen Daten <b>hinzufügen</b> (Neueres gewinnt)</label><br>
      <label><input type="radio" name="lm" value="replace"> alles <b>ersetzen</b> (vorhandene Daten werden gelöscht)</label>
      <div class="row"><input type="file" id="fi" accept="application/json,.json"></div><div id="imsg" class="msg"></div>
      <h2>Löschen</h2>
      <p class="small">Einzelne Schüler löschst du in der Tabelle (🗑). Hier geht es um alles auf einmal.</p>
      <div class="row"><button class="btn alt" id="cc">Chat leeren</button><button class="btn alt" id="ca">Alle Schüler und Chat löschen</button></div><div id="dmsg" class="msg"></div>`;
    const flash = (id, t, cls) => { const e = $(id); if (e) { e.textContent = t; e.className = 'msg ' + (cls || ''); } };
    $('ex').onclick = async () => {
      try {
        const data = {format: 'bilder-codieren', saved: new Date().toISOString(), users: (await DB.get('users')) || {}, chat: (await DB.get('chat')) || {}};
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], {type: 'application/json'}));
        a.download = 'bilder-codieren-' + new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-') + '.json'; a.click();
      } catch(e){ flash('dmsg', 'Speichern nicht möglich (keine Verbindung).', 'err'); }
    };
    $('fi').onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      try {
        const d = JSON.parse(await f.text());
        if (d.format !== 'bilder-codieren' || typeof d.users !== 'object') throw new Error('x');
        const replace = document.querySelector('input[name=lm]:checked').value === 'replace';
        const nU = Object.keys(d.users || {}).length, nC = Object.keys(d.chat || {}).length;
        if (!confirm(`Datei laden: ${nU} Schüler, ${nC} Chat-Nachrichten.\n` + (replace ? 'ACHTUNG: Alle jetzigen Daten werden ersetzt.' : 'Die Daten werden hinzugefügt.'))) { e.target.value = ''; return; }
        if (replace) { await DB.set('users', d.users || null); await DB.set('chat', d.chat || null); }
        else {
          const cur = (await DB.get('users')) || {};
          for (const k in d.users) {
            const a = cur[k] || {}, b = d.users[k], prog = Object.assign({}, a.prog || {});
            for (const id in (b.prog || {})) if (!prog[id] || (b.prog[id].t || 0) > (prog[id].t || 0)) prog[id] = b.prog[id];
            await DB.set('users/' + k, Object.assign({}, a, b, {prog, seen: Math.max(a.seen || 0, b.seen || 0)}));
          }
          const cc = (await DB.get('chat')) || {};
          for (const k in (d.chat || {})) if (!cc[k]) await DB.set('chat/' + k, d.chat[k]);
        }
        flash('imsg', '✔ Geladen: ' + nU + ' Schüler, ' + nC + ' Nachrichten.', 'ok'); e.target.value = '';
      } catch(err){ flash('imsg', 'Diese Datei passt nicht (oder keine Verbindung).', 'err'); }
    };
    $('cc').onclick = async () => { if (confirm('Chat wirklich leeren?')) { try { await DB.clearChat(); flash('dmsg', 'Chat geleert.', 'ok'); } catch(e){ flash('dmsg', 'Hat nicht geklappt.', 'err'); } } };
    $('ca').onclick = async () => {
      if (!confirm('ALLE Schüler samt Bildern und den Chat löschen?\nTipp: Speichere vorher eine Datei.')) return;
      if (prompt('Zur Bestätigung bitte LÖSCHEN eintippen:') !== 'LÖSCHEN') { flash('dmsg', 'Abgebrochen.', ''); return; }
      try { await DB.set('users', null); await DB.clearChat(); flash('dmsg', 'Alles gelöscht.', 'ok'); } catch(e){ flash('dmsg', 'Hat nicht geklappt.', 'err'); }
    };
  }
  function draw(){ clearTimers(); every(5000, loadUsers); if (tab === 'class') { drawClass(); loadUsers(); } else if (tab === 'chat') drawChat(); else if (tab === 'stat') { drawStat(); loadUsers(); } else drawMore(); }
  draw();
}

/* ================= Start ================= */
(function init(){
  const q = new URLSearchParams(location.search);
  if (q.has('lehrer')) return sessionStorage.getItem(SK + 't') === '1' ? renderTeacher() : renderTeacherGate();
  const key = localStorage.getItem(SK + 'me'), nm = localStorage.getItem(SK + 'name');
  if (key && nm) { renderLogin(); $('nm').value = nm; login(nm, true); } else renderLogin();
})();
