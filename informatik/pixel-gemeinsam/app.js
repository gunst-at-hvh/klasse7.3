'use strict';
const Q = new URLSearchParams(location.search), TEST = Q.has('test'), CFG = window.BC_CONFIG || {};
const ROOT = TEST ? 'bc/pgtest' : 'bc/pg2', SK = TEST ? 'pgt_' : 'pg_';
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const DB = (() => {
  const qd = Q.get('db'), url = qd === 'local' ? '' : (qd || CFG.dbUrl || '');
  if (url) { const base = url.replace(/\/+$/, ''), u = p => base + '/' + ROOT + '/' + p + '.json', chk = r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r; };
    return {async get(p){ return (await chk(await fetch(u(p)))).json(); }, async set(p, v){ await chk(await fetch(u(p), {method:'PUT', body: JSON.stringify(v)})); }}; }
  const K = SK + 'local', rd = () => { try { return JSON.parse(localStorage.getItem(K) || '{}'); } catch(e){ return {}; } };
  const walk = (o, p) => { for (const k of p.split('/').filter(Boolean)) { if (o == null || typeof o !== 'object' || !(k in o)) return undefined; o = o[k]; } return o; };
  return {async get(p){ const v = walk(rd(), p); return v === undefined ? null : JSON.parse(JSON.stringify(v)); },
    async set(p, v){ const r = rd(), parts = p.split('/').filter(Boolean), last = parts.pop(); let o = r; for (const k of parts) { if (typeof o[k] !== 'object' || o[k] === null) o[k] = {}; o = o[k]; } if (v == null) delete o[last]; else o[last] = v; localStorage.setItem(K, JSON.stringify(r)); }};
})();
const lget = k => { try { return localStorage.getItem(SK + k); } catch(e){ return null; } }, lset = (k, v) => { try { v == null ? localStorage.removeItem(SK + k) : localStorage.setItem(SK + k, v); } catch(e){} };
const rid = () => Math.random().toString(36).slice(2, 9);
const BS = 8, EMPTY = '0'.repeat(BS * BS);
let CODE = '', S = {cfg:{c:3, r:3}, slots:{}, px:{}, st:{ph:'wait'}}, ME = null, MY = EMPTY, PAINT = false, TEACHER = false, BIN = false, NAMES = false, LASTKEY = '', pollT = null, saveT = null;
const room = p => CODE + '/' + p;
const N = () => S.cfg.c * S.cfg.r;

