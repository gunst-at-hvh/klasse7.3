'use strict';
/* Mensch gegen Maschine: Comic-Streifen für die Kinder + Beamer-Spiel für die Lehrkraft */
const CFG = window.BC_CONFIG || {};
const Q = new URLSearchParams(location.search);
const TEST = Q.has('test');
const ROOT = TEST ? 'bc/mmtest3' : 'bc/mm3';
const SK = TEST ? 'mmt3_' : 'mm3_';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const normName = n => String(n).trim().replace(/\s+/g, ' ');
const keyOf = n => normName(n).toLowerCase().replace(/[.$#\[\]\/]/g, '_');
const okBits = b => typeof b === 'string' && /^[01]{64}$/.test(b);
const HERZ = '0110011011111111111111111111111101111110001111000001100000000000';
function ago(t){ if(!t) return '–'; const s = Math.max(0,(Date.now()-t)/1000|0); if(s<60) return 'vor '+s+' s'; if(s<3600) return 'vor '+(s/60|0)+' min'; if(s<86400) return 'vor '+(s/3600|0)+' h'; return 'vor '+(s/86400|0)+' d'; }
const pick = a => a[Math.floor(Math.random()*a.length)];

/* ===== Motive ===== */
const SYM = {herz:'❤️', geist:'👻', haken:'✔️', baum:'🌳', haus:'🏠', stern:'⭐', rakete:'🚀', auto:'🚗', smile:'🙂', cry:'😢'};
const SHORT = {smile:'Lachen', cry:'Weinen'};
const CLASSES = window.KI_DATA.classes.map(c => ({id:c.id, name:c.name}));
const NAME = {}; CLASSES.forEach(c => NAME[c.id] = c.name);
const lab = id => (SYM[id] || '') + ' ' + (SHORT[id] || NAME[id] || id);
function newEngine(){
  const e = KI.make(CLASSES);
  window.KI_DATA.classes.forEach(c => c.ex.forEach(b => e.add(c.id, b, 'data')));
  return e;
}
const ENG = newEngine();
const E0 = newEngine();   // nur Bilder der letzten Stunde (für den Probier-Teil)
let SHN = -1;           // Stand der geladenen gemeinsamen Bilder
function applyLive(L){
  if (!L) return;
  ENG.opts.shared = L.ds === 'shared';
  const o = L.opts || {}; ENG.opts.shift = !!o.shift; ENG.opts.scale = !!o.scale; ENG.opts.mirror = !!o.mirror;
}
async function loadShared(force){
  try {
    const s = await DB.get('shared'); ENG.clearSrc('shared'); let n = 0;
    Object.values(s || {}).forEach(v => { if (v && NAME[v.c] && okBits(v.b)) { ENG.add(v.c, v.b, 'shared'); n++; } });
    SHN = n; return n;
  } catch(e){ return -1; }
}

/* ===== Speicher ===== */
const DB = (() => {
  const qd = Q.get('db');
  const url = qd === 'local' ? '' : (qd || CFG.dbUrl || '');
  if (url) {
    const base = url.replace(/\/+$/, '');
    const u = p => base + '/' + ROOT + '/' + p + '.json';
    const chk = r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r; };
    return {mode:'cloud',
      async get(p){ return (await chk(await fetch(u(p)))).json(); },
      async set(p, v){ await chk(await fetch(u(p), {method:'PUT', body: JSON.stringify(v)})); },
      async patch(p, v){ await chk(await fetch(u(p), {method:'PATCH', body: JSON.stringify(v)})); }};
  }
  const K = SK + 'local_db';
  const rd = () => { try { return JSON.parse(localStorage.getItem(K) || '{}'); } catch(e){ return {}; } };
  const wr = o => localStorage.setItem(K, JSON.stringify(o));
  const walk = (o, p) => { for (const k of p.split('/').filter(Boolean)) { if (o == null || typeof o !== 'object' || !(k in o)) return undefined; o = o[k]; } return o; };
  const parent = (root, p) => { const parts = p.split('/').filter(Boolean); const last = parts.pop(); let o = root; for (const k of parts) { if (typeof o[k] !== 'object' || o[k] === null) o[k] = {}; o = o[k]; } return [o, last]; };
  return {mode:'local',
    async get(p){ const v = walk(rd(), p); return v === undefined ? null : JSON.parse(JSON.stringify(v)); },
    async set(p, v){ const r = rd(); const [par, k] = parent(r, p); if (v == null) delete par[k]; else par[k] = v; wr(r); },
    async patch(p, v){ const r = rd(); const [par, k] = parent(r, p); par[k] = Object.assign(par[k] || {}, v); wr(r); }};
})();

/* ===== kleine Zeichen-Bausteine ===== */
const INK = '#161a20';
function gridSvg(a, size, cls){
  let r = ''; for (let i = 0; i < 64; i++) if (a[i]) r += `<rect x="${i%8}" y="${(i/8)|0}" width="1" height="1" fill="${INK}"/>`;
  return `<svg class="${cls||'heart'}" width="${size}" height="${size}" viewBox="0 0 8 8" shape-rendering="crispEdges"><rect width="8" height="8" fill="#fff"/>${r}</svg>`;
}
const bitsSvg = (b, size, cls) => gridSvg(KI.toArr(b), size, cls);
function overlaySvg(mine, ex, size){
  let s = `<svg class="heart" width="${size}" height="${size}" viewBox="0 0 8 8" shape-rendering="crispEdges"><rect width="8" height="8" fill="#fff"/>`;
  for (let i = 0; i < 64; i++) { const x = i%8, y = (i/8)|0, m = mine[i], e = ex[i];
    if (m && e) s += `<rect x="${x}" y="${y}" width="1" height="1" fill="${INK}"/>`;
    else if (m) s += `<rect x="${x+.18}" y="${y+.18}" width=".64" height=".64" fill="none" stroke="${INK}" stroke-width=".13"/>`;
    else if (e) s += `<circle cx="${x+.5}" cy="${y+.5}" r=".2" fill="${INK}"/>`; }
  return s + '</svg>';
}
const legendHtml = '<div class="legend small"><span>■ in beiden</span><span>□ nur dein Bild</span><span>● nur Beispiel</span></div>';
function diffCount(a, b){ let n = 0; for (let i = 0; i < 64; i++) if (a[i] !== b[i]) n++; return n; }
function barsHtml(list, n, target){
  if (!list.length) return '';
  return list.slice(0, n).map((g, i) => { const pc = Math.round(g.p*100);
    return `<div class="bar ${target && g.id === target ? 'tg' : ''}"><span class="bn">${lab(g.id)}</span><span class="bb"><i style="width:${pc}%"></i></span><span class="bp">${pc} %</span></div>`; }).join('');
}
function guessBox(grid, eng, o){
  o = o || {};
  if (KI.ones(grid) === 0) return {html:'<div class="small">Male etwas, dann rät die Maschine mit.</div>', list:[]};
  const list = eng.guess(grid), top = list[0];
  let h = barsHtml(list, o.n || 3, o.target);
  if (top && top.shown && o.detail !== false) h += `<div class="cmp">${overlaySvg(grid, top.shown, o.size || 84)}<div class="small">Ähnlichstes Beispiel für <b>${lab(top.id)}</b>:<br><b>${diffCount(grid, top.shown)}</b> von 64 Feldern verschieden</div></div>`;
  return {html:h, list};
}

/* Ausführliche Maschinen-Anzeige (wie die Testseite): Top 3 mit Vergleich und besten Beispielen */
function detailHtml(grid, eng, o){
  o = o || {};
  if (KI.ones(grid) === 0) return '<div class="small">Male etwas, dann rät die Maschine mit.</div>';
  const list = eng.guess(grid, o.excl); let h = '';
  list.slice(0, 3).forEach((g, i) => {
    const pc = Math.round(g.p*100);
    const strip = (g.top || []).map((t, k) => { let same = 0; for (let j = 0; j < 64; j++) if (grid[j] === t.shown[j]) same++; return `<div class="dex${k === 0 ? ' best' : ''}">${gridSvg(t.shown, 56, 'mini')}<span>${Math.round(same/64*100)} %</span></div>`; }).join('');
    h += `<div class="dg${g.id === o.target ? ' tgt' : ''}"><div class="dgi">${g.shown ? overlaySvg(grid, g.shown, 78) : ''}</div><div class="dgt"><div class="dnm"><span>${i+1}. ${lab(g.id)}${g.id === o.target ? ' ✔' : ''}</span><span>${pc} %</span></div><div class="dgb"><i style="width:${pc}%"></i></div><div class="small">${g.shown ? 'ähnlichstes Beispiel: <b>' + diffCount(grid, g.shown) + '</b> von 64 Feldern verschieden' : 'keine Beispiele'}</div>${strip ? `<div class="dstrip">${strip}</div><div class="small dnote">Die besten Beispiele dieses Symbols, Prozent = Felder gleich.</div>` : ''}</div></div>`;
  });
  list.slice(3).forEach(g => { const pc = Math.round(g.p*100); h += `<div class="slim"><span>${lab(g.id)}</span><div class="dgb"><i style="width:${pc}%"></i></div><span>${pc} %</span></div>`; });
  return `<div class="${o.compact ? 'cpt' : ''}">${h}${o.compact ? '' : legendHtml}</div>`;
}

/* ===== Kinder: Zustand ===== */
let ME = null, D = {}, E = {}, dirty = new Set(), flushing = false, ALL = [], CUR = 0, N = 0, track, bk, fw, dotsEl, LIVE = null, pollT = 0;
function setSync(s){ const e = $('sync'); if (e) e.textContent = s==='ok' ? (DB.mode==='cloud' ? '☁ gespeichert' : '💾 lokal') : s==='busy' ? '⏳ …' : '⚠ offline – wird nachgeholt'; }
function saveLocal(){ try { localStorage.setItem(SK+'st_'+ME.key, JSON.stringify({D, E})); } catch(e){} }
async function flush(){
  if (flushing || !ME) return; flushing = true;
  while (dirty.size) {
    setSync('busy'); const id = [...dirty][0];
    try {
      if (id[0] === 'E') await DB.set(`users/${ME.key}/e/${id.slice(1)}`, E[id.slice(1)]); else await DB.set(`users/${ME.key}/d/${id}`, D[id]);
      dirty.delete(id); await DB.patch('users/'+ME.key, {seen: Date.now(), name: ME.name});
    } catch(e){ setSync('off'); flushing = false; setTimeout(flush, 5000); return; }
  }
  setSync('ok'); flushing = false;
}
function mark(id){ if (D[id]) return; D[id] = Date.now(); saveLocal(); dirty.add(id); flush(); refresh(); }
function saveE(id, v){ E[id] = v; saveLocal(); dirty.add('E'+id); flush(); }

function shell(html, cls){
  document.body.className = cls || '';
  $('app').innerHTML = (TEST ? '<div class="testbar">🧪 Testversion – eigene Daten, getrennt von der Klasse</div>' : '') + html;
}
function renderLogin(msg){
  ME = null; clearInterval(pollT);
  shell(`<div class="page"><h1>Wer bist du?</h1>
   <p>Tippe deinen Vornamen. Warst du schon hier, tippe <b>genau denselben Namen</b> – dann geht es dort weiter.</p>
   <input id="nm" class="nm" maxlength="20" placeholder="Dein Vorname" autocomplete="off">
   <button class="btn" id="go">Los geht's</button>
   <div id="lmsg" class="msg ${msg?'err':''}">${msg||''}</div>
   ${DB.mode==='local' ? '<div class="small">Testmodus: Daten bleiben nur auf diesem Gerät.</div>' : ''}
   <p class="small"><a href="#" id="tl">Lehrkraft</a></p></div>`);
  const run = () => login($('nm').value, false);
  $('go').onclick = run; $('nm').addEventListener('keydown', e => { if (e.key==='Enter') run(); });
  $('tl').onclick = e => { e.preventDefault(); renderTeacherGate(); };
  $('nm').focus();
}
async function login(name, confirmed){
  name = normName(name); const key = keyOf(name); const m = $('lmsg') || {};
  if (!key) { m.className='msg err'; m.textContent='Bitte einen Namen eingeben.'; return; }
  let u = null;
  try { u = await DB.get('users/'+key); } catch(e){ m.className='msg err'; m.textContent='Keine Verbindung zur Datenbank. Bitte noch einmal versuchen.'; return; }
  const mine = localStorage.getItem(SK+'me') === key;
  if (u && !mine && !confirmed) {
    m.className='msg';
    m.innerHTML = `<div class="card">Den Namen <b>${esc(u.name||name)}</b> gibt es schon (zuletzt aktiv ${ago(u.seen)}).<br>Bist du das?<div class="row"><button class="btn" id="yes">Ja, das bin ich</button><button class="btn alt" id="no">Nein, anderer Name</button></div></div>`;
    $('yes').onclick = () => login(name, true); $('no').onclick = () => { m.innerHTML=''; $('nm').value=''; $('nm').focus(); };
    return;
  }
  ME = {key, name: (u && u.name) || name};
  if (localStorage.getItem(SK+'me') !== key) { FREE = false; try { localStorage.removeItem(SK+'free'); } catch(e){} SKIPG = false; localStorage.removeItem(SK+'skipg'); }
  localStorage.setItem(SK+'me', key);
  D = (u && u.d) || {}; E = (u && u.e) || {};
  try {
    const loc = JSON.parse(localStorage.getItem(SK+'st_'+key) || '{}');
    for (const id in (loc.D||{})) if (!D[id]) { D[id] = loc.D[id]; dirty.add(id); }
    for (const id in (loc.E||{})) if (!E[id]) { E[id] = loc.E[id]; dirty.add('E'+id); }
  } catch(e){}
  try { await DB.patch('users/'+key, u ? {seen:Date.now(), name:ME.name} : {name:ME.name, seen:Date.now(), created:Date.now()}); } catch(e){ setSync('off'); }
  flush(); renderApp();
}

/* ===== Comic-Streifen ===== */
const GB = 'https://cdn.leonardo.ai/users/c4180d27-76e5-4ce1-9b88-6ad4fd160890/generations/';
const T0 = 'lucid-origin_flat_cartoon_comic_panel_thick_black_outlines_bright_friendly_colors_no_text_';
const IMG = {
  m1: GB+'1f1f8c91-fb22-66c0-b6d4-1e0c8c0dedec/'+T0+'a_h-0.jpg',
  c1: GB+'1f1f8c92-1385-6190-9298-abde9b788cd5/'+T0+'no_-0.jpg',
  l1: GB+'1f1f8c92-2f40-6b50-b4ae-75ef4a4fbc0a/'+T0+'a_f-0.jpg',
  f1: GB+'1f1f8c92-4641-6610-8345-9b7e7578d01f/'+T0+'a_c-0.jpg'
};
const CH = ['1 · Raten', '2 · Beispiele', '3 · Maschine', '4 · Lernen', '5 · Schluss'];
const FLIP = (b, idx) => { const a = KI.toArr(b); idx.forEach(i => a[i] = a[i] ? 0 : 1); return a; };
const SHIFTR = b => { const a = KI.toArr(b), o = new Array(64).fill(0); for (let y = 0; y < 8; y++) for (let x = 0; x < 7; x++) o[y*8+x+1] = a[y*8+x]; return o; };
const PAIRS = [[KI.toArr(HERZ), FLIP(HERZ, [9, 26, 43])], [KI.toArr(HERZ), SHIFTR(HERZ)]];
function panels(){ return [
  {ch:0, t:'live', id:'g1', title:'Das Rate-Spiel'},
  {ch:1, t:'gallery', id:'b8'},
  {ch:1, soft:1, id:'b9', cap:'Das sind unsere [[Daten]] vom letzten Mal. Manche sind unbrauchbar, zum Beispiel ein Bild mit nur 2 Pixeln.', sub:'Aus unbrauchbaren Daten lernt die Maschine Quatsch. Schau zum Beamer: Wir räumen auf.'},
  {ch:2, soft:1, img:'c1', id:'b1', cap:'Die Maschine sieht nur [[Nullen]] und [[Einsen]].', sub:'Kein Bild. Jedes Feld ist eindeutig: 0 oder 1.'},
  {ch:2, t:'diff', id:'b3', pair:0},
  {ch:2, soft:1, id:'b5', cap:'Wir Menschen [[deuten]] oder [[interpretieren]] trotzdem richtig.', sub:'Auch ein schiefes Herz erkennen wir als Herz.'},
  {ch:2, soft:1, id:'b6', cap:'Die Maschine vergleicht die Daten und wählt das Beispiel mit den [[wenigsten]] Unterschieden.', sub:'Das ist das ähnlichste Beispiel, mit den größten Gemeinsamkeiten. Das ist ihr Tipp.'},
  {ch:3, soft:1, img:'l1', id:'c1', cap:'Man kann die Maschine aber [[trainieren]]. Das machen wir jetzt.', sub:'Male etwas und sieh, was sie erkennt. Dann füge es zu den Daten hinzu.'},
  {ch:3, t:'try', id:'t1'},
  {ch:4, t:'ready', id:'rd'},
  {ch:4, t:'live', id:'g2', title:'Mensch gegen Maschine'},
  {ch:4, t:'fin', img:'f1', id:'f1', list:['Eine Maschine braucht [[eindeutige]] Eingaben: 0 oder 1.', 'Sie [[versteht]] nichts. Sie vergleicht nur Zahlen.', 'Man kann sie [[trainieren]]: maschinelles Lernen.', 'Das ist ein Teil der [[KI]], der künstlichen Intelligenz.']}
]; }
const pids = p => p.ids || (p.id ? [p.id] : []);
let SKIPG = false; try { SKIPG = localStorage.getItem(SK+'skipg') === '1'; } catch(e){}
function reach(){
  if (FREE) return ALL.length - 1;
  for (let i = 0; i < ALL.length; i++) {
    const p = ALL[i].p;
    if (p.id === 'g1') { if (SKIPG || (LIVE && LIVE.rel)) continue; return i; }
    if (!p.soft && pids(p).some(id => !D[id])) return i;
    if (p.id === 'rd' && !(LIVE && LIVE.go)) return i;
  }
  return ALL.length - 1;
}
function pwAsk(text, cb){
  const o = document.createElement('div'); o.className = 'overlay';
  o.innerHTML = `<div class="card">${esc(text)}<div class="row"><input id="apw" class="pw" type="password" autocomplete="off" autocapitalize="off" style="width:8em"><button class="btn" id="aok" type="button">OK</button></div><div class="msg" id="am"></div><div class="row"><button class="btn alt" id="ax" type="button">Zurück</button></div></div>`;
  document.body.appendChild(o); o.querySelector('#ax').onclick = () => o.remove();
  const chk = () => { if (o.querySelector('#apw').value.trim().toLowerCase() === 'hvh') { o.remove(); cb(); } else o.querySelector('#am').textContent = 'Falsch.'; };
  o.querySelector('#aok').onclick = chk; o.querySelector('#apw').addEventListener('keydown', e => { if (e.key === 'Enter') chk(); }); o.querySelector('#apw').focus();
}
let FREE = false; try { FREE = localStorage.getItem(SK+'free') === '1'; } catch(e){}
function freeDialog(){
  const o = document.createElement('div'); o.className = 'overlay';
  o.innerHTML = `<div class="card">${FREE ? '🔓 Alles ist freigeschaltet.' : 'Passwort zum Freischalten:'}${FREE ? '' : '<div class="row"><input id="fpw" class="pw" type="password" autocomplete="off" autocapitalize="off" style="width:8em"><button class="btn" id="fok" type="button">OK</button></div><div class="msg" id="fm"></div>'}<div class="row">${FREE ? '<button class="btn" id="fl" type="button">🔒 Wieder sperren</button>' : ''}<button class="btn alt" id="fx" type="button">Zurück</button></div></div>`;
  document.body.appendChild(o); o.querySelector('#fx').onclick = () => o.remove();
  if (FREE) { o.querySelector('#fl').onclick = () => { FREE = false; try { localStorage.removeItem(SK+'free'); } catch(e){} o.remove(); const b = $('fr'); if (b) b.textContent = '🔒'; goto(Math.min(CUR, reach())); refresh(); }; return; }
  const chk = () => { if (o.querySelector('#fpw').value.trim() === 'hvh') { FREE = true; try { localStorage.setItem(SK+'free', '1'); } catch(e){} o.remove(); const b = $('fr'); if (b) b.textContent = '🔓'; refresh(); } else o.querySelector('#fm').textContent = 'Falsch.'; };
  o.querySelector('#fok').onclick = chk; o.querySelector('#fpw').addEventListener('keydown', e => { if (e.key === 'Enter') chk(); }); o.querySelector('#fpw').focus();
}


function renderApp(){
  shell(`<div class="top"><b>🧠 Mensch & Maschine</b><span class="sp"></span><span id="sync" class="sync"></span><span>${esc(ME.name)}</span><button class="lnk" id="fr" title="Freischalten">${FREE ? '🔓' : '🔒'}</button><button class="lnk" id="mn">⋯</button></div>
    <div id="vp"><div id="track"></div></div><div id="nav"><button class="arr" id="bk">◀</button><div id="dots"></div><button class="arr" id="fw">▶</button></div>`, 'fixed');
  track = $('track'); const vp = $('vp'); const lock = () => { vp.scrollLeft = 0; vp.scrollTop = 0; window.scrollTo(0, 0); };
  vp.addEventListener('scroll', lock); window.addEventListener('scroll', lock); document.addEventListener('focusin', () => { lock(); setTimeout(lock, 50); setTimeout(lock, 300); });
  bk = $('bk'); fw = $('fw'); dotsEl = $('dots');
  ALL = panels().map((p, i) => { const r = buildPanel(p, i); return {p, el: r.el, on: r.on}; });
  N = ALL.length; ALL.forEach(a => track.appendChild(a.el));
  dotsEl.innerHTML = ALL.map(a => `<div class="dot${pids(a.p).length?' g':''}"></div>`).join('');
  bk.onclick = () => goto(CUR-1); fw.onclick = () => goto(CUR+1);
  let x0 = null;
  track.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, {passive:true});
  track.addEventListener('touchend', e => { if (x0===null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 70) goto(CUR + (dx<0?1:-1)); });
  document.addEventListener('keydown', ev => { if (!ME || /INPUT|TEXTAREA/.test((ev.target||{}).tagName||'')) return; if (ev.key==='ArrowRight') goto(CUR+1); if (ev.key==='ArrowLeft') goto(CUR-1); });
  $('fr').onclick = freeDialog; $('mn').onclick = menu; setSync('ok');
  goto(reach(), true);
  clearInterval(pollT); poll(); pollT = setInterval(poll, 2000);
}
function goto(i){
  if (i < 0 || i >= N || i > reach()) return;
  CUR = i; { const v = $('vp'); if (v) { v.scrollLeft = 0; v.scrollTop = 0; } } track.style.transform = `translateX(${-100*CUR}%)`;
  ALL.forEach((a, k) => a.el.classList.toggle('act', k===CUR));
  const a = ALL[CUR]; if (a.on) a.on();
  refresh();
  if (!localStorage.getItem(SK+'hint') && a.el.querySelector('.gw:not(.ok)')) {
    localStorage.setItem(SK+'hint','1');
    const o = document.createElement('div'); o.className='overlay';
    o.innerHTML = '<div class="card">Die <span style="color:#aaa">grauen Wörter</span> kannst du abtippen (freiwillig).<br>Dann wird die Seite grün.<div class="row"><button class="btn">OK</button></div></div>';
    o.querySelector('button').onclick = () => o.remove(); document.body.appendChild(o);
  }
}
function refresh(){
  if (!dotsEl) return;
  const r = reach();
  [].forEach.call(dotsEl.children, (d, k) => { const p = ALL[k].p; d.classList.toggle('dn', !!(pids(p).length && pids(p).every(id => D[id]))); d.classList.toggle('on', k===CUR); });
  bk.disabled = CUR === 0; fw.disabled = CUR >= r || CUR === N-1;
}
function menu(){
  const o = document.createElement('div'); o.className='overlay';
  o.innerHTML = `<div class="card">${esc(ME.name)}<div class="row"><button class="btn alt" id="m1">Anderer Name</button><button class="btn" id="m3">Zurück</button></div></div>`;
  document.body.appendChild(o);
  o.querySelector('#m3').onclick = () => o.remove();
  o.querySelector('#m1').onclick = () => { o.remove(); localStorage.removeItem(SK+'me'); renderLogin(); };
}

