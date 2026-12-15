'use strict';
/* Codes – kurz wiederholt (Stunde 1): Binär, Buchstaben, ASCII, Modell, Gerät als Übersetzer */
const CFG = window.BC_CONFIG || {};
const Q = new URLSearchParams(location.search);
const TEST = Q.has('test');
const ROOT = TEST ? 'bc/cwtest2' : 'bc/cw2';          // Firebase-Regel für "bc" deckt beides ab
const SK = TEST ? 'cwt2_' : 'cw2_';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const normName = n => String(n).trim().replace(/\s+/g, ' ');
const keyOf = n => normName(n).toLowerCase().replace(/[.$#\[\]\/]/g, '_');
const okBits = b => typeof b === 'string' && /^[01]{64}$/.test(b);
const sleep = ms => new Promise(r => setTimeout(r, ms));
function ago(t){ if(!t) return '–'; const s = Math.max(0, (Date.now()-t)/1000|0); if(s<60) return 'vor '+s+' s'; if(s<3600) return 'vor '+(s/60|0)+' min'; if(s<86400) return 'vor '+(s/3600|0)+' h'; return 'vor '+(s/86400|0)+' d'; }

/* ================= Speicher (Firebase REST oder lokal) ================= */
const DB = (() => {
  const qd = Q.get('db');
  const url = qd === 'local' ? '' : (qd || CFG.dbUrl || '');
  if (url) {
    const base = url.replace(/\/+$/, '');
    const u = p => base + '/' + ROOT + '/' + p + '.json';
    const chk = r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r; };
    return {
      mode: 'cloud',
      async get(p){ return (await chk(await fetch(u(p)))).json(); },
      async set(p, v){ await chk(await fetch(u(p), {method:'PUT', body: JSON.stringify(v)})); },
      async patch(p, v){ await chk(await fetch(u(p), {method:'PATCH', body: JSON.stringify(v)})); }
    };
  }
  const K = SK + 'local_db';
  const rd = () => { try { return JSON.parse(localStorage.getItem(K) || '{}'); } catch(e){ return {}; } };
  const wr = o => localStorage.setItem(K, JSON.stringify(o));
  const walk = (o, p) => { for (const k of p.split('/').filter(Boolean)) { if (o == null || typeof o !== 'object' || !(k in o)) return undefined; o = o[k]; } return o; };
  const parent = (root, p) => { const parts = p.split('/').filter(Boolean); const last = parts.pop(); let o = root; for (const k of parts) { if (typeof o[k] !== 'object' || o[k] === null) o[k] = {}; o = o[k]; } return [o, last]; };
  return {
    mode: 'local',
    async get(p){ const v = walk(rd(), p); return v === undefined ? null : v; },
    async set(p, v){ const r = rd(); const [par, k] = parent(r, p); if (v == null) delete par[k]; else par[k] = v; wr(r); },
    async patch(p, v){ const r = rd(); const [par, k] = parent(r, p); par[k] = Object.assign(par[k] || {}, v); wr(r); }
  };
})();

/* ================= Inhalte ================= */
const HERZ = '0110011011111111111111111111111101111110001111000001100000000000';
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const bin = (n, len) => n.toString(2).padStart(len, '0');
const STATIONS = [
  {id:'s1', label:'Rechnen mit 0 und 1', q:'Wie zählt der Computer?',
   merk:[{words:['Bits → Zahl:','Werte der Einsen','zusammenzählen.'], extra:['malnehmen.']},
         {words:['4 Bit','zählen','von 0 bis 15.'], extra:['bis 4.']}]},
  {id:'s2', label:'Buchstaben', q:'Wie wird aus einer Zahl ein Buchstabe?',
   merk:[{words:['Buchstabe','→ Nummer','→ Bits:','5 Bit reichen für A–Z.'], extra:['2 Bit reichen für A–Z.']}]},
  {id:'s3', label:'ASCII', q:'Wie macht es der echte Computer?',
   merk:[{words:['ASCII:','1 Zeichen','= 8 Bit,','Tabelle zum Nachschlagen.'], extra:['= 5 Bit,']}]},
  {id:'s4', label:'Das Modell', q:'Wie kommt eine Nachricht an?',
   merk:[{words:['Information','= Idee im Kopf,','Nachricht','= in Code verpackt.'], extra:['= das Kabel.']},
         {words:['Sender und Empfänger','brauchen','denselben Code.'], extra:['verschiedene Codes.']}]},
  {id:'s5', label:'Das Gerät dazwischen', q:'Was macht das Gerät in der Mitte?',
   merk:[{words:['Das Gerät','schlägt in der Tabelle nach:','codieren hin,','decodieren zurück.'], extra:['würfelt.']}]}
];
const SBY = Object.fromEntries(STATIONS.map(s => [s.id, s]));

/* ================= Zustand ================= */
let ME = null, PROG = {}, dirty = new Set(), syncState = 'ok', flushing = false;
function setSync(s){ syncState = s; const e = $('sync'); if (e) e.textContent = s==='ok' ? (DB.mode==='cloud' ? '☁ gespeichert' : '💾 lokal gespeichert') : s==='busy' ? '⏳ speichert …' : '⚠ offline – wird nachgeholt'; }
function shell(html){
  $('app').innerHTML = (TEST ? '<div class="testbar">🧪 Testversion – eigene Daten, getrennt von der Klasse</div>' : '') +
    `<div class="top"><b>🔤 Codes – kurz wiederholt</b><span class="sp"></span>${ME ? `<span id="sync" class="sync"></span><button class="lnk" id="menuBtn">Übersicht</button><span class="who">${esc(ME.name)}</span>` : ''}</div><main>${html}</main>`;
  if (ME) { setSync(syncState); $('menuBtn').onclick = () => go(renderMenu); }
}
function go(fn, ...a){ window.scrollTo(0, 0); fn(...a); }
function svgPic(b, size){
  let r = '';
  if (okBits(b)) for (let i = 0; i < 64; i++) if (b[i] === '1') r += `<rect x="${i%8}" y="${(i/8)|0}" width="1" height="1" fill="#161a20"/>`;
  return `<svg class="pic" width="${size}" height="${size}" viewBox="0 0 8 8" shape-rendering="crispEdges"><rect width="8" height="8" fill="#fff"/>${r}</svg>`;
}
function saveProg(id, patch){
  const old = PROG[id] || {};
  const n = Object.assign({}, old, patch, {t: Date.now()});
  if (patch.d && !old.d) n.t = Date.now();       // Zeitpunkt des Fertigwerdens
  else if (old.d && patch.d === undefined) n.t = old.t;
  PROG[id] = n;
  try { localStorage.setItem(SK + 'prog_' + ME.key, JSON.stringify(PROG)); } catch(e){}
  dirty.add(id); flush();
}
async function flush(){
  if (flushing || !ME) return; flushing = true;
  while (dirty.size) {
    setSync('busy');
    const id = [...dirty][0], sent = PROG[id];
    try { await DB.set(`users/${ME.key}/prog/${id}`, sent); if (PROG[id] === sent) dirty.delete(id); await DB.patch('users/' + ME.key, {seen: Date.now(), name: ME.name}); }
    catch(e){ setSync('off'); flushing = false; setTimeout(flush, 5000); return; }
  }
  setSync('ok'); flushing = false;
}

/* ================= Login ================= */
function renderLogin(msg){
  ME = null;
  shell(`<h1>Wer bist du?</h1>
    <p>Tippe deinen Namen. Warst du schon hier, tippe <b>genau denselben Namen</b> – dann geht es dort weiter.</p>
    <input id="nm" class="nm" maxlength="20" placeholder="Dein Name" autocomplete="off">
    <button class="btn big" id="go">Los geht's</button>
    <div id="lmsg" class="msg ${msg ? 'err' : ''}">${msg || ''}</div>
    ${DB.mode === 'local' ? '<div class="small">Testmodus: Daten bleiben nur auf diesem Gerät.</div>' : ''}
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
  const m = $('lmsg');
  if (!key) { m.className = 'msg err'; m.textContent = 'Bitte einen Namen eingeben.'; return; }
  let u = null;
  try { u = await DB.get('users/' + key); }
  catch(e){ m.className = 'msg err'; m.textContent = 'Keine Verbindung zur Datenbank. Bitte noch einmal versuchen.'; return; }
  const mine = localStorage.getItem(SK + 'me') === key;
  if (u && !mine && !confirmed) {
    m.className = 'msg';
    m.innerHTML = `<div class="card">Den Namen <b>${esc(u.name || name)}</b> gibt es schon (zuletzt aktiv ${ago(u.seen)}).<br>Bist du das?
      <div class="row"><button class="btn" id="yes">Ja, das bin ich</button><button class="btn alt" id="no">Nein, anderer Name</button></div></div>`;
    $('yes').onclick = () => login(name, true);
    $('no').onclick = () => { m.innerHTML = ''; $('nm').value = ''; $('nm').focus(); };
    return;
  }
  ME = {key, name: (u && u.name) || name};
  localStorage.setItem(SK + 'me', key);
  PROG = (u && u.prog) || {};
  try {
    const loc = JSON.parse(localStorage.getItem(SK + 'prog_' + key) || '{}');
    for (const id in loc) if (!PROG[id] || (loc[id].t || 0) > (PROG[id].t || 0)) { PROG[id] = loc[id]; dirty.add(id); }
  } catch(e){}
  try { await DB.patch('users/' + key, u ? {seen: Date.now(), name: ME.name} : {name: ME.name, seen: Date.now(), created: Date.now()}); } catch(e){ setSync('off'); }
  flush();
  go(renderMenu);
}

/* ================= Übersicht ================= */
function renderMenu(){
  const doneN = STATIONS.filter(s => PROG[s.id] && PROG[s.id].d).length + (PROG.ich && PROG.ich.d ? 1 : 0);
  const total = STATIONS.length + 1;
  const tile = (id, label, extra) => {
    const p = PROG[id]; const done = p && p.d; const started = p && !p.d;
    return `<button class="tile ${done ? 'done' : ''}" data-id="${id}"><span class="tt">${done ? '✔ ' : ''}${esc(label)}</span>${extra || ''}<span class="st">${done ? 'fertig' : started ? 'angefangen' : 'noch offen'}</span></button>`;
  };
  shell(`<h1>Hallo ${esc(ME.name)}!</h1>
    <div class="bar"><i style="width:${doneN / total * 100}%"></i></div><p class="small">${doneN} von ${total} fertig</p>
    <div class="grid">
      ${tile('ich', 'Mein Bild', PROG.ich && okBits(PROG.ich.b) ? svgPic(PROG.ich.b, 40) : '')}
      ${STATIONS.map((s, i) => tile(s.id, (i + 1) + '. ' + s.label)).join('')}
      <button class="tile" id="book"><span class="tt">📖 Mein Nachschlagewerk</span><span class="st">wächst mit</span></button>
    </div><p class="small" style="margin-top:24px"><a href="#" id="reset">Alles neu beginnen</a></p><div id="rmsg"></div>`);
  $('reset').onclick = e => { e.preventDefault(); $('rmsg').innerHTML = '<div class="card">Alle deine Antworten löschen?<div class="row"><button class="btn" id="ry">Ja, neu beginnen</button><button class="btn alt" id="rn">Nein</button></div></div>';
    $('rn').onclick = () => { $('rmsg').innerHTML = ''; };
    $('ry').onclick = async () => { PROG = {}; dirty.clear(); try { localStorage.removeItem(SK + 'prog_' + ME.key); await DB.set(`users/${ME.key}/prog`, null); } catch(err){} go(renderMenu); }; };
  document.querySelectorAll('.tile[data-id]').forEach(b => b.onclick = () => go(b.dataset.id === 'ich' ? renderPortrait : () => renderStation(b.dataset.id)));
  $('book').onclick = () => go(renderBookMine);
}

/* ================= Bausteine ================= */
function pixEditor(host, bits, cs, onChange){
  const b = bits.split('');
  host.className = 'prev'; host.style.setProperty('--cs', cs + 'px');
  host.innerHTML = '<div class="cell"></div>'.repeat(64);
  const cells = host.children;
  const paint = () => { for (let i = 0; i < 64; i++) cells[i].className = 'cell' + (b[i] === '1' ? ' b' : ''); };
  const at = ev => { const r = host.getBoundingClientRect(); const x = Math.floor((ev.clientX - r.left) / r.width * 8), y = Math.floor((ev.clientY - r.top) / r.height * 8); return (x < 0 || x > 7 || y < 0 || y > 7) ? -1 : y * 8 + x; };
  let val = null;
  host.addEventListener('pointerdown', ev => { const c = at(ev); if (c < 0) return; ev.preventDefault(); val = b[c] === '1' ? '0' : '1'; b[c] = val; try { host.setPointerCapture(ev.pointerId); } catch(e){} paint(); onChange(b.join('')); });
  host.addEventListener('pointermove', ev => { if (val === null) return; const c = at(ev); if (c < 0 || b[c] === val) return; b[c] = val; paint(); onChange(b.join('')); });
  const end = () => { val = null; };
  host.addEventListener('pointerup', end); host.addEventListener('pointercancel', end);
  paint();
  return {get: () => b.join(''), clear: () => { b.fill('0'); paint(); onChange(b.join('')); }};
}
function switches(host, weights, onChange, startBits){
  const n = weights.length, b = (startBits || '0'.repeat(n)).split('');
  host.className = 'sw';
  host.innerHTML = weights.map((w, i) => `<div class="swc"><span class="w">${w}</span><button class="sb" data-i="${i}" aria-label="Stelle mit Wert ${w}">0</button></div>`).join('');
  const btns = host.querySelectorAll('.sb');
  const paint = () => btns.forEach((x, i) => { x.textContent = b[i]; x.classList.toggle('on', b[i] === '1'); });
  btns.forEach((x, i) => x.onclick = () => { b[i] = b[i] === '1' ? '0' : '1'; paint(); onChange(b.join('')); });
  paint();
  return {get: () => b.join('')};
}
function shuffle(a){ a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
function puzzle(host, p, solved, onSolved){
  if (solved) { host.innerHTML = `<div class="merk">📌 ${esc(p.words.join(' '))}</div>`; return; }
  let pool = shuffle([...p.words, ...p.extra]); let tries = 0;
  while (pool.join('|').startsWith(p.words.join('|')) && tries++ < 20) pool = shuffle(pool);
  let seq = [];
  const draw = () => {
    host.innerHTML = `<div class="pz"><div class="line">${seq.length ? seq.map((w, i) => `<button class="chip sel" data-s="${i}">${esc(w)}</button>`).join('') : '<span class="small">Tippe die Wörter in der richtigen Reihenfolge an.</span>'}</div>
      ${pool.filter(w => !seq.includes(w)).map(w => `<button class="chip" data-w="${esc(w)}">${esc(w)}</button>`).join('')}</div><div class="fb" id="pzfb"></div>`;
    host.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { seq.push(pool.find(w => esc(w) === b.dataset.w)); check(); });
    host.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { seq.splice(+b.dataset.s, 1); draw(); });
  };
  const check = () => {
    draw();
    if (seq.length < p.words.length) return;
    if (seq.join('|') === p.words.join('|')) { host.innerHTML = `<div class="merk">📌 ${esc(p.words.join(' '))}</div>`; onSolved(); }
    else { const l = host.querySelector('.line'); l.classList.add('shake'); host.querySelector('#pzfb').textContent = '✕ Noch nicht. Tippe ein Wort an, um es zurückzunehmen.'; }
  };
  draw();
}
function firstLetter(){ const t = ME.name.normalize('NFD').replace(/[^A-Za-z]/g, ''); return (t[0] || 'M').toUpperCase(); }
function alphaGrid(hl){ return `<div class="alpha">${[...ABC].map((c, i) => `<div class="${hl === c ? 'hl' : ''}"><b>${c}</b><span>${i + 1}</span></div>`).join('')}</div>`; }
function asciiTable(hl){ return `<div class="atab"><table><tr><th>Zeichen</th><th>Nr.</th><th>8 Bit</th></tr>${[...ABC].map((c, i) => `<tr class="${hl === c ? 'hl' : ''}"><td><b>${c}</b></td><td>${65 + i}</td><td class="mono">${bin(65 + i, 8)}</td></tr>`).join('')}</table></div>`; }

/* ---------- Aufgabenfolge: erledigte klein, aktuelle offen, spätere noch versteckt ---------- */
function runTasks(host, id, tasks, afterAll){
  const A = () => (PROG[id] && PROG[id].a) || {};
  const draw = () => {
    const s = A().s || [];
    host.innerHTML = '';
    let active = -1;
    tasks.forEach((t, i) => {
      if (s[i]) { const d = document.createElement('div'); d.className = 'task done'; d.innerHTML = `✔ ${t.short || t.title}`; host.appendChild(d); }
      else if (active < 0) { active = i; const d = document.createElement('div'); d.className = 'task'; d.innerHTML = `<h3>${t.title}</h3>`; host.appendChild(d);
        const body = document.createElement('div'); d.appendChild(body);
        t.build(body, () => { const a = Object.assign({}, A()); a.s = (a.s || []).slice(); a.s[i] = 1; saveProg(id, {a}); draw(); });
      }
    });
    if (active < 0) afterAll();
  };
  draw();
}
function answerTask(body, expected, opts, ok){
  opts = opts || {};
  body.innerHTML = `${opts.pre || ''}<input class="inp ${opts.wide ? 'wide' : ''}" id="ans" maxlength="${opts.max || 12}" autocomplete="off" inputmode="${opts.mode || 'text'}"> <button class="btn" id="chk">Prüfen</button><div class="fb" id="fb"></div>`;
  const run = () => {
    const v = $('ans').value.trim().toUpperCase().replace(/\s+/g, ' ');
    const exp = [].concat(expected).map(x => String(x).toUpperCase());
    if (exp.includes(v)) { $('fb').textContent = '✔ Richtig!'; setTimeout(ok, 450); }
    else $('fb').textContent = '✕ Noch nicht. ' + (opts.hint || 'Schau noch einmal genau hin.');
  };
  $('chk').onclick = run; $('ans').addEventListener('keydown', e => { if (e.key === 'Enter') run(); });
}
function switchTask(body, weights, target, hint, ok, preFn){
  body.innerHTML = '<div id="swh"></div><div class="fb" id="fb"></div>';
  const check = b => { if (parseInt(b, 2) === target) { $('fb').textContent = '✔ Richtig!'; setTimeout(ok, 500); } else $('fb').textContent = ''; };
  const sw = switches($('swh'), weights, b => { check(b); if (preFn) preFn(b); });
  if (hint) body.insertAdjacentHTML('beforeend', `<div class="small">${hint}</div>`);
  return sw;
}


/* ---------- Senden-Aufgabe: Sender codiert, Empfänger decodiert ---------- */
const spaced = b => b.split('').join(' ');
function calcStr(bits, W){ const parts = bits.split('').map((c, i) => c === '1' ? W[i] : 0); return parts.join(' + ') + ' = ' + parts.reduce((a, b) => a + b, 0); }
async function fly(trk, tb, text){
  tb.textContent = text; tb.style.transition = 'none'; tb.style.transform = 'translateX(-120%)'; void tb.offsetWidth;
  tb.style.transition = 'transform .9s linear'; tb.style.transform = 'translateX(' + (trk.clientWidth + 20) + 'px)';
  await sleep(1000);
}
function wrow(W, bits, withInputs, pre){
  return `<div class="sw">${W.map((w, i) => `<div class="swc"><span class="w">${w}</span><div class="sb ${bits[i] === '1' ? 'on' : ''}" style="cursor:default">${bits[i]}</div>${withInputs ? `<input class="inp cin" data-i="${i}" maxlength="2" inputmode="numeric" autocomplete="off" ${i === 0 ? `value="${pre}" readonly` : ''} style="width:54px;text-align:center;padding:4px 0">` : ''}</div>`).join('')}</div>`;
}
function transferTask(body, c){
  const W = c.weights, n = c.value, L = c.letter;
  const bitsOf = bin(n, W.length);
  body.innerHTML = `<div class="card"><h4 style="margin:0 0 4px">Sender</h4>
    ${c.kind === 'enc'
      ? `<p style="margin:2px 0">${L ? `Der Buchstabe <b>${L}</b> soll verschickt werden. Suche seine Nummer in der Tabelle, dann <b>codiere</b> sie:` : `Die Zahl <b>${n}</b> soll verschickt werden. <b>Codiere</b> sie mit den Schaltern:`}</p><div id="swh"></div><div class="mono" id="calc"></div>`
      : `<p style="margin:2px 0">Diese Bits werden verschickt:</p>${wrow(W, bitsOf, false)}`}
    <button class="btn" id="snd">Absenden ▶</button></div>
    <div class="track" id="trk"><span id="tb"></span></div>
    <div class="card" id="rx"><h4 style="margin:0 0 4px">Empfänger</h4><div id="rbody" class="small">wartet auf die Nachricht …</div></div><div class="fb" id="fb"></div>`;
  let sw = null, busy = false;
  if (c.kind === 'enc') {
    sw = switches($('swh'), W, b => { $('calc').textContent = calcStr(b, W); });
    $('calc').textContent = calcStr('0'.repeat(W.length), W);
  }
  $('snd').onclick = async () => {
    if (busy) return;
    const bits = c.kind === 'enc' ? sw.get() : bitsOf;
    if (c.kind === 'enc' && parseInt(bits, 2) !== n) { $('fb').textContent = '✕ Das sind ' + parseInt(bits, 2) + ', nicht ' + n + '. Stelle die Schalter um.'; return; }
    busy = true; $('fb').textContent = ''; $('snd').disabled = true;
    await fly($('trk'), $('tb'), spaced(bits));
    if (c.kind === 'enc') {
      $('rbody').innerHTML = `<span class="mono">${spaced(bits)}</span> kommt an. Der Empfänger <b>decodiert</b>:<div class="mono">${calcStr(bits, W)}${L ? ' → ' + L : ''}</div>✔ Angekommen: <b>${L || n}</b>`;
      setTimeout(c.ok, 1800);
    } else {
      $('rbody').innerHTML = `Es kommt an. Der Empfänger muss <b>decodieren</b>.${wrow(W, bits, !!c.guided, 0)}
        ${c.guided ? '<div class="small">Unter jede Stelle: ihr Wert, wenn dort eine 1 steht. Bei einer 0 steht dort 0.</div>' : '<div class="small">Zähle die Werte zusammen, wo eine 1 steht.</div>'}
        <div class="row">Zahl: <input class="inp" id="sum" maxlength="3" inputmode="numeric" style="width:5ch">${L ? ` Buchstabe: <input class="inp" id="let" maxlength="1" style="width:3ch">` : ''} <button class="btn" id="chk">Prüfen</button></div>`;
      $('chk').onclick = () => {
        const exp = bitsOf.split('').map((b, i) => b === '1' ? W[i] : 0);
        const cin = [...document.querySelectorAll('.cin')];
        if (c.guided && !cin.every((x, i) => x.value.trim() === String(exp[i]))) { $('fb').textContent = '✕ Prüfe die Zahlen unter den Stellen: nur dort, wo eine 1 steht, zählt der Wert.'; return; }
        if ($('sum').value.trim() !== String(n)) { $('fb').textContent = '✕ Die Summe stimmt noch nicht. Zähle alle Werte zusammen.'; return; }
        if (L && $('let').value.trim().toUpperCase() !== L) { $('fb').textContent = '✕ Zahl stimmt. Welcher Buchstabe hat diese Nummer? Schau in die Tabelle.'; return; }
        $('fb').textContent = '✔ Richtig decodiert!'; setTimeout(c.ok, 900);
      };
    }
    busy = false;
  };
}

/* ================= Station ================= */
function renderStation(id){
  const st = SBY[id], n = STATIONS.indexOf(st) + 1;
  shell(`<p class="small">Station ${n} von ${STATIONS.length}</p><h1>${esc(st.q)}</h1><div id="intro"></div><div id="tasks"></div><div id="merks"></div><div id="fin"></div>`);
  BUILD[id]($('intro'), $('tasks'), () => merksaetze(st));
}
function merksaetze(st){
  const A = () => (PROG[st.id] && PROG[st.id].a) || {};
  const host = $('merks'); host.innerHTML = '';
  const box = document.createElement('div'); box.className = 'merkbox';
  box.innerHTML = '<h3>📌 Merke</h3>'; host.appendChild(box);
  const m = (A().m || []);
  let shown = 0;
  const parts = st.merk.map((p, i) => { const d = document.createElement('div'); box.appendChild(d); return d; });
  const next = () => {
    const mm = A().m || [];
    const idx = st.merk.findIndex((p, i) => !mm[i]);
    parts.forEach((d, i) => { d.innerHTML = ''; if (mm[i]) puzzle(d, st.merk[i], true); else if (i === idx) puzzle(d, st.merk[i], false, () => { const a = Object.assign({}, A()); a.m = (a.m || []).slice(); a.m[i] = 1; saveProg(st.id, {a}); next(); }); });
    if (idx < 0) finish(st);
  };
  next();
}
function finish(st){
  if (!(PROG[st.id] && PROG[st.id].d)) saveProg(st.id, {d: 1});
  const i = STATIONS.indexOf(st), nx = STATIONS[i + 1];
  $('fin').innerHTML = `<div class="card">✔ <b>Station fertig.</b> Dein Merksatz steht jetzt im Nachschlagewerk.
    <div class="row">${nx ? `<button class="btn big" id="nxt">Weiter: ${esc(nx.label)}</button>` : `<button class="btn big" id="bk">📖 Zum Nachschlagewerk</button>`}<button class="btn alt" id="ov">Übersicht</button></div></div>`;
  if (nx) $('nxt').onclick = () => go(renderStation, nx.id); else $('bk').onclick = () => go(renderBookMine);
  $('ov').onclick = () => go(renderMenu);
}

/* ---------- Station 1: Binär ---------- */
const W4 = [8, 4, 2, 1], W5 = [16, 8, 4, 2, 1];
const BUILD = {};
BUILD.s1 = (intro, host, after) => {
  intro.innerHTML = `<p>Ein <b>Bit</b> ist 0 oder 1. Über jedem Bit steht sein Wert. Wo eine 1 steht, zählt der Wert.</p>
    <div class="ex">Beispiel: Die <b>5</b> codieren: <span class="mono"><b>0 1 0 1</b></span><br>Der Empfänger decodiert: <span class="mono">0 + 4 + 0 + 1 = 5</span></div>`;
  runTasks(host, 's1', [
    {title: 'Codieren: Die <b>6</b> verschicken.', short: 'Die 6 codiert und verschickt', build: (b, ok) => transferTask(b, {kind: 'enc', value: 6, weights: W4, ok})},
    {title: 'Codieren: Die <b>11</b> verschicken.', short: 'Die 11 codiert und verschickt', build: (b, ok) => transferTask(b, {kind: 'enc', value: 11, weights: W4, ok})},
    {title: 'Decodieren: Es kommt <span class="mono"><b>0 1 1 1</b></span> an.', short: '0111 decodiert = 7', build: (b, ok) => transferTask(b, {kind: 'dec', value: 7, weights: W4, guided: true, ok})},
    {title: 'Decodieren: Es kommt <span class="mono"><b>1 0 0 1</b></span> an.', short: '1001 decodiert = 9', build: (b, ok) => transferTask(b, {kind: 'dec', value: 9, weights: W4, guided: false, ok})}
  ], after);
};
/* ---------- Station 2: Buchstaben ---------- */
BUILD.s2 = (intro, host, after) => {
  intro.innerHTML = `<p>Die Code-Tabelle sagt: jeder Buchstabe hat eine Nummer. Die Nummer wird mit 5 Bit verschickt.</p>${alphaGrid('C')}
    <div class="ex">Beispiel: <b>C</b> → Nummer 3 → <span class="mono"><b>0 0 0 1 1</b></span><br>Der Empfänger decodiert: <span class="mono">0 + 0 + 0 + 2 + 1 = 3</span> → <b>C</b></div>`;
  const L = firstLetter();
  runTasks(host, 's2', [
    {title: 'Codieren: Den Buchstaben <b>E</b> verschicken.', short: 'E codiert und verschickt', build: (b, ok) => transferTask(b, {kind: 'enc', value: 5, letter: 'E', weights: W5, ok})},
    {title: 'Decodieren: Es kommt <span class="mono"><b>0 1 0 0 1</b></span> an.', short: '01001 decodiert = I', build: (b, ok) => transferTask(b, {kind: 'dec', value: 9, letter: 'I', weights: W5, guided: true, ok})},
    {title: `Codieren: Dein Anfangsbuchstabe <b>${L}</b>.`, short: `${L} codiert und verschickt`, build: (b, ok) => transferTask(b, {kind: 'enc', value: ABC.indexOf(L) + 1, letter: L, weights: W5, ok})}
  ], after);
};
/* ---------- Station 3: ASCII ---------- */
BUILD.s3 = (intro, host, after) => {
  intro.innerHTML = `<p>Echte Computer benutzen <b>ASCII</b>. Hier nur nachschlagen, nichts rechnen.</p>${asciiTable('A')}
    <div class="ex">Beispiel: <b>A</b> = 65 → <span class="mono"><b>01000001</b></span></div>
    <p class="small">8 Bit reichen für 256 Zeichen: auch a–z, Ziffern, ! und ?</p>`;
  runTasks(host, 's3', [
    {title: 'Suche <b>K</b> in der Tabelle. Tippe die 8 Bit ab.', short: 'K = 01001011', build: (b, ok) => answerTask(b, '01001011', {wide: true, max: 8, mode: 'numeric', hint: 'Zeile K, ganz rechts.'}, ok)},
    {title: 'Welcher Buchstabe ist <span class="mono"><b>01010011</b></span>?', short: '01010011 = S', build: (b, ok) => answerTask(b, 'S', {max: 1, hint: 'Von rechts nach links in der Spalte „8 Bit“ suchen.'}, ok)}
  ], after);
};

/* ---------- Modell (Bild + Felder) ---------- */
const HEART_A = 'M12 21 C4 14 1 9 1 6 C1 3 3.5 1 6.5 1 C9 1 11 2.5 12 5 C13 2.5 15 1 17.5 1 C20.5 1 23 3 23 6 C23 9 20 14 12 21 Z';
const HEART_B = 'M12 21 C5 15 0.5 10.5 2 5.5 C3 2 7.5 0.5 10.5 3 C11.2 3.6 11.7 4.3 12 5 C13 2.2 16.5 0.8 19.5 2.2 C23 4 23.2 8 20 12.5 C18 15.5 15 18.5 12 21 Z';
const SLOTS = [
  {id:'info1', x:12, y:3.4, a:'Information'}, {id:'info2', x:88, y:3.4, a:'Information'},
  {id:'send', x:12, y:66, a:'Sender'}, {id:'empf', x:88, y:66, a:'Empfänger'},
  {id:'cod', x:33, y:33.5, a:'codieren'}, {id:'dec', x:67, y:33.5, a:'decodieren'},
  {id:'nach', x:50, y:25, a:'Nachricht'}, {id:'kanal', x:50, y:52, a:'Kanal'},
  {id:'code', x:50, y:63.5, a:'Code', pre:'gemeinsamer ', w:30}
];
function modelSvg(){
  const person = x => `<circle cx="${x}" cy="41" r="4" fill="#fff" stroke="#161a20" stroke-width=".7"/><rect x="${x-5.5}" y="46" width="11" height="13" rx="3" fill="#fff" stroke="#161a20" stroke-width=".7"/>`;
  const bubble = (x, heart) => `<ellipse cx="${x}" cy="17.5" rx="10.5" ry="9" fill="#fff" stroke="#161a20" stroke-width=".7"/><circle cx="${x}" cy="29" r="1.4" fill="#fff" stroke="#161a20" stroke-width=".6"/><circle cx="${x}" cy="33.5" r="1" fill="#fff" stroke="#161a20" stroke-width=".5"/>${heart}`;
  const hA = `<g transform="translate(6.3 10) scale(.5)"><path d="${HEART_A}" fill="#fff" stroke="#161a20" stroke-width="1.4" stroke-linejoin="round"/></g>`;
  const hB = `<g id="hB" transform="translate(82.6 10.2) rotate(-8 6 5) scale(.48)"><path d="${HEART_B}" fill="#fff" stroke="#161a20" stroke-width="1.4" stroke-linejoin="round"/><path d="M5 6 C5.5 4.5 7 4 8.5 4.6" fill="none" stroke="#161a20" stroke-width="1.2" stroke-linecap="round"/></g>`;
  return `<svg viewBox="0 0 100 70" aria-hidden="true">
    ${person(12)}${person(88)}${bubble(12, hA)}${bubble(88, '<g id="rb">' + hB + '</g>')}
    <rect x="27" y="37" width="14" height="11" rx="1.5" fill="#fff" stroke="#161a20" stroke-width=".8"/><rect x="29" y="39" width="10" height="6" fill="#fff" stroke="#161a20" stroke-width=".4"/>
    <rect x="59" y="37" width="14" height="11" rx="1.5" fill="#fff" stroke="#161a20" stroke-width=".8"/><rect x="61" y="39" width="10" height="6" fill="#fff" stroke="#161a20" stroke-width=".4"/>
    <path d="M18 43 H26" stroke="#161a20" stroke-width=".9" marker-end="url(#ah)"/><path d="M74 43 H82" stroke="#161a20" stroke-width=".9" marker-end="url(#ah)"/>
    <line x1="41" y1="42.5" x2="59" y2="42.5" stroke="#161a20" stroke-width="1.2" stroke-dasharray="2 1.2"/>
    <path d="M33 48 L45 58 M67 48 L55 58" stroke="#161a20" stroke-width=".5" stroke-dasharray="1 1"/>
    <defs><marker id="ah" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0 L6 3 L0 6 z" fill="#161a20"/></marker></defs>
    <g id="scrL"></g><g id="scrR"></g><g id="msgG" style="transition:transform .9s linear"></g>
  </svg>`;
}
function modelHtml(state){            // state: 'task' (leere Felder) | 'filled'
  return `<div class="model" id="model">${modelSvg()}${SLOTS.map(s => state === 'filled'
    ? `<div class="slot static" style="left:${s.x}%;top:${s.y / 70 * 100}%${s.w ? ';width:' + s.w + '%' : ''}">${(s.pre || '') + s.a}</div>`
    : `<button class="slot empty" data-id="${s.id}" style="left:${s.x}%;top:${s.y / 70 * 100}%${s.w ? ';width:' + s.w + '%' : ''}">${s.pre || ''}…</button>`).join('')}</div>`;
}
BUILD.s4 = (intro, host, after) => {
  intro.innerHTML = '<p>Zwei Menschen, dazwischen Geräte. Baue das Modell zusammen.</p>';
  runTasks(host, 's4', [
    {title: 'Schau zu: Ein Herz wird verschickt.', short: 'Zugeschaut: Herz verschickt', build: (b, ok) => { b.innerHTML = '<p>Gleich siehst du, wie ein Herz vom Sender zum Empfänger kommt. Es dauert etwas. Lies mit!</p><button class="btn big" id="st">▶ Start</button>'; $('st').onclick = () => heartShow(ok); }},
    {title: 'Beschrifte das Bild.', short: 'Modell beschriftet', build: (b, ok) => labelTask(b, ok)},
    {title: 'Schicke ein Herz. Stelle den Code ein.', short: 'Herz geschickt, Code ausprobiert', build: (b, ok) => sendTask(b, ok)}
  ], after);
};
function labelTask(body, ok){
  const words = ['Information', 'codieren', 'Nachricht', 'Kanal', 'decodieren', 'Sender', 'Empfänger', 'Code'];
  body.innerHTML = `<div class="chips" id="lch">${shuffle(words).map(w => `<button class="chip" data-w="${w}">${w}</button>`).join('')}</div>${modelHtml('task')}
    <div class="small">Tippe erst ein Wort an, dann ein Feld. Das Feld oben beim Gedanken heißt auf beiden Seiten gleich.</div><div class="fb" id="fb"></div>`;
  let sel = null; const got = {};
  body.querySelectorAll('.chip').forEach(c => c.onclick = () => { body.querySelectorAll('.chip').forEach(x => x.classList.remove('sel')); sel = c.dataset.w; c.classList.add('sel'); });
  body.querySelectorAll('.slot').forEach(sl => sl.onclick = () => {
    if (!sel) { $('fb').textContent = 'Wähle zuerst ein Wort.'; return; }
    const def = SLOTS.find(s => s.id === sl.dataset.id);
    got[def.id] = sel; sl.classList.remove('empty', 'good', 'bad'); sl.textContent = (def.pre || '') + sel;
    sl.classList.add(sel === def.a ? 'good' : 'bad');
    if (SLOTS.every(s => got[s.id] === s.a)) { $('fb').textContent = '✔ Das Modell stimmt!'; setTimeout(ok, 700); }
    else { const bad = SLOTS.filter(s => got[s.id] && got[s.id] !== s.a).length; $('fb').textContent = bad ? '✕ ' + bad + ' Feld(er) stimmen noch nicht (durchgestrichen). Tippe sie neu an.' : ''; }
  });
}
/* ---------- Senden-Experiment ---------- */
const CODES = {pixel: 'Pixel-Herz', wort: 'Wort „Herz“', bits: '0 und 1'};
function msgSvg(code){
  if (code === 'pixel') { let r = ''; for (let i = 0; i < 64; i++) if (HERZ[i] === '1') r += `<rect x="${(i % 8) * .85}" y="${((i / 8) | 0) * .85}" width=".85" height=".85" fill="#161a20"/>`; return `<g transform="translate(-3.4 -3.4)">${r}</g>`; }
  if (code === 'wort') return '<text x="0" y="1.5" text-anchor="middle" font-size="4.6" font-weight="800" font-family="system-ui">Herz</text>';
  return `<text x="0" y="-0.3" text-anchor="middle" font-size="2.7" font-weight="800" font-family="monospace">01100110</text><text x="0" y="2.8" text-anchor="middle" font-size="2.7" font-weight="800" font-family="monospace">11111111</text>`;
}
function sendTask(body, ok){
  body.innerHTML = `${modelHtml('filled')}
    <div class="codes"><b>Sender-Code:</b>${Object.keys(CODES).map(k => `<button class="chip" data-s="${k}">${CODES[k]}</button>`).join('')}</div>
    <div class="codes"><b>Empfänger-Code:</b>${Object.keys(CODES).map(k => `<button class="chip" data-r="${k}">${CODES[k]}</button>`).join('')}</div>
    <div class="row"><button class="btn big" id="send">Senden ▶</button></div>
    <div class="fb" id="fb"></div><div class="small">Probiere beides aus: gleicher Code und verschiedene Codes.</div>`;
  let cs = 'pixel', cr = 'pixel', okSend = false, badSend = false, busy = false;
  const mark = () => body.querySelectorAll('.chip').forEach(c => c.classList.toggle('sel', c.dataset.s === cs || c.dataset.r === cr));
  body.querySelectorAll('[data-s]').forEach(c => c.onclick = () => { cs = c.dataset.s; mark(); });
  body.querySelectorAll('[data-r]').forEach(c => c.onclick = () => { cr = c.dataset.r; mark(); });
  mark();
  const hB = $('hB').outerHTML;
  $('rb').innerHTML = '';                                    // rechts zuerst leer
  $('send').onclick = async () => {
    if (busy) return; busy = true; $('send').disabled = true;
    $('fb').textContent = ''; $('rb').innerHTML = '';
    const L = $('scrL'), R = $('scrR'), M = $('msgG');
    L.innerHTML = `<g transform="translate(34 42)">${msgSvg(cs)}</g>`; R.innerHTML = '';
    await sleep(700);
    M.style.transition = 'none'; M.style.transform = 'translate(0px,0px)'; M.innerHTML = `<g transform="translate(34 42)">${msgSvg(cs)}</g>`;
    void M.getBoundingClientRect(); M.style.transition = 'transform .9s linear'; M.style.transform = 'translate(32px,0px)';
    L.innerHTML = '';
    await sleep(1000);
    M.innerHTML = ''; M.style.transform = 'translate(0px,0px)';
    R.innerHTML = `<g transform="translate(66 42)">${msgSvg(cs)}</g>`;
    await sleep(700);
    if (cs === cr) { $('rb').innerHTML = hB; okSend = true; $('fb').textContent = '✔ Es kommt ein Herz an. (Ein anderes gemalt, aber dasselbe gemeint.)'; }
    else { badSend = true; $('rb').innerHTML = '<text x="88" y="21.5" text-anchor="middle" font-size="12" font-weight="800">?</text>'; $('fb').textContent = '✕ Der Empfänger versteht nichts. Er benutzt einen anderen Code.'; }
    R.innerHTML = ''; busy = false; $('send').disabled = false;
    if (okSend && badSend) setTimeout(ok, 1500);
  };
}

/* ---------- Langsame Animation: Herz -> 64 Felder -> Kette -> Kabel -> Felder -> Herz ---------- */
function heartShow(onFinish){
  const B = HERZ, cs = 4, K = .62, X0L = 10, X0R = 58, Y0 = 29;
  const chx = i => 6 + (i & 31) * 2.8, chy = i => 64 + (i >> 5) * 5.6;
  const terms = ['Information', 'codieren', 'Nachricht', 'Kanal', 'decodieren', 'Information'];
  const STAGES = [
    {t: 0, d: 4500, c: 'Der Sender denkt an ein Herz. Das ist die Information.'},
    {t: 1, d: 5500, c: 'Codieren: Das Herz wird ein Bild aus 64 Feldern. Schwarz = 1, weiß = 0.'},
    {t: 2, d: 9000, c: 'Die Zeilen werden hintereinandergehängt. Eine lange Kette aus 0 und 1 – das ist die Nachricht.'},
    {t: 3, d: 6000, c: 'Die Kette reist durchs Kabel. Das Kabel ist der Kanal. Es gibt nur 0 und 1.'},
    {t: 4, d: 9000, c: 'Decodieren: Der Empfänger legt die Kette wieder in Zeilen.'},
    {t: 4, d: 4500, c: 'Aus 0 und 1 werden wieder schwarze und weiße Felder.'},
    {t: 5, d: 6000, c: 'Der Empfänger sieht ein Herz. Gleiche Idee, anderes Bild.'}
  ];
  const cell = (side, i) => `<g class="c ${B[i] === '1' ? 'one' : ''}" data-s="${side}" data-i="${i}"><rect width="${cs}" height="${cs}"/><text x="${cs / 2}" y="${cs * .72}" text-anchor="middle" font-size="${cs * .72}" font-family="ui-monospace,Menlo,monospace" font-weight="800">${B[i]}</text></g>`;
  const heart = (d, tf, id, extra) => `<g ${id ? `id="${id}"` : ''} transform="${tf}"><path d="${d}" fill="#fff" stroke="#161a20" stroke-width="1.4" stroke-linejoin="round"/>${extra || ''}</g>`;
  const ov = document.createElement('div'); ov.className = 'show';
  ov.innerHTML = `<div class="showbox"><div class="terms" id="terms">${terms.map((t, i) => `<span data-i="${i}">${t}</span>`).join('<i>→</i>')}</div>
    <svg viewBox="0 0 100 79" id="ssvg">
      <ellipse cx="24" cy="12" rx="18" ry="10" fill="#fff" stroke="#161a20" stroke-width=".6"/><ellipse cx="76" cy="12" rx="18" ry="10" fill="#fff" stroke="#161a20" stroke-width=".6"/>
      ${heart(HEART_A, 'translate(16.6 5.4) scale(.62)')}
      <g id="hb" style="opacity:0;transition:opacity 1.5s">${heart(HEART_B, 'translate(68.8 5.6) rotate(-8 6 5) scale(.6)', '', '<path d="M5 6 C5.5 4.5 7 4 8.5 4.6" fill="none" stroke="#161a20" stroke-width="1.2" stroke-linecap="round"/>')}</g>
      <text x="24" y="26.2" text-anchor="middle" font-size="3" font-weight="800" font-family="system-ui">Sender</text><text x="76" y="26.2" text-anchor="middle" font-size="3" font-weight="800" font-family="system-ui">Empfänger</text>
      <line x1="4" y1="76" x2="96" y2="76" stroke="#161a20" stroke-width=".6" stroke-dasharray="2 1"/>
      <rect id="win" x="0" y="0" width="12" height="11.6" rx="1.5" fill="none" stroke="#161a20" stroke-width=".5"/>
      ${[...Array(64)].map((_, i) => cell('L', i)).join('')}${[...Array(64)].map((_, i) => cell('R', i)).join('')}
    </svg>
    <div class="cap2" id="cap2"></div>
    <div class="row ctl"><button class="btn alt" id="bk">◀ Zurück</button><button class="btn" id="pp">⏸ Pause</button><button class="btn alt" id="fw">Weiter ▶</button><button class="btn big" id="fin" style="display:none">✔ Fertig</button><button class="btn alt" id="xx">✕</button></div></div>`;
  document.body.appendChild(ov);
  const g = (side) => [...ov.querySelectorAll(`.c[data-s=${side}]`)];
  const L = g('L'), R = g('R'), win = ov.querySelector('#win');
  let st = -1, timer = null, paused = false, first = true;
  const gridTf = (side, i) => `translate(${(side === 'L' ? X0L : X0R) + (i & 7) * cs}px,${Y0 + (i >> 3) * cs}px) scale(1)`;
  const chainTf = i => `translate(${chx(i) - K * cs / 2}px,${chy(i) - K * cs * .62}px) scale(${K})`;
  function apply(n){
    const T = STAGES[n].t;
    ov.querySelectorAll('#terms span').forEach(e => e.classList.toggle('on', +e.dataset.i === T));
    ov.querySelector('#cap2').textContent = STAGES[n].c;
    L.forEach((e, i) => {
      const r = i >> 3; let tf, op, dl = 0;
      if (n < 1) { tf = gridTf('L', i); op = 0; }
      else if (n === 1) { tf = gridTf('L', i); op = 1; dl = r * .4; }
      else { tf = chainTf(i); op = n >= 4 ? .3 : 1; dl = n === 2 ? r * .8 : 0; }
      e.style.transition = first ? 'none' : `transform 1.8s ease ${dl}s, opacity .6s ${n === 1 ? dl : 0}s`;
      e.style.transform = tf; e.style.opacity = op; e.classList.toggle('inchain', n >= 2);
    });
    R.forEach((e, i) => {
      const r = i >> 3; let tf, op, dl = 0;
      if (n < 4) { tf = chainTf(i); op = 0; } else { tf = gridTf('R', i); op = 1; dl = n === 4 ? r * .8 : 0; }
      e.style.transition = first ? 'none' : `transform 1.8s ease ${dl}s, opacity .3s 0s`;
      e.style.transform = tf; e.style.opacity = op; e.classList.toggle('inchain', n < 4); e.classList.toggle('pix', n >= 5);
    });
    win.style.transition = first ? 'none' : (n === 3 ? 'transform 5s linear, opacity .3s' : 'opacity .3s');
    win.style.transform = `translate(${n === 3 ? 84 : 3}px,60px)`; win.style.opacity = n === 3 ? 1 : 0;
    ov.querySelector('#hb').style.opacity = n >= 6 ? 1 : 0;
    ov.querySelector('#bk').disabled = n === 0; ov.querySelector('#fw').style.display = n === STAGES.length - 1 ? 'none' : ''; ov.querySelector('#fin').style.display = n === STAGES.length - 1 ? '' : 'none';
    first = false;
  }
  function go2(n){ clearTimeout(timer); n = Math.max(0, Math.min(STAGES.length - 1, n)); if (st === n) return; st = n; apply(n); schedule(); }
  function schedule(){ clearTimeout(timer); if (!paused && st < STAGES.length - 1) timer = setTimeout(() => go2(st + 1), STAGES[st].d); }
  ov.querySelector('#bk').onclick = () => go2(st - 1); ov.querySelector('#fw').onclick = () => go2(st + 1);
  ov.querySelector('#pp').onclick = () => { paused = !paused; ov.querySelector('#pp').textContent = paused ? '▶ Weiter laufen' : '⏸ Pause'; schedule(); };
  const close = () => { clearTimeout(timer); ov.remove(); };
  ov.querySelector('#xx').onclick = close; ov.querySelector('#fin').onclick = () => { close(); onFinish(); };
  go2(0);
}

/* ---------- Station 5: Gerät als Übersetzer ---------- */
BUILD.s5 = (intro, host, after) => {
  intro.innerHTML = '<p>Das Gerät kennt die Tabelle (A = 1 … Z = 26, dann 5 Bit). Es schlägt nach.</p>';
  runTasks(host, 's5', [
    {title: 'Schicke das Wort <b>HAI</b>. Tippe die Buchstaben.', short: 'HAI geschickt', build: (b, ok) => lookTask(b, 'HAI', false, ok)},
    {title: 'Der Empfänger hat eine <b>andere Tabelle</b>. Schicke wieder <b>HAI</b>. Was kommt an?', short: 'Andere Tabelle: HAI wird zu IBJ', build: (b, ok) => lookTask(b, 'HAI', true, ok)}
  ], after);
};
function lookTask(body, word, shifted, ok){
  body.innerHTML = `${shifted ? '<div class="ex">Empfänger-Tabelle verschoben: 1 = B, 2 = C, 3 = D …</div>' : ''}
    <div class="keys" id="keys">${[...ABC].map(c => `<button>${c}</button>`).join('')}</div>
    <div class="look"><div class="dev"><h4>Sender-Gerät schlägt nach</h4><div class="mono" id="ls">–</div></div><div class="dev"><h4>Empfänger-Gerät schlägt nach</h4><div class="mono" id="lr">–</div></div></div>
    <div class="track" id="trk"><span id="tb">00000</span></div>
    <div class="small">Gesendet: <span class="mono" id="sent"></span></div><div class="small">Angekommen:</div><div class="big-out" id="out"></div>
    ${shifted ? `<div id="aq" style="display:none;margin-top:8px">Was ist angekommen? ${''}<input class="inp" id="ans" maxlength="3" autocomplete="off"> <button class="btn" id="chk">Prüfen</button></div>` : ''}<div class="fb" id="fb"></div>`;
  let sent = '', out = '', busy = false;
  const trkW = () => $('trk').clientWidth;
  body.querySelectorAll('#keys button').forEach(k => k.onclick = async () => {
    if (busy) return; if (sent.length >= word.length) return; busy = true;
    const c = k.textContent, n = ABC.indexOf(c) + 1, bits = bin(n, 5);
    $('ls').innerHTML = `${c} → ${n} → <b>${bits}</b>`; $('lr').textContent = '–';
    const tb = $('tb'); tb.textContent = bits; tb.classList.remove('go'); tb.style.transition = 'none'; tb.style.transform = 'translateX(-120%)'; void tb.offsetWidth;
    tb.style.transition = 'transform .9s linear'; tb.style.setProperty('--to', (trkW() + 20) + 'px'); tb.style.transform = 'translateX(' + (trkW() + 20) + 'px)';
    await sleep(1000);
    const r = ABC[(n - 1 + (shifted ? 1 : 0)) % 26];
    $('lr').innerHTML = `<b>${bits}</b> → ${n + (shifted ? 1 : 0)} → ${r}`;
    sent += c; out += r; $('sent').textContent = sent.split('').join(' '); $('out').textContent = out;
    busy = false;
    if (sent.length === word.length) {
      if (sent !== word) { $('fb').textContent = '✕ Das war nicht ' + word + '. Nochmal.'; sent = ''; out = ''; setTimeout(() => { $('sent').textContent = ''; $('out').textContent = ''; $('fb').textContent = ''; }, 1400); }
      else if (!shifted) { $('fb').textContent = '✔ HAI ist angekommen.'; setTimeout(ok, 900); }
      else { $('aq').style.display = 'block'; $('fb').textContent = ''; }
    }
  });
  if (shifted) body.addEventListener('click', e => { if (e.target.id === 'chk') { if ($('ans').value.trim().toUpperCase() === 'IBJ') { $('fb').textContent = '✔ Richtig: IBJ. Gleiche Bits, andere Tabelle, anderer Sinn.'; setTimeout(ok, 1200); } else $('fb').textContent = '✕ Schau beim Empfänger-Gerät ganz oben auf „Angekommen“.'; } });
}

/* ================= Porträt ================= */
function renderPortrait(){
  shell(`<h1>Dein Bild</h1><p>Male dein Porträt oder etwas, das zu dir passt. 8 × 8 Pixel.</p>
    <div id="ed"></div><div class="row"><button class="btn" id="clr">Löschen</button><button class="btn big" id="ok">Fertig</button></div><div class="fb" id="fb"></div>`);
  const cs = Math.min(46, Math.floor((Math.min(window.innerWidth, 500) - 40) / 8));
  let cur = (PROG.ich && PROG.ich.b) || '0'.repeat(64);
  const ed = pixEditor($('ed'), cur, cs, b => { cur = b; saveProg('ich', {b}); });
  $('clr').onclick = () => ed.clear();
  $('ok').onclick = () => { if (!/1/.test(cur)) { $('fb').textContent = 'Male erst etwas.'; return; } saveProg('ich', {b: cur, d: 1}); go(renderMenu); };
}

/* ================= Nachschlagewerk ================= */
function bookHtml(name, prog){
  const done = id => prog[id] && prog[id].d;
  const merk = st => st.merk.map(p => `<div class="merk">📌 ${esc(p.words.join(' '))}</div>`).join('');
  const sec = (st, n, visual) => `<div class="bsec"><h2>${n}. ${esc(st.q)}</h2>${done(st.id) ? visual + merk(st) : '<p class="small">noch nicht erarbeitet</p>'}</div>`;
  const [s1, s2, s3, s4, s5] = STATIONS;
  return `<div class="bookhead">${prog.ich && okBits(prog.ich.b) ? svgPic(prog.ich.b, 72) : ''}<div><h1 style="margin:0">Nachschlagewerk</h1><div class="small">von ${esc(name)}</div></div></div>
    ${sec(s1, 1, `<p>4 Bit: <span class="mono"><b>8 4 2 1</b></span></p><p class="mono">0101 = 4 + 1 = 5 &nbsp; 1011 = 8 + 2 + 1 = 11 &nbsp; 1111 = 15</p>`)}
    ${sec(s2, 2, alphaGrid('') + `<p class="mono">C = 3 = 00011 &nbsp; E = 5 = 00101 &nbsp; HAI = 01000 00001 01001</p>`)}
    ${sec(s3, 3, asciiTable('A') + '<p class="small">8 Bit = 256 Zeichen (auch a–z, Ziffern, ! ?)</p>')}
    ${sec(s4, 4, `<div class="model">${modelSvg()}${SLOTS.map(s => `<div class="slot static" style="left:${s.x}%;top:${s.y / 70 * 100}%${s.w ? ';width:' + s.w + '%' : ''}">${(s.pre || '') + s.a}</div>`).join('')}</div>
      <p class="small">Ein Code, zwei Formen: Pixel-Herz · Wort „Herz“ · 0 und 1</p>`)}
    ${sec(s5, 5, `<p class="mono">H → 8 → 01000 → (Kabel) → 01000 → 8 → H</p><p class="small">Andere Tabelle beim Empfänger: HAI wird zu IBJ.</p>`)}`;
}
function renderBookMine(){
  const link = location.origin + location.pathname + '?buch=' + encodeURIComponent(ME.key) + (TEST ? '&test' : '') + (Q.get('db') ? '&db=' + encodeURIComponent(Q.get('db')) : '');
  shell(`<div class="noprint row"><button class="btn" id="cp">🔗 Link kopieren</button><button class="btn alt" id="pr">🖨 Drucken</button><span class="small" id="cpm"></span></div>${bookHtml(ME.name, PROG)}`);
  $('pr').onclick = () => window.print();
  $('cp').onclick = async () => { try { await navigator.clipboard.writeText(link); $('cpm').textContent = '✔ Link kopiert. Poste ihn im Klassenchat.'; } catch(e){ prompt('Link kopieren:', link); } };
}
async function renderBookView(key){
  shell('<p>Lade …</p>');
  let u = null;
  try { u = await DB.get('users/' + key); } catch(e){}
  if (!u) { shell('<h1>Nicht gefunden</h1><p>Diesen Link gibt es nicht (mehr).</p>'); return; }
  shell(`<div class="noprint row"><button class="btn alt" id="pr">🖨 Drucken</button></div>${bookHtml(u.name || key, u.prog || {})}`);
  $('pr').onclick = () => window.print();
}

/* ================= Lehreransicht ================= */
function renderTeacherGate(){
  shell(`<h1>Lehrkraft</h1><input id="pw" type="password" class="nm" placeholder="Passwort"><button class="btn big" id="ok">Öffnen</button><div id="m" class="msg err"></div>`);
  const run = () => { if ($('pw').value === (TEST ? (CFG.teacherPwTest || 'test') : (CFG.teacherPw || 'hvh73'))) renderTeacher(); else $('m').textContent = 'Falsch.'; };
  $('ok').onclick = run; $('pw').addEventListener('keydown', e => { if (e.key === 'Enter') run(); });
}
let tTimer = null;
function renderTeacher(){
  shell('<h1>Klasse</h1><div id="tbl">Lade …</div><p class="small" id="tinfo"></p><p class="small">✔ fertig · … angefangen · · offen. Sortiert nach Fortschritt, dann nach Tempo.</p>');
  const ids = ['ich', ...STATIONS.map(s => s.id)];
  const load = async () => {
    let us = {};
    try { us = (await DB.get('users')) || {}; } catch(e){ $('tinfo').textContent = '⚠ keine Verbindung'; return; }
    const rows = Object.entries(us).map(([k, u]) => {
      const p = u.prog || {};
      const n = ids.filter(i => p[i] && p[i].d).length;
      const last = Math.max(0, ...ids.filter(i => p[i] && p[i].d).map(i => p[i].t || 0));
      return {k, u, p, n, last};
    }).sort((a, b) => b.n - a.n || (a.last || 1e18) - (b.last || 1e18));
    const cell = (p, i) => p[i] && p[i].d ? '✔' : p[i] ? '…' : '·';
    $('tbl').innerHTML = `<table class="cls"><tr><th>#</th><th>Bild</th><th>Name</th>${['Bild', '1', '2', '3', '4', '5'].map(h => `<th>${h}</th>`).join('')}<th>fertig</th><th>zuletzt</th></tr>
      ${rows.map((r, i) => `<tr><td>${i + 1}</td><td>${r.p.ich && okBits(r.p.ich.b) ? svgPic(r.p.ich.b, 36) : ''}</td><td class="l">${esc(r.u.name || r.k)}</td>${ids.map(id => `<td>${cell(r.p, id)}</td>`).join('')}<td>${Math.round(r.n / ids.length * 100)} %</td><td>${ago(r.u.seen)}</td></tr>`).join('') || '<tr><td colspan="11">Noch niemand angemeldet.</td></tr>'}</table>`;
    $('tinfo').textContent = rows.length + ' angemeldet · aktualisiert ' + new Date().toLocaleTimeString('de-DE');
  };
  load(); clearInterval(tTimer); tTimer = setInterval(() => { if ($('tbl')) load(); else clearInterval(tTimer); }, 5000);
}

/* ================= Start ================= */
if (Q.get('buch')) renderBookView(Q.get('buch'));
else if (Q.has('lehrer')) renderTeacherGate();
else renderLogin();
window.__cw = {get PROG(){ return PROG; }};