async function load(){
  let d = null; try { d = await DB.get(CODE); } catch(e){ return false; }
  d = d || {}; S = {cfg: d.cfg || {c:3, r:3}, slots: d.slots || {}, px: d.px || {}, st: d.st || {ph:'wait'}}; return true;
}
function board(opts){
  const c = S.cfg.c, r = S.cfg.r, W = c * BS, H = r * BS; let g = '';
  for (let i = 0; i < c * r; i++) {
    const bx = (i % c) * BS, by = ((i / c) | 0) * BS, mine = ME && ME.slot === i, s = mine && PAINT ? MY : (mine ? MY : (S.px[i] || EMPTY));
    for (let k = 0; k < BS * BS; k++) { const x = bx + k % BS, y = by + ((k / BS) | 0), on = s[k] === '1';
      g += `<rect ${mine ? 'id="m' + k + '"' : ''} x="${x}" y="${y}" width="1" height="1" fill="${on ? '#111' : '#fff'}"/>`;
      if (BIN) g += `<text ${mine ? 'id="t' + k + '"' : ''} x="${x + .5}" y="${y + .75}" font-size=".6" text-anchor="middle" font-family="monospace" font-weight="700" fill="${on ? '#fff' : '#999'}">${on ? 1 : 0}</text>`; }
    if (S.slots[i] && !mine && NAMES) g += `<text x="${bx + .15}" y="${by + .6}" font-size=".55" font-weight="800" fill="#d62828" stroke="#fff" stroke-width=".12" paint-order="stroke">${esc(S.slots[i].n || ('Platz ' + (i + 1)))}</text>`;
  }
  let lines = ''; for (let i = 1; i < c; i++) lines += `<line x1="${i * BS}" y1="0" x2="${i * BS}" y2="${H}" stroke="#1a1a1a" stroke-width=".12"/>`;
  for (let i = 1; i < r; i++) lines += `<line x1="0" y1="${i * BS}" x2="${W}" y2="${i * BS}" stroke="#1a1a1a" stroke-width=".12"/>`;
  let own = ''; if (ME && ME.slot !== undefined) { const bx = (ME.slot % c) * BS, by = ((ME.slot / c) | 0) * BS; own = `<rect x="${bx + .1}" y="${by + .1}" width="${BS - .2}" height="${BS - .2}" fill="none" stroke="#ff7b00" stroke-width=".2"/>`; }
  return `<svg id="bd" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges" style="--ar:${W / H}">${g}${lines}${own}</svg>`;
}
function painting(){
  const sv = $('bd'); if (!sv || TEACHER || !ME || ME.slot === undefined) return;
  let val = null, down = false;
  const cell = e => { const b = sv.getBoundingClientRect(), x = Math.floor((e.clientX - b.left) / b.width * S.cfg.c * BS), y = Math.floor((e.clientY - b.top) / b.height * S.cfg.r * BS); const bx = (ME.slot % S.cfg.c) * BS, by = ((ME.slot / S.cfg.c) | 0) * BS; if (x < bx || x >= bx + BS || y < by || y >= by + BS) return -1; return (y - by) * BS + (x - bx); };
  const set = e => { if (S.st.ph !== 'go') return; const k = cell(e); if (k < 0) return; if (val === null) val = MY[k] === '1' ? '0' : '1'; if (MY[k] === val) return; MY = MY.slice(0, k) + val + MY.slice(k + 1); const rc = $('m' + k), tx = $('t' + k), on = val === '1'; if (rc) rc.setAttribute('fill', on ? '#111' : '#fff'); if (tx) { tx.textContent = on ? 1 : 0; tx.setAttribute('fill', on ? '#fff' : '#999'); } saveSoon(); };
  sv.onpointerdown = e => { down = true; PAINT = true; val = null; try { sv.setPointerCapture(e.pointerId); } catch(x){} set(e); e.preventDefault(); };
  sv.onpointermove = e => { if (down) set(e); };
  const up = () => { if (!down) return; down = false; PAINT = false; saveNow(); };
  sv.onpointerup = up; sv.onpointercancel = up;
}
function saveSoon(){ clearTimeout(saveT); saveT = setTimeout(saveNow, 250); }
async function saveNow(){ clearTimeout(saveT); if (ME) try { await DB.set(room('px/' + ME.slot), MY); } catch(e){} }
function redraw(force){
  const st = $('stage'); if (!st) return; const key = JSON.stringify([S.cfg, S.slots, S.px, BIN, NAMES, ME && ME.slot, MY]);
  if (!force && key === LASTKEY) return; LASTKEY = key; const big = st.querySelector('.big'), bt = big ? big.outerHTML : '';
  st.innerHTML = board() + bt; painting();
}
const CT = {c3:'3', c2:'2', c1:'1', go:'LOS!'};
let LASTPH = null;
function overlay(){
  const st = $('stage'); if (!st) return; let b = st.querySelector('.big'); const ph = S.st.ph, t = CT[ph], fresh = ph !== LASTPH; const first = LASTPH === null; LASTPH = ph;
  if (ph === 'go') { if (fresh && !first) { if (!b) { b = document.createElement('div'); b.className = 'big'; st.appendChild(b); } b.textContent = t; setTimeout(() => { const x = st.querySelector('.big'); if (x && x.textContent === t) x.remove(); }, 1000); } return; }
  if (t) { if (!b) { b = document.createElement('div'); b.className = 'big'; st.appendChild(b); } b.textContent = t; }
  else if (b) b.remove();
}
const MSG = {wait:'Warte auf den Start …', c3:'Auf die Plätze …', c2:'Fertig …', c1:'Fertig …', go:'Los! Male in deinem orangen Feld.', stop:'Stopp! Schaut nach vorne.'};