/* Wörter abtippen */
function cell(cls, html){ const d = document.createElement('div'); if (cls) d.className = cls; if (html !== undefined) d.innerHTML = html; return d; }
function ghostify(html){ return html.replace(/\[\[([^\]]+)\]\]/g, (m, w) => `<span class="gw" data-w="${esc(w)}"><span class="g">${esc(w)}</span><input autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Wort abtippen"></span>`); }
function wireWords(root, solved, onAll){
  const gws = [...root.querySelectorAll('.gw')]; if (!gws.length) return;
  const check = () => { if (gws.every(g => g.classList.contains('ok'))) onAll(); };
  gws.forEach(g => {
    const inp = g.querySelector('input'), w = g.dataset.w;
    const setOk = () => { inp.value = w; inp.disabled = true; g.classList.add('ok'); g.classList.remove('bad'); };
    if (solved) { setOk(); return; }
    inp.addEventListener('input', () => { const v = inp.value.trim().toLowerCase(); if (v === w.toLowerCase()) { setOk(); check(); } else g.classList.toggle('bad', v.length >= w.length); });
  });
  if (solved) onAll();
}
/* Mal-Feld */
function pixEditor(host, bits, cs, onChange){
  const b = bits.split('');
  host.className = 'prev'; host.style.setProperty('--cs', cs+'px'); host.innerHTML = '<div class="cell"></div>'.repeat(64);
  const cells = host.children;
  const paint = () => { for (let i = 0; i < 64; i++) cells[i].className = 'cell' + (b[i]==='1' ? ' b' : ''); };
  const at = ev => { const r = host.getBoundingClientRect(); const x = Math.floor((ev.clientX-r.left)/r.width*8), y = Math.floor((ev.clientY-r.top)/r.height*8); return (x<0||x>7||y<0||y>7) ? -1 : y*8+x; };
  let val = null, lockd = false;
  host.addEventListener('pointerdown', ev => { if (lockd) return; const c = at(ev); if (c<0) return; ev.preventDefault(); val = b[c]==='1' ? '0' : '1'; b[c] = val; try { host.setPointerCapture(ev.pointerId); } catch(e){} paint(); onChange(b.join('')); });
  host.addEventListener('pointermove', ev => { if (val===null) return; const c = at(ev); if (c<0 || b[c]===val) return; b[c] = val; paint(); onChange(b.join('')); });
  const end = () => { val = null; }; host.addEventListener('pointerup', end); host.addEventListener('pointercancel', end);
  paint();
  return {get: () => b.join(''), clear: () => { b.fill('0'); paint(); onChange(b.join('')); }, lock: v => { lockd = v; host.classList.toggle('locked', v); }};
}
const optBtns = (ids, cls) => ids.map(id => `<button type="button" class="opt ${cls||''}" data-c="${id}">${lab(id)}</button>`).join('');

/* ===== Panels bauen ===== */
function buildPanel(p, i){
  const el = document.createElement('section'); el.className = 'slide';
  const done = !!(p.id && D[p.id]);
  const chip = `<div class="chap">${CH[p.ch]}</div>`;
  const result = {el, p};
  if (p.t === 'quick') return quickPanel(el, p, chip, result);
  if (p.t === 'bits') {
    el.innerHTML = `${chip}<div class="cap">${ghostify(esc(p.cap))}</div><div class="bitsrow">${bitsSvg(HERZ, 120)}<div class="bitsx">${[0,1,2,3,4,5,6,7].map(r => HERZ.substr(r*8, 8)).join('<br>')}</div></div><div class="sub">Rechts steht dasselbe Bild: 1 = schwarz, 0 = weiß.</div>`;
    wireWords(el, done, () => mark(p.id)); return result;
  }
  if (p.t === 'diff') return diffPanel(el, p, chip, result, done);
  if (p.t === 'pw') return pwPanel(el, p, chip, result, done);
  if (p.t === 'try') return tryPanel(el, p, chip, result, done);
  if (p.t === 'gallery') return galleryPanel(el, p, chip, result, done);
  if (p.t === 'live') return livePanel(el, p, chip, result);
  if (p.t === 'ready') return readyPanel(el, p, chip, result, done);
  const pic = p.img ? `<div class="picw"><img class="pic" src="${IMG[p.img]}" alt=""></div>` : '';
  const list = p.list ? '<ol class="ms">' + p.list.map(x => '<li>' + esc(x).replace(/\[\[([^\]]+)\]\]/g, '<b>$1</b>') + '</li>').join('') + '</ol>' : '';
  el.innerHTML = `${chip}${pic}${p.cap ? `<div class="cap">${ghostify(esc(p.cap))}</div>` : ''}${p.sub ? `<div class="sub">${ghostify(esc(p.sub))}</div>` : ''}${list}`;
  if (p.t === 'fin') result.on = () => mark(p.id); else if (p.id) wireWords(el, done, () => mark(p.id));
  return result;
}