/* ===== Kind ===== */
function loginView(msg){
  $('app').innerHTML = `<div class="card"><h1>Gemeinsam malen</h1><label>Code</label><input id="cd" autocomplete="off" autocapitalize="off" value="${esc(Q.get('code') || lget('code') || '')}"><label>Dein Name (freiwillig)</label><input id="nm" autocomplete="off" value="${esc(lget('name') || '')}"><p style="margin:14px 0 0"><button id="go" type="button">Los</button></p><div class="msg" id="m">${esc(msg || '')}</div></div>`;
  $('go').onclick = join; $('cd').onkeydown = $('nm').onkeydown = e => { if (e.key === 'Enter') join(); };
}
async function join(){
  const code = $('cd').value.trim().toLowerCase(); if (!code) { $('m').textContent = 'Bitte den Code eingeben.'; return; }
  CODE = code; lset('code', code); lset('name', $('nm').value.trim());
  if (!await load()) { $('m').textContent = 'Keine Verbindung.'; return; }
  const name = $('nm').value.trim().slice(0, 14); let key = lget('k_' + code), slot = -1;
  if (key) for (const i in S.slots) if (S.slots[i] && S.slots[i].k === key && +i < N()) slot = +i;
  if (slot < 0) { key = rid(); lset('k_' + code, key);
    for (let tries = 0; tries < 6 && slot < 0; tries++) { let free = -1; for (let i = 0; i < N(); i++) if (!S.slots[i]) { free = i; break; } if (free < 0) break;
      await DB.set(room('slots/' + free), {k: key, n: name}); await new Promise(r => setTimeout(r, 350)); await load(); if (S.slots[free] && S.slots[free].k === key) slot = free; } }
  ME = {key, slot: slot >= 0 ? slot : undefined}; MY = (ME.slot !== undefined && S.px[ME.slot]) || EMPTY; kidView();
}
function kidView(){
  $('app').innerHTML = `<div class="top"><h1 style="margin:0">Gemeinsam malen</h1><span class="pill">${ME.slot !== undefined ? 'Platz ' + (ME.slot + 1) : 'Zuschauer'}</span><span class="pill" style="background:#ff7b00">Code ${esc(CODE)}</span><span class="sp"></span><button class="alt" id="clr" type="button">Mein Feld löschen</button></div><div class="status" id="stt"></div><div class="main"><div class="stage" id="stage"></div></div>`;
  $('clr').onclick = () => { if (S.st.ph === 'go') { MY = EMPTY; redraw(true); saveNow(); } }; if (ME.slot === undefined) $('clr').remove();
  clearInterval(pollT); pollT = setInterval(tick, 800); tick();
}
async function tick(){
  if (!await load()) return;
  if (!TEACHER && ME && ME.slot !== undefined && (!S.slots[ME.slot] || S.slots[ME.slot].k !== ME.key)) { clearInterval(pollT); lset('k_' + CODE, null); ME = null; loginView('Du wurdest entfernt. Gib den Code neu ein.'); return; }
  if (!TEACHER && ME && ME.slot !== undefined && !PAINT) { const rem = S.px[ME.slot]; if (S.st.ph !== 'go' && rem !== undefined && rem !== MY) MY = rem; }
  if (!TEACHER) { const s = $('stt'); if (s) s.textContent = ME && ME.slot === undefined ? 'Alle Plätze sind belegt. Du siehst zu.' : (MSG[S.st.ph] || ''); }
  redraw(); overlay(); if (TEACHER) teacherSide();
}