/* Schneller Blick */
function quickPanel(el, p, chip, result){
  el.innerHTML = `${chip}<div class="cap" id="qc">Was ist das?</div><div id="qi"></div><div class="opts" id="qo"></div><div class="msg" id="qm"></div>`;
  const ex = c => { const L = window.KI_DATA.classes.find(x => x.id === c).ex.filter(b => (b.match(/1/g)||[]).length >= 14); return L[3 % L.length]; };
  function show(){
    const r = p.ids.findIndex(id => !D[id]);
    if (r < 0) { el.querySelector('#qc').textContent = 'Beide sofort erkannt!'; el.querySelector('#qo').innerHTML = ''; el.querySelector('#qm').className = 'msg ok'; el.querySelector('#qm').textContent = 'Dein Gehirn braucht dafür nicht einmal eine Sekunde.'; return; }
    const R = p.rounds[r];
    el.querySelector('#qi').innerHTML = bitsSvg(ex(R.c), 150);
    const o = el.querySelector('#qo'); o.innerHTML = optBtns(R.o); el.querySelector('#qm').textContent = ''; el.querySelector('#qm').className = 'msg';
    o.querySelectorAll('button').forEach(b => b.onclick = () => {
      if (b.dataset.c === R.c) { mark(p.ids[r]); el.querySelector('#qm').className = 'msg ok'; el.querySelector('#qm').textContent = 'Richtig!'; setTimeout(show, 600); }
      else { b.classList.add('bad'); el.querySelector('#qm').textContent = 'Schau noch einmal.'; }
    });
  }
  show(); return result;
}
/* Unterschiede zählen */
function diffPanel(el, p, chip, result, done){
  const [A, B] = PAIRS[p.pair], ans = diffCount(A, B);
  el.innerHTML = `${chip}<div class="cap">Wie viele Felder sind <u>verschieden</u>?</div><div class="two"><div>${gridSvg(A, 118)}<b>A</b></div><div>${gridSvg(B, 118)}<b>B</b></div></div><div class="row"><input id="dn" class="num" inputmode="numeric" maxlength="2" placeholder="?"></div><div class="msg" id="dm"></div><div id="dv"></div>`;
  const inp = el.querySelector('#dn'), msg = el.querySelector('#dm');
  const ok = () => { inp.value = ans; inp.disabled = true; inp.className = 'num ok'; msg.className = 'msg ok'; msg.textContent = `Richtig: ${ans}. Je weniger Unterschiede, desto ähnlicher.`; el.querySelector('#dv').innerHTML = `${overlaySvg(A, B, 118)}${legendHtml}`; };
  inp.oninput = () => { const v = inp.value.trim(); if (v === String(ans)) { ok(); mark(p.id); } else { inp.className = 'num' + (v.length >= String(ans).length ? ' bad' : ''); msg.textContent = ''; } };
  if (done) ok(); return result;
}
/* Probier die Maschine: wie die Testseite */
function bing(n){ try { const A = window.AudioContext || window.webkitAudioContext, c = bing.c || (bing.c = new A()), o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = 520 + 130*n; g.gain.setValueAtTime(.25, c.currentTime); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + .35); o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + .36); } catch(e){} }
const NEED = 3;
function tryPanel(el, p, chip, result, done){
  E0.opts.shift = E0.opts.scale = E0.opts.mirror = true; E0.opts.shared = true;
  let cnt = +(E.tn || 0); if (done && cnt < NEED) cnt = NEED;
  el.innerHTML = `${chip}<div class="cntw"><div class="cnt" id="tcnt"></div><div class="small" id="tcm"></div></div><div class="tryw"><section class="tcard"><p class="task">Male: <span id="tt"></span></p><p class="hint">Die Maschine rät mit. Dann: <b>Zu den Daten hinzufügen</b>.</p><div class="ed"></div><div class="row"><button class="btn alt" id="tc" type="button">Löschen</button><button class="btn" id="td" type="button">➕ Hinzufügen</button><button class="btn alt" id="tn" type="button">Neue Aufgabe</button></div><div class="msg" id="tm"></div></section><section class="tcard"><h2 class="h2">Was die Maschine meint</h2><div class="kib" id="tk"></div></section></div>`;
  const kib = el.querySelector('#tk'), msg = el.querySelector('#tm'); let target = null, busy = false;
  const cn = () => { el.querySelector('#tcnt').innerHTML = Array.from({length: Math.max(NEED, cnt)}, (_, i) => `<span class="cb${i < cnt ? ' on' : ''}">${i < cnt ? '✔' : ''}</span>`).join(''); el.querySelector('#tcm').textContent = cnt >= NEED ? '✔ ' + cnt + ' geschafft! Male weiter, wenn du die Maschine noch mehr trainieren willst. Sonst: weiter ▶' : cnt + ' von ' + NEED + ' geschafft'; };
  const draw = b => { kib.innerHTML = detailHtml(KI.toArr(b), E0); };
  const cs = window.innerWidth >= 820 ? Math.max(28, Math.min(44, Math.floor((window.innerHeight - 400) / 8))) : Math.max(26, Math.min(40, Math.floor((Math.min(window.innerWidth, 520) * 0.84 - 40) / 8)));
  const ed = pixEditor(el.querySelector('.ed'), '0'.repeat(64), cs, draw);
  const nu = () => { const ids = CLASSES.map(c => c.id).filter(i => i !== target); target = pick(ids); el.querySelector('#tt').textContent = lab(target); ed.clear(); msg.className = 'msg'; msg.textContent = ''; draw('0'.repeat(64)); busy = false; };
  nu(); cn();
  el.querySelector('#tc').onclick = () => ed.clear();
  el.querySelector('#tn').onclick = nu;
  el.querySelector('#td').onclick = async () => {
    if (busy) return;
    const b = ed.get(); if ((b.match(/1/g)||[]).length < 6) { msg.className = 'msg'; msg.textContent = 'Male ein bisschen mehr.'; return; }
    busy = true;
    const l = E0.guess(KI.toArr(b)), rank = l.findIndex(g => g.id === target) + 1;
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    try { await DB.set('shared/' + id, {c: target, b, t: Date.now(), u: ME.key}); } catch(e){}
    E0.add(target, b, 'shared');
    cnt++; saveE('tn', cnt); cn(); bing(Math.min(cnt, 5)); if (cnt >= NEED) mark(p.id);
    msg.className = 'msg ' + (rank === 1 ? 'ok' : 'bad');
    msg.textContent = (rank === 1 ? 'Erkannt (Platz 1). ' : 'Die Maschine dachte zuerst an ' + lab(l[0].id) + '. ') + '✔ Hinzugefügt! Jetzt kennt sie ' + lab(target) + ' besser.';
    setTimeout(nu, 1800);
  };
  return result;
}
function readyPanel(el, p, chip, result, done){
  el.innerHTML = `${chip}<div class="cap">Jetzt tritt die Klasse gegen die trainierte Maschine an.</div><div class="row"><button class="btn" id="rdb" type="button">Ich bin bereit</button></div><div class="sub" id="rdm"></div>`;
  const set = () => { el.querySelector('#rdb').disabled = true; el.querySelector('#rdm').textContent = '✔ Bereit. Warte, bis die Lehrkraft startet.'; };
  el.querySelector('#rdb').onclick = () => { mark(p.id); set(); };
  if (done) set(); return result;
}
/* Beispiele der letzten Stunde ansehen + pro Kategorie ein Favorit */
function galleryPanel(el, p, chip, result, done){
  const picks = {}; const fin = () => { if (CLASSES.every(c => picks[c.id] !== undefined)) mark(p.id); };
  const th = c => c.ex.map((b, i) => `<button type="button" class="gt${(b.match(/1/g)||[]).length < 8 ? ' lazy' : ''}" data-c="${c.id}" data-i="${i}">${bitsSvg(b, 34, 'mini')}</button>`).join('');
  el.innerHTML = `${chip}<div class="cap">Das sind unsere Daten vom letzten Mal.</div><div class="sub">Tippe in <b>jeder Zeile</b> dein <b>Favorit</b>: Welches Bild konnte ich am besten <u>erkennen</u>?</div><div class="galk">${window.KI_DATA.classes.map(c => `<div class="gk" data-c="${c.id}"><b>${lab(c.id)} <i class="ck"></i></b><div class="th">${th(c)}</div></div>`).join('')}</div>`;
  const show = (c, i) => { el.querySelectorAll(`.gt[data-c="${c}"]`).forEach(b => b.classList.toggle('sel', +b.dataset.i === i)); const k = el.querySelector(`.gk[data-c="${c}"] .ck`); if (k) k.textContent = '✔'; };
  el.querySelectorAll('.gt').forEach(b => b.onclick = async () => { const c = b.dataset.c, i = +b.dataset.i; picks[c] = i; show(c, i); try { await DB.set(`fav/${ME.key}/${c}`, i); } catch(e){} fin(); });
  result.on = async () => { try { const v = await DB.get('fav/' + ME.key); if (v && typeof v === 'object') { Object.keys(v).forEach(c => { if (NAME[c]) { picks[c] = v[c]; show(c, v[c]); } }); fin(); } } catch(e){} };
  if (done) CLASSES.forEach(c => { picks[c.id] = 0; }); return result;
}
/* Passwort: die Maschine prüft exakt */
function pwPanel(el, p, chip, result, done){
  el.innerHTML = `${chip}<div class="cap">Die Maschine prüft ganz <u>exakt</u>.</div><div class="sub">Das Passwort ist <b class="pwt">Sonne42</b></div><div class="row"><input id="pwi" class="pw" value="sonne42" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"><button class="btn" id="pwb" type="button">Prüfen</button></div><div class="msg" id="pwm"></div>`;
  const inp = el.querySelector('#pwi'), msg = el.querySelector('#pwm');
  const ok = () => { inp.value = 'Sonne42'; inp.disabled = true; msg.className = 'msg ok'; msg.textContent = '✔ Richtig. Nur wenn alles genau stimmt, sagt die Maschine ja.'; };
  const chk = () => { const v = inp.value; if (v === 'Sonne42') { ok(); mark(p.id); } else { msg.className = 'msg bad'; msg.textContent = v.toLowerCase() === 'sonne42' ? '❌ Falsch! s und S sind für die Maschine verschiedene Zeichen. Ein Mensch sagt: fast richtig. Die Maschine nicht. Tippe es so wie oben.' : '❌ Falsch. Tippe es genau so wie oben.'; } };
  el.querySelector('#pwb').onclick = chk; inp.addEventListener('keydown', e => { if (e.key === 'Enter') chk(); });
  if (done) ok(); return result;
}

/* Gemeinsames Raten */
function livePanel(el, p, chip, result){
  el.innerHTML = `${chip}<div class="cap">${esc(p.title)}</div><div class="lvhost"></div><p class="small lvwait"></p><p class="small"><a href="#" id="skg">Ohne Spiel weiter</a></p>`;
  el.querySelector('#skg').onclick = e => { e.preventDefault(); pwAsk('Passwort:', () => { SKIPG = true; try { localStorage.setItem(SK+'skipg', '1'); } catch(x){} refresh(); goto(CUR + 1); }); };
  if (p.id !== 'g1') el.querySelector('#skg').parentNode.remove();
  result.on = () => { LV_PID = p.id; renderLive(true); };
  return result;
}
let LV_PID = 'g1';
let LV_KEY = '', HB = 0;
function kickOut(){
  const k = ME && ME.key; clearInterval(pollT); dirty.clear();
  try { localStorage.removeItem(SK+'me'); if (k) localStorage.removeItem(SK+'st_'+k); localStorage.removeItem(SK+'free'); localStorage.removeItem(SK+'skipg'); } catch(e){}
  FREE = false; SKIPG = false; D = {}; E = {}; document.querySelectorAll('.overlay').forEach(o => o.remove());
  renderLogin('Du wurdest von der Lehrkraft entfernt. Gib deinen Namen neu ein.');
}
async function poll(){
  if (!ME) return;
  try { const L = await DB.get('live'); LIVE = L; applyLive(L); if (L && L.ds === 'shared' && (L.shn||0) !== SHN) await loadShared(); } catch(e){ return; }
  if (HB % 2 === 1) { let nm; try { nm = await DB.get('users/' + ME.key + '/name'); } catch(e){ nm = undefined; } if (nm === null || nm === '') { kickOut(); return; } }
  if (++HB % 15 === 0) { try { await DB.patch('users/' + ME.key, {seen: Date.now()}); } catch(e){} }
  drawCheck(); renderLive(false); badge(); refresh();
}
let DRAW_RND = 0;
function drawCheck(){
  const L = LIVE, ov = $('dov');
  if (L && L.phase === 'draw' && L.drawer === ME.key) { if (DRAW_RND !== L.rnd) { DRAW_RND = L.rnd; showDraw(L); } }
  else if (ov) ov.remove();
}
function showDraw(L){
  document.querySelectorAll('#dov').forEach(o => o.remove());
  const o = document.createElement('div'); o.className = 'overlay'; o.id = 'dov';
  o.innerHTML = `<div class="card dcard"><div class="task">Du bist dran! Male: <span>${lab(L.target)}</span></div><div class="ed"></div><div class="row"><button class="btn alt" id="dc" type="button">Löschen</button><button class="btn" id="dd" type="button">Fertig</button></div><div class="msg" id="dmsg"></div></div>`;
  document.body.appendChild(o);
  const cs = Math.max(26, Math.min(48, Math.floor((Math.min(window.innerWidth, 420) - 70) / 8)));
  const ed = pixEditor(o.querySelector('.ed'), '0'.repeat(64), cs, () => {});
  o.querySelector('#dc').onclick = () => ed.clear();
  o.querySelector('#dd').onclick = async () => {
    const b = ed.get(); if ((b.match(/1/g) || []).length < 6) { o.querySelector('#dmsg').textContent = 'Male ein bisschen mehr.'; return; }
    try { await DB.set('draws/' + L.rnd, {b, k: ME.key}); } catch(e){ o.querySelector('#dmsg').textContent = 'Hat nicht geklappt. Nochmal drücken.'; return; }
    o.querySelector('.card').innerHTML = '<div class="task">✔ Fertig!</div><div class="small">Schau zum Beamer.</div>'; setTimeout(() => o.remove(), 2500);
  };
}
function badge(){
  let b = $('lvb'); const on = LIVE && LIVE.phase === 'guess' && (!LIVE.rel || LIVE.go);
  if (!b) { b = document.createElement('span'); b.id = 'lvb'; const t = document.querySelector('.top .sp'); if (t) t.after(b); }
  if (b) b.textContent = on ? '🔴 Spiel läuft' : '';
}
async function vote(c){ if (!LIVE || LIVE.phase !== 'guess') return; try { await DB.set(`votes/${LIVE.rnd}/${ME.key}`, c); } catch(e){} mark(LV_PID); }
function renderLive(force){
  const host = document.querySelector('.slide.act .lvhost'); if (!host) return;
  { const w = document.querySelector('.slide.act .lvwait'); if (w) w.textContent = (LV_PID === 'g1' && D.g1 && !(LIVE && LIVE.rel) && !SKIPG) ? 'Du hast mitgemacht. Warte, bis die Lehrkraft weiter sagt.' : ''; }
  const L = LIVE || {phase: 'wait'}; const key = [L.rnd, L.phase, LV_PID].join('|');
  if (key === LV_KEY && !force) { if (L.phase === 'reveal') fillReveal(host, L); return; }
  LV_KEY = key;
  if (L.phase === 'guess' && L.drawer === ME.key) host.innerHTML = '<div class="card big">✏️ Das ist deine Zeichnung.<br><span class="small">Die anderen raten. Du schaust zu.</span></div>';
  else if (L.phase === 'guess' && okBits(L.bits)) {
    host.innerHTML = `<div class="guessimg">${bitsSvg(L.bits, 200, 'heart')}</div><div class="sub">Was ist das? Klicke.</div><div class="opts" id="lo">${optBtns(CLASSES.map(c => c.id))}</div><div class="msg" id="lq"></div>`;
    host.querySelectorAll('#lo button').forEach(b => b.onclick = () => { host.querySelectorAll('#lo button').forEach(x => x.classList.remove('on')); b.classList.add('on'); host.querySelector('#lq').textContent = 'Dein Tipp: ' + lab(b.dataset.c) + ' (du kannst ihn noch ändern)'; vote(b.dataset.c); });
    DB.get(`votes/${L.rnd}/${ME.key}`).then(v => { if (v && LIVE && LIVE.rnd === L.rnd) { const b = host.querySelector(`#lo button[data-c="${v}"]`); if (b) { b.classList.add('on'); host.querySelector('#lq').textContent = 'Dein Tipp: ' + lab(v); } } }).catch(() => {});
  } else if (L.phase === 'reveal') { host.innerHTML = '<div id="lrv"></div>'; fillReveal(host, L); }
  else if (L.phase === 'draw') host.innerHTML = `<div class="card big">✏️ ${esc(L.dname || 'Jemand')} zeichnet gerade.<br><span class="small">Gleich darfst du raten.</span></div>`;
  else host.innerHTML = `<div class="card big">👋 ${esc(ME.name)}, gleich geht es los.<br><span class="small">Warte, bis alle da sind. Schau zum Beamer.</span></div>`;
}
async function fillReveal(host, L){
  const r = L.res || {}; const box = host.querySelector('#lrv'); if (!box) return;
  let mine = ''; try { const v = await DB.get(`votes/${L.rnd}/${ME.key}`); mine = L.drawer === ME.key ? '<div>Das war deine Zeichnung.</div>' : v ? `<div>Dein Tipp: ${lab(v)} ${v === L.target ? '✔' : '✘'}</div>` : '<div>Du hast nicht getippt.</div>'; } catch(e){}
  box.innerHTML = `<div class="guessimg">${okBits(L.bits) ? bitsSvg(L.bits, 130, 'heart') : ''}</div><div class="card big">Es war:<br><span class="motif">${lab(L.target)}</span></div><div class="card">${mine}<div>Die Maschine: ${r.kiOk ? '✔' : '✘'} ${r.ki ? lab(r.ki) : ''}</div><div class="small">Stand: Klasse ${(L.score||{}).hum||0} : ${(L.score||{}).ki||0} Maschine</div></div><div class="small">Gleich kommt das nächste Bild.</div>`;
}

/* ===================== Lehrkraft / Beamer ===================== */
function renderTeacherGate(){
  shell(`<div class="page"><h1>Lehrkraft</h1><input id="pw" class="nm" type="password" placeholder="Passwort"><button class="btn" id="ok">Weiter</button><div id="m" class="err"></div></div>`);
  const run = () => { if ($('pw').value === (TEST ? (CFG.teacherPwTest || 'test') : (CFG.teacherPw || 'hvh73'))) renderHost(); else $('m').textContent = 'Falsch.'; };
  $('ok').onclick = run; $('pw').addEventListener('keydown', e => { if (e.key==='Enter') run(); }); $('pw').focus();
}
const H = {tab: 'game', live: null, users: {}, timer: null, msg: '', recent: [], grid: new Array(64).fill(0), hist: [], t0: 0, last: null, replaying: false};
const TOTAL_IDS = 12;
let HID = {};
const isSparse = b => (b.match(/1/g)||[]).length < 8;
function applyHidden(){ ENG.clearSrc('data'); window.KI_DATA.classes.forEach(c => c.ex.forEach((b, i) => { if (!HID[c.id + '_' + i]) ENG.add(c.id, b, 'data'); })); }
async function loadHidden(){ try { HID = (await DB.get('hidden')) || {}; } catch(e){} applyHidden(); }
function trashPool(){ const o = []; window.KI_DATA.classes.forEach(c => c.ex.forEach((b, i) => { if (isSparse(b) || HID[c.id + '_' + i]) o.push({c: c.id, b}); })); return o; }
const fluidSvg = bits => { const a = KI.toArr(bits); let r = ''; for (let i = 0; i < 64; i++) if (a[i]) r += `<rect x="${i%8}" y="${(i/8)|0}" width="1" height="1" fill="${INK}"/>`; return `<svg class="heart fluid" viewBox="0 0 8 8" shape-rendering="crispEdges"><rect width="8" height="8" fill="#fff"/>${r}</svg>`; };
const online = () => Object.keys(H.users).filter(k => Date.now() - (H.users[k].seen || 0) < 20*60*1000);
const sharedCount = () => ENG.EX.filter(e => e.src === 'shared').length;
async function saveLive(){ H.live.t = Date.now(); try { await DB.set('live', H.live); } catch(e){ setHostMsg('⚠ Speichern hat nicht geklappt (Verbindung?)'); } }
function setHostMsg(t){ H.msg = t; const m = $('hmsg'); if (m) m.textContent = t; }
async function loadUsers(){ try { H.users = (await DB.get('users')) || {}; Object.keys(H.users).forEach(k => { if (!H.users[k] || typeof H.users[k] !== 'object') delete H.users[k]; }); } catch(e){} }
const freshLive = (old) => ({free: false, go: false, rnd: 0, phase: 'wait', round: 0, ds: (old && old.ds) || 'dumb', opts: (old && old.opts) || {shift:true, scale:true, mirror:true}, optv: 2, score: {hum:0, ki:0}, shn: (old && old.shn) || 0});
async function renderHost(){
  shell(`<div class="hostwrap"><div class="hbar"><div class="htabs"><button data-t="game">🎮 Raten</button><button data-t="set">🧠 Beispiele</button><button data-t="learn">✏️ Lernen</button><button data-t="class">👥 Klasse</button></div><button type="button" id="hrel" class="chipb sm"></button><button type="button" id="hgo" class="chipb sm"></button><div id="score" class="score"></div></div><div id="pane"></div></div>`, 'host');
  document.querySelectorAll('.htabs button').forEach(b => b.onclick = () => { H.tab = b.dataset.t; showTab(); });
  let L = null; try { L = await DB.get('live'); } catch(e){}
  H.live = L && L.phase ? L : freshLive(L);
  const hr = () => { const e = $('hrel'); if (e) e.textContent = H.live.rel ? '✔ Spiel beendet · Kinder dürfen weiter (zurücknehmen)' : '⏹ Spiel beenden · Kinder weiter'; }; hr(); $('hrel').onclick = () => { H.live.rel = !H.live.rel; if (H.live.rel && H.live.phase !== 'wait') { H.live.phase = 'wait'; H.live.drawer = null; } saveLive(); hr(); try { drawGame(); } catch(e){} };
  const hg = () => { const e = $('hgo'); if (e) e.textContent = H.live.go ? '▶ Schlussrunde: frei' : '⏸ Schlussrunde starten'; }; hg();
  $('hgo').onclick = async () => { H.live.go = !H.live.go; if (H.live.go) { H.live.gr = H.live.round || 0; await loadShared(); H.live.ds = 'shared'; H.live.shn = SHN < 0 ? 0 : SHN; applyLive(H.live); } saveLive(); hg(); try { if (H.tab === 'game' && H.live.phase !== 'wait') drawGame(); } catch(e){} };
  H.live.score = H.live.score || {hum:0, ki:0}; H.live.opts = H.live.opts || {}; if (H.live.optv !== 2) { H.live.opts = {shift:true, scale:true, mirror:true}; H.live.optv = 2; saveLive(); }
  await loadHidden(); await loadShared(); H.live.shn = SHN < 0 ? 0 : SHN; applyLive(H.live);
  showTab();
}
function showTab(){
  document.querySelectorAll('.htabs button').forEach(b => b.classList.toggle('on', b.dataset.t === H.tab));
  clearInterval(H.timer); H.timer = null;
  if (H.tab === 'game') gameTab(); else if (H.tab === 'set') setTab(); else if (H.tab === 'learn') learnTab(); else classTab();
  renderScore();
}
function renderScore(){ const s = H.live.score || {hum:0, ki:0}; const e = $('score'); if (e) e.innerHTML = `<span class="sc">Klasse <b>${s.hum}</b></span> : <span class="sc"><b>${s.ki}</b> Maschine</span>`; }