/* ===== Lehrer ===== */
function teacherLogin(){
  $('app').innerHTML = `<div class="card"><h1>Lehrkraft</h1><label>Passwort</label><input id="pw" type="password" autocomplete="off"><p style="margin:14px 0 0"><button id="ok" type="button">OK</button></p><div class="msg" id="m"></div></div>`;
  const run = () => { if ($('pw').value.trim() === (TEST ? (CFG.teacherPwTest || 'test') : (CFG.teacherPw || 'hvh73'))) teacherStart(); else $('m').textContent = 'Falsch.'; };
  $('ok').onclick = run; $('pw').onkeydown = e => { if (e.key === 'Enter') run(); }; $('pw').focus();
}
async function teacherStart(){
  TEACHER = true; CODE = (Q.get('code') || lget('tcode') || String(1000 + Math.floor(Math.random() * 9000))).toLowerCase(); lset('tcode', CODE);
  await load(); if (!(await DB.get(room('cfg')))) await DB.set(room('cfg'), {c: 3, r: 3});
  const url = location.href.split('?')[0] + '?code=' + encodeURIComponent(CODE) + (TEST ? '&test' : '') + (Q.get('db') ? '&db=' + Q.get('db') : '');
  $('app').innerHTML = `<div class="top"><h1 style="margin:0">Gemeinsam malen</h1><span class="pill">Code</span><span class="code" id="cdv">${esc(CODE)}</span><span class="sp"></span><button id="go" type="button">▶ Auf die Plätze, fertig, los!</button><button class="alt" id="stop" type="button">⏹ Stopp</button></div><div class="main"><div class="stage" id="stage"></div><div class="side" id="side"></div></div>`;
  $('go').onclick = async () => { for (const p of ['c3', 'c2', 'c1']) { await DB.set(room('st'), {ph: p}); S.st = {ph: p}; overlay(); await new Promise(r => setTimeout(r, 1000)); } await DB.set(room('st'), {ph: 'go'}); S.st = {ph: 'go'}; overlay(); };
  $('stop').onclick = async () => { await DB.set(room('st'), {ph: 'stop'}); S.st = {ph: 'stop'}; overlay(); };
  window.__url = url; clearInterval(pollT); pollT = setInterval(tick, 800); tick();
}
let SIDEKEY = '';
function teacherSide(){
  const k = JSON.stringify([S.cfg, S.slots, BIN, NAMES]); if (k === SIDEKEY) return; SIDEKEY = k;
  const pl = Object.keys(S.slots).filter(i => S.slots[i]).sort((a, b) => a - b).map(i => `<div class="pl"><b>${+i + 1}</b>${esc(S.slots[i].n || '–')}<a data-i="${i}" title="Entfernen">✕</a></div>`).join('') || '<i>Noch niemand da.</i>';
  const sel = (c, r) => `<button class="alt ${S.cfg.c === c && S.cfg.r === r ? 'on' : ''}" data-g="${c}x${r}" type="button">${c}×${r}</button>`;
  $('side').innerHTML = `<div><b>Kinder-Link:</b><br><small style="word-break:break-all">${esc(window.__url)}</small></div><h3>Raster (${S.cfg.c * S.cfg.r} Plätze)</h3><div class="row">${sel(2, 2)}${sel(3, 3)}${sel(4, 4)}${sel(3, 2)}${sel(4, 3)}</div><h3>Anzeige</h3><div class="row"><button class="alt ${BIN ? 'on' : ''}" id="bin" type="button">0 und 1</button><button class="alt ${NAMES ? 'on' : ''}" id="nms" type="button">Namen</button></div><h3>Spiel</h3><div class="row"><button class="alt" id="clrall" type="button">🗑 Alles löschen</button></div><h3>Kinder (${Object.keys(S.slots).filter(i => S.slots[i]).length})</h3>${pl}`;
  $('bin').onclick = () => { BIN = !BIN; SIDEKEY = ''; redraw(true); teacherSide(); }; $('nms').onclick = () => { NAMES = !NAMES; SIDEKEY = ''; redraw(true); teacherSide(); };
  document.querySelectorAll('[data-g]').forEach(b => b.onclick = async () => { const [c, r] = b.dataset.g.split('x').map(Number); await DB.set(room('cfg'), {c, r}); S.cfg = {c, r}; SIDEKEY = ''; redraw(true); teacherSide(); });
  document.querySelectorAll('[data-i]').forEach(a => a.onclick = async () => { await DB.set(room('slots/' + a.dataset.i), null); await DB.set(room('px/' + a.dataset.i), null); });
  $('clrall').onclick = async () => { if (confirm('Alle Bilder löschen?')) { await DB.set(room('px'), null); S.px = {}; redraw(true); } };
}

if (Q.has('lehrer')) teacherLogin(); else loginView();