/* ---- Raten (gemeinsam) ---- */
function gameTab(){
  $('pane').innerHTML = `<div id="gmain" class="gmain"></div><div class="foot"><div class="ctrl" id="gctrl"></div><div class="hmsg" id="hmsg">${esc(H.msg)}</div></div>`;
  drawGame(); H.timer = setInterval(tickGame, 2000); tickGame();
}
function drawGame(){
  const L = H.live, ph = L.phase, m = $('gmain'), c = $('gctrl'); if (!m) return;
  if (ph === 'wait') {
    m.innerHTML = `<div class="wait"><div class="wt">Wer ist schon da?</div><div class="chips" id="names"></div><div class="wc" id="ncount"></div></div>`;
    c.innerHTML = `<button class="btn" id="bstart">▶ Start: erstes Bild</button>${motifSel()}<span class="small">Oder tippe einen Namen: Das Kind zeichnet.</span>`; $('bstart').onclick = () => nextImage(); wireMotif(); drawWait();
  } else if (ph === 'guess') {
    m.innerHTML = `<div class="gstage"><div class="gl">${fluidSvg(L.bits)}</div><div class="gr"><div class="wt">Was ist das?</div><div class="bigcount" id="vcount">–</div><div class="small">haben getippt</div></div></div>`;
    c.innerHTML = `<button class="btn" id="brev">✅ Auflösung</button><span class="small">Bild ${L.round}</span>`; $('brev').onclick = reveal; tickGame();
  } else if (ph === 'draw') {
    m.innerHTML = `<div class="wait"><div class="wt">✏️ ${esc(L.dname || '')} zeichnet gerade …</div><div class="wc">Alle anderen: gleich raten!</div></div>`;
    c.innerHTML = `<button class="btn alt" id="bcan">Abbrechen</button>`; $('bcan').onclick = () => { L.phase = 'wait'; L.drawer = null; saveLive(); drawGame(); }; tickGame();
  } else showReveal();
}
function motifSel(){ return `<select id="dm" class="dmsel"><option value="">Motiv zufällig</option>${CLASSES.map(c => `<option value="${c.id}"${H.dm === c.id ? ' selected' : ''}>${lab(c.id)}</option>`).join('')}</select>`; }
function wireMotif(){ const e = $('dm'); if (e) e.onchange = () => { H.dm = e.value; }; }
function drawerBar(){ const ks = online().sort((a, b) => (H.users[a].name || a).localeCompare(H.users[b].name || b, 'de')); return `<div class="drawbar"><span class="small">✏️ Kind zeichnet:</span>${motifSel()}${ks.map(k => `<button type="button" class="chipb sm" data-k="${esc(k)}">${esc(H.users[k].name || k)}</button>`).join('')}</div>`; }
function startDraw(k){
  const L = H.live, u = H.users[k] || {}; L.phase = 'draw'; L.drawer = k; L.dname = u.name || k; { const rc = H.recent || []; const ids = CLASSES.map(c => c.id).filter(i => !rc.includes(i)); L.target = H.dm || pick(ids.length ? ids : CLASSES.map(c => c.id)); H.recent = [L.target].concat(rc).slice(0, 6); } L.bits = null; L.res = null; L.added = false; L.rnd = Date.now(); setHostMsg(''); saveLive(); drawGame();
}
function drawWait(){
  const n = $('names'); if (!n) return; const ks = online().sort((a, b) => (H.users[a].name || a).localeCompare(H.users[b].name || b, 'de'));
  n.innerHTML = ks.map(k => `<button type="button" class="chipb" data-k="${esc(k)}" title="Tippen: dieses Kind zeichnet">${esc(H.users[k].name || k)}</button>`).join('') || '<span class="small">Noch niemand. Die Kinder öffnen den Link und geben ihren Namen ein.</span>';
  n.querySelectorAll('.chipb').forEach(b => b.onclick = () => startDraw(b.dataset.k));
  $('ncount').textContent = ks.length ? ks.length + (ks.length === 1 ? ' Kind ist da' : ' Kinder sind da') : '';
}
async function tickGame(){
  if (H.tab !== 'game') return; await loadUsers();
  const L = H.live;
  if (L.phase === 'wait') drawWait();
  else if (L.phase === 'draw') { let d = null; try { d = await DB.get('draws/' + L.rnd); } catch(e){} if (d && okBits(d.b) && H.live.phase === 'draw') { L.bits = d.b; L.round = (L.round || 0) + 1; L.phase = 'guess'; await saveLive(); drawGame(); } }
  else if (L.phase === 'guess') { let v = {}; try { v = (await DB.get('votes/' + L.rnd)) || {}; } catch(e){} if (L.drawer) delete v[L.drawer]; const e = $('vcount'); if (e) e.textContent = Object.keys(v).length + ' von ' + Math.max(online().length - (L.drawer ? 1 : 0), Object.keys(v).length); }
}
let L0 = null;
function nextImage(forceComputer){
  const ks = online(), nrr = (H.live.round || 0) + 1, kidsMode = !!H.live.go && nrr - (H.live.gr || 0) > 1 && forceComputer !== true;
  if (kidsMode && ks.length) {
    H.drawn = (H.drawn || []).filter(k => ks.includes(k));
    let c = ks.filter(k => !H.drawn.includes(k)); if (!c.length) { H.drawn = []; c = ks; }
    const k = pick(c); H.drawn.push(k); L0 = H.live; L0.round = (L0.round || 0) + 1; startDraw(k); return;
  }
  const L = H.live, nr = (L.round || 0) + 1, tp = trashPool();
  if (!L.go && [2, 4, 6].includes(nr) && tp.length) { const t = pick(tp); L.target = t.c; L.bits = t.b; }
  else {
    const ids = CLASSES.map(c => c.id).filter(i => !H.recent.includes(i)); const cls = pick(ids.length ? ids : CLASSES.map(c => c.id));
    const pool = window.KI_DATA.classes.find(c => c.id === cls).ex.filter((b, i) => (b.match(/1/g)||[]).length >= 14 && !HID[cls + '_' + i]);
    H.recent = [cls].concat(H.recent).slice(0, 6);
    L.target = cls; L.bits = pick(pool.length ? pool : window.KI_DATA.classes.find(c => c.id === cls).ex);
  }
  L.rnd = Date.now(); L.round = nr; L.phase = 'guess'; L.res = null; L.drawer = null; L.added = false;
  setHostMsg(''); saveLive(); drawGame();
}
async function reveal(){
  const L = H.live; if (L.phase !== 'guess') return;
  let votes = {}; try { votes = (await DB.get('votes/' + L.rnd)) || {}; } catch(e){} if (L.drawer) delete votes[L.drawer];
  const list = ENG.guess(KI.toArr(L.bits), L.bits), rank = list.findIndex(g => g.id === L.target) + 1, kiOk = list[0].id === L.target;
  const vals = Object.values(votes), nV = vals.length, nOk = vals.filter(v => v === L.target).length, humOk = nV > 0 && nOk / nV > 0.5;
  L.res = {ki: list[0].id, kiOk: kiOk ? 1 : 0, rank, nV, nOk, humOk: humOk ? 1 : 0};
  L.score.hum += humOk ? 1 : 0; L.score.ki += kiOk ? 1 : 0; L.phase = 'reveal';
  try { await DB.set('rounds/' + L.rnd, {t: L.target, nV, nOk}); } catch(e){}
  await saveLive(); renderScore(); drawGame();
}
async function showReveal(){
  const L = H.live, m = $('gmain'), c = $('gctrl'); if (!m) return;
  let votes = {}; try { votes = (await DB.get('votes/' + L.rnd)) || {}; } catch(e){} if (L.drawer) delete votes[L.drawer];
  const list = ENG.guess(KI.toArr(L.bits), L.bits), r = L.res || {}; const cnt = {}; Object.values(votes).forEach(v => cnt[v] = (cnt[v]||0) + 1); const tot = Object.values(cnt).reduce((a, b) => a + b, 0) || 1;
  const vb = CLASSES.filter(k => cnt[k.id]).sort((a, b) => cnt[b.id] - cnt[a.id]).map(k => `<div class="bar ${k.id === L.target ? 'tg' : ''}"><span class="bn">${lab(k.id)}</span><span class="bb"><i style="width:${Math.round(cnt[k.id]/tot*100)}%"></i></span><span class="bp">${cnt[k.id]}</span></div>`).join('') || '<div class="small">Niemand hat getippt.</div>';
  const top = list[0];
  m.innerHTML = `<div class="gstage"><div class="gl">${fluidSvg(L.bits)}</div><div class="gr">
    <div class="rt">Es war: <span class="motif">${lab(L.target)}</span></div>
    <div class="rr"><div class="rc rcl ${r.humOk ? 'ok' : 'no'}"><b>👥 Klasse</b><div>${r.nOk || 0} von ${r.nV || 0} richtig ${r.humOk ? '✔' : '✘'}</div>${vb}</div>
    <div class="rc rcm ${r.kiOk ? 'ok' : 'no'}"><b>🤖 Maschine</b><div>${top ? lab(top.id) : '–'} ${r.kiOk ? '✔' : '✘'}</div>${detailHtml(KI.toArr(L.bits), ENG, {excl: L.bits, compact: true, target: L.target})}</div></div></div></div>`;
  c.innerHTML = `<button class="btn" id="bnext">${L.go ? '▶ Nächstes Kind malt' : '▶ Nächstes Bild'}</button>${L.go ? '<button class="btn alt" id="bcomp">Bild vom Computer</button>' : ''}${L.drawer && !L.added ? '<button class="btn alt" id="badd">➕ Zeichnung zum Datensatz von heute</button>' : ''}<span class="small">Bild ${L.round} · ${L.ds === 'shared' ? 'mit unseren Bildern' : 'nur Bilder vom letzten Mal'}</span>${drawerBar()}`; $('bnext').onclick = () => nextImage(); if ($('bcomp')) $('bcomp').onclick = () => nextImage(true); wireMotif(); c.querySelectorAll('.drawbar .chipb').forEach(b => b.onclick = () => startDraw(b.dataset.k)); if ($('badd')) $('badd').onclick = addDrawn;
}

async function addDrawn(){
  const L = H.live; if (!L.drawer || L.added || !okBits(L.bits)) return;
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  try { await DB.set('shared/' + id, {c: L.target, b: L.bits, t: Date.now()}); } catch(e){ setHostMsg('⚠ Speichern hat nicht geklappt.'); return; }
  ENG.add(L.target, L.bits, 'shared'); SHN = (SHN < 0 ? 0 : SHN) + 1; L.shn = SHN; L.added = true; saveLive();
  setHostMsg('✚ Gespeichert als ' + lab(L.target) + ' im Datensatz von heute. Im Tab Lernen: „Plus unsere Bilder“ einschalten, dann nutzt die Maschine es.'); drawGame();
}
async function exportData(){
  let s = {}; try { s = (await DB.get('shared')) || {}; } catch(e){}
  const sh = Object.values(s).filter(v => v && okBits(v.b)).sort((a, b) => (a.t || 0) - (b.t || 0));
  const cls = window.KI_DATA.classes.map(c => ({id: c.id, name: c.name, ex: c.ex.filter((b, i) => !HID[c.id + '_' + i]).concat(sh.filter(v => v.c === c.id).map(v => v.b))}));
  const d = new Date().toLocaleDateString('de-DE');
  const txt = '// Bilder der Klasse (nur Pixeldaten, keine Namen). Stand ' + d + '\nwindow.KI_DATA=' + JSON.stringify({classes: cls}) + ';\n';
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], {type: 'text/javascript'})); a.download = 'data.js'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  setHostMsg('💾 data.js gespeichert: ' + cls.reduce((n, c) => n + c.ex.length, 0) + ' Bilder (Müll ausgeschlossen, Bilder von heute dabei).');
}
/* ---- Beispiele: Favoriten ansehen, Müll aufräumen ---- */
async function setTab(){
  $('pane').innerHTML = `<div class="tmeta" id="sm0">lädt …</div><div class="small">Tippe ein Bild an: <b>Müll</b> (die Maschine benutzt es nicht mehr). Nochmal tippen: wieder dabei. ★ = so viele Kinder konnten dieses Bild am besten erkennen.</div><div class="row"><button class="btn alt" id="sauto" type="button">🧹 Automatisch aufräumen (zu leere Bilder = Müll)</button></div><div id="top3" class="top3"></div><h2 class="h2">Vom letzten Mal</h2><div id="sg0"></div><h2 class="h2">Von heute</h2><div id="sg"></div><div class="row"><button class="btn" id="sexp">💾 Datensatz speichern (data.js)</button><button class="btn alt" id="sall">Alle Bilder von heute löschen</button></div><div class="small">Am Ende speichern: Die Datei data.js ersetzt beim nächsten Mal die alte (Müll raus, heutige Bilder dabei).</div><div class="msg" id="sm1"></div>`;
  let s = {}; try { s = (await DB.get('shared')) || {}; } catch(e){}
  const ids = Object.keys(s).sort((a, b) => (s[a].t||0) - (s[b].t||0));
  const cl = window.KI_DATA.classes;
  const info = () => { const used = ENG.EX.filter(e => e.src === 'data').length, tot = cl.reduce((a, c) => a + c.ex.length, 0); $('sm0').textContent = `Vom letzten Mal: ${tot} Bilder, davon ${Object.keys(HID).length} als Müll markiert · Von heute: ${ids.length}`; };
  $('sg0').innerHTML = cl.map(c => `<div class="gal"><b>${lab(c.id)} <span class="small">${c.ex.length}</span></b><div class="th">${c.ex.map((b, i) => `<button type="button" class="tb ${isSparse(b) ? 'lazy' : ''} ${HID[c.id + '_' + i] ? 'trash' : ''}" data-k="${c.id}_${i}">${bitsSvg(b, 46, 'mini')}<i class="fv"></i></button>`).join('')}</div></div>`).join('');
  $('sg0').querySelectorAll('button').forEach(b => b.onclick = async () => { const k = b.dataset.k; if (HID[k]) delete HID[k]; else HID[k] = true; b.classList.toggle('trash', !!HID[k]); try { await DB.set('hidden/' + k, HID[k] ? true : null); } catch(e){} applyHidden(); info(); });
  $('sg').innerHTML = CLASSES.map(k => { const mine = ids.filter(i => s[i].c === k.id); return `<div class="gal"><b>${lab(k.id)} <span class="small">${mine.length}</span></b><div class="th">${mine.map(i => `<button data-i="${i}" title="löschen">${bitsSvg(s[i].b, 46, 'mini')}</button>`).join('') || '<span class="small">–</span>'}</div></div>`; }).join('') + '<div class="small">Tippe auf ein Bild von heute, um es zu löschen.</div>';
  $('sg').querySelectorAll('button').forEach(b => b.onclick = async () => { await DB.set('shared/' + b.dataset.i, null); await loadShared(); H.live.shn = SHN; applyLive(H.live); saveLive(); setTab(); });
  $('sall').onclick = async () => { if (!confirm('Alle Bilder von heute löschen?')) return; await DB.set('shared', null); await loadShared(); H.live.shn = 0; H.live.ds = 'dumb'; applyLive(H.live); saveLive(); setTab(); };
  $('sexp').onclick = exportData;
  $('sauto').onclick = async () => { let n = 0; for (const c of cl) for (let i = 0; i < c.ex.length; i++) { const k = c.id + '_' + i; if (isSparse(c.ex[i]) && !HID[k]) { HID[k] = true; n++; try { await DB.set('hidden/' + k, true); } catch(e){} } } applyHidden(); setTab(); setHostMsg(n + ' zu leere Bilder als Müll markiert.'); };
  info();
  const favs = async () => {
    let f = {}; try { f = (await DB.get('fav')) || {}; } catch(e){} const cnt = {};
    Object.values(f).forEach(u => { if (u && typeof u === 'object') Object.keys(u).forEach(c => { const k = c + '_' + u[c]; cnt[k] = (cnt[k] || 0) + 1; }); });
    document.querySelectorAll('#sg0 .tb').forEach(b => { const n = cnt[b.dataset.k] || 0; const i = b.querySelector('.fv'); if (i) i.textContent = n ? '★' + n : ''; });
    const top = cl.map(c => { let bi = -1, bn = 0; c.ex.forEach((b, i) => { const n = cnt[c.id + '_' + i] || 0; if (n > bn) { bn = n; bi = i; } }); return bi < 0 ? '' : `<span class="t3">${bitsSvg(c.ex[bi], 70, 'mini')}<b>${SYM[c.id] || ''} ★${bn}</b></span>`; }).join('');
    const t = $('top3'); if (t) t.innerHTML = top ? '<div class="small"><b>Am besten erkannt (pro Kategorie):</b></div>' + top : '<div class="small">Noch keine Favoriten.</div>';
  };
  favs(); H.timer = setInterval(() => { if (H.tab === 'set') favs(); }, 4000);
}

/* ---- Lernen: zeichnen, hinzufügen, Wiederholung ---- */
function learnTab(){
  $('pane').innerHTML = `<div class="lgrid">
    <div class="lc1"><div class="who">Zeichne etwas. Die Maschine rät mit.</div><div id="hg" class="hgrid2"></div><div class="row"><button class="btn alt tiny" id="hclr">Löschen</button></div></div>
    <div class="lc2"><div id="kib" class="kibig"></div></div>
    <div class="lc3"><div id="know" class="know"></div><div class="optcol small"><label><input type="checkbox" id="oshift"> Verschieben</label><label><input type="checkbox" id="oscale"> Skalieren</label><label><input type="checkbox" id="omir"> Spiegeln</label></div></div>
  </div>
  <div class="foot"><div class="addrow"><button class="btn alt" id="breplay">↻ Wiederholung</button><span class="small">Das ist ein:</span><div class="opts" id="addo">${optBtns(CLASSES.map(c => c.id), 'sm')}</div></div><div class="hmsg" id="hmsg">${esc(H.msg)}</div></div>`;
  H.grid = new Array(64).fill(0); H.hist = []; H.t0 = 0; H.last = null; H.replaying = false;
  buildGrid(); updateGrid(); updateKI(); updateKnow(); updateReplay();
  $('hclr').onclick = () => { if (H.replaying) return; H.grid = new Array(64).fill(0); H.hist = []; H.t0 = 0; updateGrid(); updateKI(); };
  ['shift','scale','mir'].forEach(k => { const c = $('o'+k), key = k === 'mir' ? 'mirror' : k; c.checked = !!H.live.opts[key]; c.onchange = () => { H.live.opts[key] = c.checked; applyLive(H.live); saveLive(); updateKI(); }; });
  $('breplay').onclick = replay;
  $('addo').querySelectorAll('button').forEach(b => b.onclick = () => addToSet(b.dataset.c));
}
function buildGrid(){
  const g = $('hg'); g.innerHTML = '<div class="hc"></div>'.repeat(64); let val = null;
  const at = ev => { const r = g.getBoundingClientRect(); const x = Math.floor((ev.clientX-r.left)/r.width*8), y = Math.floor((ev.clientY-r.top)/r.height*8); return (x<0||x>7||y<0||y>7) ? -1 : y*8+x; };
  const set = (c, v) => { if (H.grid[c] === v) return; H.grid[c] = v; if (!H.hist.length && !H.t0) H.t0 = 1; H.hist.push({i:c, v}); updateGrid(); if (KI.ones(H.grid)) H.last = {hist: H.hist.slice(), prev: (H.last && H.last.prev) || null}; updateKI(); updateReplay(); };
  g.onpointerdown = ev => { if (H.replaying) return; const c = at(ev); if (c < 0) return; ev.preventDefault(); val = H.grid[c] ? 0 : 1; try { g.setPointerCapture(ev.pointerId); } catch(e){} set(c, val); };
  g.onpointermove = ev => { if (val === null || H.replaying) return; const c = at(ev); if (c >= 0) set(c, val); };
  g.onpointerup = g.onpointercancel = () => { val = null; };
}
function updateGrid(){ const cs = $('hg') && $('hg').children; if (!cs) return; for (let i = 0; i < 64; i++) cs[i].className = 'hc' + (H.grid[i] ? ' b' : ''); }
function updateKI(){ const k = $('kib'); if (!k) return; k.innerHTML = '<div class="kt">🤖 Was die Maschine meint</div>' + detailHtml(H.grid, ENG, {compact: true}) + (KI.ones(H.grid) ? legendHtml : ''); }
function updateReplay(){ const b = $('breplay'); if (b) b.disabled = !H.last || H.replaying; }
function updateKnow(){
  const e = $('know'); if (!e) return; const s = H.live.ds === 'shared', c = ENG.EX.filter(x => x.src === 'data' && x.n >= 8).length, t = sharedCount();
  e.innerHTML = `<div class="kt">🧠 Was die Maschine kennt:</div><div class="dsw"><button class="opt ${s ? '' : 'on'}" id="dsA">Nur Bilder vom letzten Mal (${c})</button><button class="opt ${s ? 'on' : ''}" id="dsB">Plus unsere Bilder von heute (${t})</button></div>`;
  $('dsA').onclick = () => setDs('dumb'); $('dsB').onclick = () => setDs('shared');
}
async function setDs(v){ if (v === 'shared') { await loadShared(); H.live.shn = SHN < 0 ? 0 : SHN; } H.live.ds = v; applyLive(H.live); saveLive(); updateKnow(); updateKI(); }
async function addToSet(c){
  if (!KI.ones(H.grid)) { setHostMsg('Erst etwas zeichnen.'); return; }
  const before = ENG.guess(H.grid), pBefore = Math.round(before.find(g => g.id === c).p*100);
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  try { await DB.set('shared/' + id, {c, b: KI.toBits(H.grid), t: Date.now()}); } catch(e){ setHostMsg('⚠ Speichern hat nicht geklappt.'); return; }
  const wasDumb = H.live.ds !== 'shared';
  ENG.add(c, H.grid, 'shared'); H.live.ds = 'shared'; applyLive(H.live); SHN = (SHN < 0 ? 0 : SHN) + 1; H.live.shn = SHN; saveLive();
  H.last = H.last || {hist: H.hist.slice()}; H.last.prev = {id: c, p: pBefore};
  setHostMsg(`✚ Gespeichert als ${lab(c)}.` + (wasDumb ? ' Die Maschine benutzt jetzt auch unsere Bilder.' : '') + ' Jetzt: Wiederholung!');
  updateKnow(); updateKI(); updateReplay();
}
function replay(){
  if (!H.last || H.replaying) return; const hist = H.last.hist.slice(), prev = H.last.prev; if (!hist.length) return;
  H.replaying = true; updateReplay(); $('hclr').disabled = true;
  H.grid = new Array(64).fill(0); updateGrid(); updateKI();
  const dt = Math.max(70, Math.min(260, 4500/hist.length)); let k = 0;
  const step = () => {
    if (k >= hist.length) {
      H.replaying = false; updateReplay(); $('hclr').disabled = false;
      const l = ENG.guess(H.grid);
      if (prev) { const g = l.find(x => x.id === prev.id); setHostMsg(`Vorher: ${lab(prev.id)} ${prev.p} %  →  Jetzt: ${lab(prev.id)} ${Math.round(g.p*100)} %` + (l[0].id === prev.id ? ' ✔ erkannt!' : '')); }
      return;
    }
    const h = hist[k++]; H.grid[h.i] = h.v; updateGrid(); updateKI(); setTimeout(step, dt);
  };
  setTimeout(step, 400);
}

/* ---- Klasse ---- */
async function classTab(){
  $('pane').innerHTML = `<div class="tmeta" id="tm">lädt …</div><div id="tb"></div><div class="row"><button class="btn alt" id="exj">Daten speichern (JSON)</button><button class="btn alt" id="exc">Tabelle speichern (CSV)</button><button class="btn" id="exd">💾 Datensatz speichern (data.js)</button><button class="btn alt" id="rst">Spiel zurücksetzen</button><button class="btn alt" id="dal">Alle Kinder löschen</button></div><div class="msg" id="cm"></div>`;
  const stats = async () => { let rounds = {}, votes = {}; try { rounds = (await DB.get('rounds')) || {}; votes = (await DB.get('votes')) || {}; } catch(e){} const out = {}; Object.keys(rounds).forEach(r => { const v = votes[r] || {}; Object.keys(v).forEach(k => { out[k] = out[k] || {ok: 0, n: 0}; out[k].n++; if (v[k] === rounds[r].t) out[k].ok++; }); }); return {out, nr: Object.keys(rounds).length}; };
  const draw = async () => {
    await loadUsers(); const st = await stats(); const keys = Object.keys(H.users).sort((a, b) => (H.users[a].name || a).localeCompare(H.users[b].name || b, 'de'));
    $('tb').innerHTML = `<table class="tbl"><thead><tr><th>Kind</th><th>Punkte</th><th>richtig getippt</th><th>zuletzt</th><th></th></tr></thead><tbody>${keys.map(k => { const u = H.users[k], n = Object.keys(u.d || {}).length, s = st.out[k] || {ok: 0, n: 0};
      return `<tr class="${n >= TOTAL_IDS ? 'fin' : ''}"><td class="nmc">${esc(u.name || k)}</td><td><b>${n}</b>/${TOTAL_IDS}</td><td>${s.ok} von ${st.nr}</td><td>${ago(u.seen)}</td><td><a href="#" data-del="${esc(k)}" class="lnk">✕</a></td></tr>`; }).join('')}</tbody></table>`;
    $('tm').textContent = `${keys.length} Kinder · ${st.nr} Bilder geraten · aktualisiert ${new Date().toLocaleTimeString('de-DE')}`;
    document.querySelectorAll('[data-del]').forEach(a => a.onclick = async ev => { ev.preventDefault(); const k = a.dataset.del; if (confirm('„' + ((H.users[k]||{}).name || k) + '“ wirklich löschen?')) { await DB.set('users/' + k, null); draw(); } });
  };
  await draw(); H.timer = setInterval(() => { if (H.tab === 'class') draw(); }, 5000);
  const dl = (name, text, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type})); a.download = name; document.body.appendChild(a); a.click(); a.remove(); };
  $('exj').onclick = async () => { const data = {format:'mensch-maschine', saved:new Date().toISOString(), users:(await DB.get('users')) || {}, shared:(await DB.get('shared')) || {}, rounds:(await DB.get('rounds')) || {}, votes:(await DB.get('votes')) || {}, fav:(await DB.get('fav')) || {}, hidden:(await DB.get('hidden')) || {}}; dl('mensch-maschine-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(data, null, 1), 'application/json'); };
  $('exd').onclick = exportData;
  $('exc').onclick = async () => { await loadUsers(); const st = await stats(); const rows = [['Name','Punkte','richtig getippt','von']]; Object.keys(H.users).forEach(k => { const u = H.users[k], s = st.out[k] || {ok: 0}; rows.push([u.name || k, Object.keys(u.d || {}).length + '/' + TOTAL_IDS, s.ok, st.nr]); }); dl('mensch-maschine.csv', '﻿' + rows.map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(';')).join('\r\n'), 'text/csv'); };
  $('rst').onclick = async () => { if (!confirm('Spiel zurücksetzen? (Punktestand, Runden und Tipps werden gelöscht. Kinder und Bilder bleiben.)')) return; H.live = freshLive(H.live); H.recent = []; await DB.set('votes', null); await DB.set('rounds', null); await saveLive(); renderScore(); $('cm').textContent = 'Zurückgesetzt.'; };
  $('dal').onclick = () => { const w = prompt('Alle Kinder löschen? Zur Bestätigung LÖSCHEN tippen:'); if (w && w.trim().toUpperCase() === 'LÖSCHEN') { DB.set('users', null).then(() => DB.set('fav', null)).then(() => DB.set('draws', null)).then(() => { draw(); $('cm').textContent = 'Alle Kinder gelöscht.'; }); } };
}

/* ===== Start ===== */
(function start(){
  if (Q.has('lehrer')) { renderTeacherGate(); return; }
  const me = localStorage.getItem(SK+'me');
  if (me) { DB.get('users/'+me).then(u => { if (u) { $('app') && login(u.name || me, true); } else renderLogin(); }).catch(() => renderLogin()); }
  else renderLogin();
})();
