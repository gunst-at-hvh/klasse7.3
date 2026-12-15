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
const CH = ['1 · Mensch', '2 · Maschine', '3 · Lernen', '4 · Spiel'];
const FLIP = (b, idx) => { const a = KI.toArr(b); idx.forEach(i => a[i] = a[i] ? 0 : 1); return a; };
const SHIFTR = b => { const a = KI.toArr(b), o = new Array(64).fill(0); for (let y = 0; y < 8; y++) for (let x = 0; x < 7; x++) o[y*8+x+1] = a[y*8+x]; return o; };
const PAIRS = [[KI.toArr(HERZ), FLIP(HERZ, [9, 26, 43])], [KI.toArr(HERZ), SHIFTR(HERZ)]];
function panels(){ return [
  {ch:0, img:'m1', id:'a1', cap:'Ein Mensch [[erkennt]] Bilder sofort.', sub:'Ein Blick reicht.'},
  {ch:0, t:'quick', ids:['a2','a3'], rounds:[{c:'haus', o:['auto','haus','baum','stern']}, {c:'stern', o:['herz','rakete','stern','haken']}]},
  {ch:1, img:'c1', id:'b1', cap:'Die Maschine sieht nur [[Nullen]] und [[Einsen]].', sub:'Kein Herz. Nur Pixel.'},
  {ch:1, t:'bits', id:'b2', cap:'So sieht die Maschine ein Herz: lauter [[Pixel]].'},
  {ch:1, t:'diff', id:'b3', pair:0},
  {ch:1, t:'diff', id:'b4', pair:1},
  {ch:1, id:'b5', cap:'Sie sucht das Beispiel mit den [[wenigsten]] Unterschieden.', sub:'Das ist dann ihr Tipp.'},
  {ch:1, t:'try', id:'b6'},
  {ch:2, img:'l1', id:'c1', cap:'Mehr Beispiele: besser raten. Die Maschine [[lernt]].'},
  {ch:2, t:'learn', id:'c2'},
  {ch:3, t:'live'},
  {ch:3, t:'solo', ids:['e1','e2','e3']},
  {ch:3, t:'fin', img:'f1', id:'f1', cap:'Mensch: erkennt Bilder [[sofort]]. Maschine: [[vergleicht]] Muster.'}
]; }
const pids = p => p.ids || (p.id ? [p.id] : []);
function reach(){ for (let i = 0; i < ALL.length; i++) if (pids(ALL[i].p).some(id => !D[id])) return i; return ALL.length - 1; }

function renderApp(){
  shell(`<div class="top"><b>🧠 Mensch & Maschine</b><span class="sp"></span><span id="sync" class="sync"></span><span>${esc(ME.name)}</span><button class="lnk" id="mn">⋯</button></div>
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
  $('mn').onclick = menu; setSync('ok');
  goto(reach(), true);
  clearInterval(pollT); poll(); pollT = setInterval(poll, 2000);
}
function goto(i){
  if (i < 0 || i >= N || i > reach()) return;
  CUR = i; { const v = $('vp'); if (v) { v.scrollLeft = 0; v.scrollTop = 0; } } track.style.transform = `translateX(${7 - 90*CUR}%)`;
  ALL.forEach((a, k) => a.el.classList.toggle('act', k===CUR));
  const a = ALL[CUR]; if (a.on) a.on();
  refresh();
  if (!localStorage.getItem(SK+'hint') && a.el.querySelector('.gw:not(.ok)')) {
    localStorage.setItem(SK+'hint','1');
    const o = document.createElement('div'); o.className='overlay';
    o.innerHTML = '<div class="card">Tippe die <span style="color:#aaa">grauen Wörter</span> selbst ab.<br>So merkst du sie dir.<div class="row"><button class="btn">OK</button></div></div>';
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
  if (p.t === 'try') return tryPanel(el, p, chip, result, done);
  if (p.t === 'learn') return learnPanel(el, p, chip, result, done);
  if (p.t === 'live') return livePanel(el, p, chip, result);
  if (p.t === 'solo') return soloPanel(el, p, chip, result);
  const pic = p.img ? `<div class="picw"><img class="pic" src="${IMG[p.img]}" alt=""></div>` : '';
  const chain = p.t === 'fin' ? '<div class="chain"><span>Information</span><i>▶</i><span>codieren</span><i>▶</i><span>Nachricht</span><i>▶</i><span>Kanal</span><i>▶</i><span>decodieren</span><i>▶</i><span>Information</span></div><div class="fin" id="finbox"></div>' : '';
  el.innerHTML = `${chip}${pic}${p.cap ? `<div class="cap">${ghostify(esc(p.cap))}</div>` : ''}${p.sub ? `<div class="sub">${ghostify(esc(p.sub))}</div>` : ''}${chain}`;
  if (p.id) wireWords(el, done, () => mark(p.id));
  if (p.t === 'fin') result.on = () => { const v = Object.values(E).filter(x => x && x.ok); const n = Object.keys(E).length; $('finbox').innerHTML = n ? `<div class="card">Die Maschine hat <b>${v.length} von ${n}</b> deiner Bilder erkannt.<br><span class="small">Beim nächsten Mal weiß sie noch mehr: Sie lernt aus jedem Beispiel.</span></div>` : ''; };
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
/* Probier die Maschine */
function tryPanel(el, p, chip, result, done){
  el.innerHTML = `${chip}<div class="cap">Male ein <u>Herz</u>.</div><div class="sub">Die Maschine rät mit.</div><div class="ed"></div><div class="kib"></div><div class="row"><button class="btn alt" id="tc">Löschen</button><button class="btn" id="td">Fertig</button></div><div class="msg"></div>`;
  const kib = el.querySelector('.kib'), msg = el.querySelector('.msg');
  const draw = b => { kib.innerHTML = guessBox(KI.toArr(b), E0, {n:3}).html; };
  const ed = pixEditor(el.querySelector('.ed'), '0'.repeat(64), 28, draw); draw('0'.repeat(64));
  el.querySelector('#tc').onclick = () => ed.clear();
  el.querySelector('#td').onclick = () => { const b = ed.get(); if ((b.match(/1/g)||[]).length < 6) { msg.textContent = 'Male ein bisschen mehr.'; return; } const l = E0.guess(KI.toArr(b)); msg.className = 'msg ok'; msg.textContent = 'Die Maschine meint: ' + NAME[l[0].id] + '.'; mark(p.id); };
  if (done) { msg.className = 'msg ok'; msg.textContent = 'Geschafft.'; }
  return result;
}
/* Der Maschine ein Beispiel geben */
function learnPanel(el, p, chip, result, done){
  el.innerHTML = `${chip}<div class="cap">Gib ihr ein Beispiel.</div><div class="sub">Male ein Herz auf <u>deine</u> Art. Tippe auf <b>Prüfen</b>.</div><div class="ed"></div><div class="kib" id="lk"></div><div class="row"><button class="btn alt" id="lc">Löschen</button><button class="btn" id="lp">Prüfen</button></div><div class="learn" id="ls"></div><div class="msg" id="lm"></div>`;
  const eng = newEngine(); eng.opts.shared = false;
  let before = null, saved = false;
  const kib = el.querySelector('#lk'), ls = el.querySelector('#ls'), msg = el.querySelector('#lm');
  const draw = b => { kib.innerHTML = guessBox(KI.toArr(b), eng, {n:2, detail:false}).html; };
  const ed = pixEditor(el.querySelector('.ed'), '0'.repeat(64), 24, draw); draw('0'.repeat(64));
  el.querySelector('#lc').onclick = () => ed.clear();
  const pHerz = a => { const l = eng.guess(a); return Math.round(l.find(g => g.id === 'herz').p * 100); };
  el.querySelector('#lp').onclick = () => {
    const b = ed.get(); if ((b.match(/1/g)||[]).length < 6) { msg.textContent = 'Male ein bisschen mehr.'; return; }
    const a = KI.toArr(b), ph = pHerz(a);
    if (!saved) { before = ph; ls.innerHTML = `<div class="card">Die Maschine hält es zu <b>${ph} %</b> für ein Herz.<br><button class="btn" id="ladd">Als Herz merken</button></div>`;
      el.querySelector('#ladd').onclick = () => { eng.add('herz', a, 'mine'); saved = true; ls.innerHTML = '<div class="card">Gemerkt! Tippe nochmal auf <b>Prüfen</b>.</div>'; msg.textContent = ''; }; }
    else { ls.innerHTML = `<div class="card">Vorher: <b>${before} %</b> → jetzt: <b>${ph} %</b> Herz.<br>Du hast der Maschine etwas beigebracht.</div>`; msg.className = 'msg ok'; msg.textContent = 'Geschafft!'; mark(p.id); }
  };
  if (done) { msg.className = 'msg ok'; msg.textContent = 'Geschafft.'; }
  return result;
}

/* Live-Spiel am Beamer */
function livePanel(el, p, chip, result){
  el.innerHTML = `${chip}<div class="cap">Das Spiel am Beamer</div><div id="lv"></div>`;
  result.on = () => renderLive(true);
  return result;
}
let LV_KEY = '';
async function poll(){
  if (!ME) return;
  try { const L = await DB.get('live'); const first = !LIVE; LIVE = L; applyLive(L); if (L && L.ds === 'shared' && (L.shn||0) !== SHN) await loadShared(); if (first && L && L.ds === 'shared') await loadShared(); } catch(e){ return; }
  renderLive(false); badge();
}
function badge(){
  let b = $('lvb'); const on = LIVE && LIVE.phase === 'draw';
  if (!b) { b = document.createElement('span'); b.id = 'lvb'; const t = document.querySelector('.top .sp'); if (t) t.after(b); }
  if (b) b.textContent = on ? '🔴 Spiel läuft' : '';
}
async function vote(c){ if (!LIVE || LIVE.phase !== 'draw') return; try { await DB.set(`votes/${LIVE.rnd}/${ME.key}`, c); } catch(e){} }
function renderLive(force){
  const host = $('lv'); if (!host) return;
  const L = LIVE || {phase:'idle'}; const role = L.drawer === ME.key ? 'draw' : L.guesser === ME.key ? 'guess' : 'class';
  const key = [L.rnd, L.phase, role].join('|'); if (key === LV_KEY && !force) { if (L.phase === 'reveal') fillReveal(host, L); return; } LV_KEY = key;
  if (L.phase === 'draw') {
    if (role === 'draw') host.innerHTML = `<div class="card big">✏️ Du zeichnest!<br><span class="motif">${lab(L.target)}</span><div class="small">Geh nach vorn. Verrate es nicht!</div></div>`;
    else { host.innerHTML = `<div class="card">${role === 'guess' ? '🤔 <b>Du bist dran!</b> Rate gegen die Maschine.' : '👀 Tippe mit: Was wird das?'}<div class="small">${esc(L.drawerName || '')} zeichnet am Beamer.</div></div><div class="opts" id="lo">${optBtns(CLASSES.map(c => c.id))}</div><div class="msg" id="lq"></div>`;
      host.querySelectorAll('#lo button').forEach(b => b.onclick = () => { host.querySelectorAll('#lo button').forEach(x => x.classList.remove('on')); b.classList.add('on'); host.querySelector('#lq').textContent = 'Dein Tipp: ' + lab(b.dataset.c) + ' (du kannst ihn noch ändern)'; vote(b.dataset.c); }); }
  } else if (L.phase === 'reveal') { host.innerHTML = '<div id="lrv"></div>'; fillReveal(host, L); }
  else host.innerHTML = '<div class="card">Gleich geht es los.<br><span class="small">Schau nach vorn zum Beamer. Hier erscheint, was du tun sollst.</span></div>';
}
async function fillReveal(host, L){
  const r = L.res || {}; const box = host.querySelector('#lrv'); if (!box) return;
  let mine = ''; if (L.drawer !== ME.key) { try { const v = await DB.get(`votes/${L.rnd}/${ME.key}`); mine = v ? `<div>Dein Tipp: ${lab(v)} ${v === L.target ? '✔' : '✘'}</div>` : '<div>Du hast nicht getippt.</div>'; } catch(e){} }
  box.innerHTML = `<div class="card big">Es war:<br><span class="motif">${lab(L.target)}</span></div><div class="card">${mine}<div>${esc(L.guesserName || '')}: ${r.humOk ? '✔' : '✘'} · Maschine: ${r.kiOk ? '✔' : '✘'}</div><div class="small">Stand: Mensch ${(L.score||{}).hum||0} : ${(L.score||{}).ki||0} Maschine</div></div>`;
}
/* Einzel-Raten */
function soloPanel(el, p, chip, result){
  el.innerHTML = `${chip}<div class="cap" id="sc">…</div><div class="sub" id="ss">Male es. Die Maschine rät mit.</div><div class="ed"></div><div class="kib"></div><div class="row"><button class="btn alt" id="sx">Löschen</button><button class="btn" id="sf">Fertig</button></div><div class="msg" id="sm"></div>`;
  let idx = -1, target = null, last = null, closed = false; const used = [];
  const kib = el.querySelector('.kib'), msg = el.querySelector('#sm'), cap = el.querySelector('#sc');
  const draw = b => { if (closed) return; const g = guessBox(KI.toArr(b), ENG, {n:3, detail:false}); kib.innerHTML = g.html; };
  const ed = pixEditor(el.querySelector('.ed'), '0'.repeat(64), 26, draw);
  function nextTask(){
    idx = p.ids.findIndex(id => !D[id]);
    if (idx < 0) { const v = p.ids.map(id => E[id]).filter(Boolean); cap.textContent = 'Fertig!'; el.querySelector('#ss').textContent = v.length ? `Die Maschine hat ${v.filter(x => x.ok).length} von ${v.length} deiner Bilder erkannt.` : ''; el.querySelector('.ed').style.display = 'none'; kib.innerHTML = ''; el.querySelector('.row').style.display = 'none'; msg.textContent = ''; return; }
    let t; do { t = pick(CLASSES).id; } while (used.includes(t) && used.length < CLASSES.length); used.push(t); target = t;
    cap.innerHTML = `Male: <span class="motif">${lab(t)}</span>`; el.querySelector('#ss').textContent = `Bild ${idx+1} von ${p.ids.length}. Male es. Die Maschine rät mit.`;
    closed = false; ed.lock(false); ed.clear(); kib.innerHTML = ''; msg.textContent = ''; msg.className = 'msg'; el.querySelector('#sf').textContent = 'Fertig'; last = null;
  }
  el.querySelector('#sx').onclick = () => { if (!closed) ed.clear(); };
  el.querySelector('#sf').onclick = () => {
    if (last) { last = null; nextTask(); return; }
    const b = ed.get(); if ((b.match(/1/g)||[]).length < 3) { msg.className = 'msg'; msg.textContent = 'Male erst etwas.'; return; }
    const a = KI.toArr(b), list = ENG.guess(a), rank = list.findIndex(g => g.id === target) + 1, ok = rank === 1;
    saveE(p.ids[idx], {c: target, ok: ok ? 1 : 0, r: rank, t: Date.now()}); mark(p.ids[idx]);
    closed = true; ed.lock(true); last = {ok};
    kib.innerHTML = guessBox(a, ENG, {n:3, target, detail:false}).html;
    msg.className = 'msg ' + (ok ? 'ok' : ''); msg.textContent = ok ? `Erkannt! Die Maschine sagt: ${NAME[target]}.` : `Die Maschine denkt an ${NAME[list[0].id]}. ${NAME[target]} liegt auf Platz ${rank}.`;
    el.querySelector('#sf').textContent = p.ids.every(id => D[id]) ? 'Weiter' : 'Nächstes Motiv';
    if (p.ids.every(id => D[id])) { el.querySelector('#sf').onclick = () => goto(CUR+1); refresh(); }
  };
  result.on = async () => { if (LIVE && LIVE.ds === 'shared') await loadShared(); if (idx < 0 || (!closed && !last)) nextTask(); };
  nextTask(); return result;
}

/* ===================== Lehrkraft / Beamer ===================== */
function renderTeacherGate(){
  shell(`<div class="page"><h1>Lehrkraft</h1><input id="pw" class="nm" type="password" placeholder="Passwort"><button class="btn" id="ok">Weiter</button><div id="m" class="err"></div></div>`);
  const run = () => { if ($('pw').value === (TEST ? (CFG.teacherPwTest || 'test') : (CFG.teacherPw || 'hvh73'))) renderHost(); else $('m').textContent = 'Falsch.'; };
  $('ok').onclick = run; $('pw').addEventListener('keydown', e => { if (e.key==='Enter') run(); }); $('pw').focus();
}
const H = {grid: new Array(64).fill(0), hist: [], t0: 0, live: null, users: {}, kiHit: null, last: null, replaying: false, tab: 'game', hideKI: false, recent: [], list: [], peek: false, msg: ''};
const TOTAL_IDS = 15;

async function saveLive(){ H.live.t = Date.now(); try { await DB.set('live', H.live); } catch(e){ setHostMsg('⚠ Speichern hat nicht geklappt (Verbindung?)'); } }
function setHostMsg(t){ H.msg = t; const m = $('hmsg'); if (m) m.textContent = t; }
async function renderHost(){
  shell(`<div class="hostwrap"><div class="hbar"><div class="htabs"><button data-t="game">🎮 Spiel</button><button data-t="class">👥 Klasse</button><button data-t="set">🧠 Datensatz</button></div><div id="score" class="score"></div></div><div id="pane"></div></div>`, 'host');
  document.querySelectorAll('.htabs button').forEach(b => b.onclick = () => { H.tab = b.dataset.t; showTab(); });
  let L = null; try { L = await DB.get('live'); } catch(e){}
  H.live = L || {rnd: 0, phase: 'idle', ds: 'dumb', opts: {shift:false, scale:false, mirror:false}, score: {hum:0, ki:0}, used: [], shn: 0};
  H.live.score = H.live.score || {hum:0, ki:0}; H.live.used = H.live.used || []; H.live.opts = H.live.opts || {};
  await loadShared(); H.live.shn = SHN < 0 ? 0 : SHN; applyLive(H.live);
  showTab();
}
function showTab(){
  document.querySelectorAll('.htabs button').forEach(b => b.classList.toggle('on', b.dataset.t === H.tab));
  clearInterval(H.timer); H.timer = null;
  if (H.tab === 'game') gameTab(); else if (H.tab === 'class') classTab(); else setTab();
  renderScore();
}
function renderScore(){
  const s = H.live.score || {hum:0, ki:0}; const e = $('score'); if (!e) return;
  e.innerHTML = `<span class="sc">Mensch <b>${s.hum}</b></span> : <span class="sc"><b>${s.ki}</b> Maschine</span>`;
}

/* ---- Spiel-Ansicht ---- */
function gameTab(){
  $('pane').innerHTML = `<div class="stage">
    <div class="left"><div id="who" class="who"></div><div id="hg" class="hgrid2"></div>
      <div class="row"><button class="btn alt tiny" id="hclr">Löschen</button><button class="btn alt tiny" id="hpeek">👁 Motiv (halten)</button><span id="peek" class="peek"></span></div></div>
    <div class="right"><div id="know" class="know"></div><div class="row small"><label><input type="checkbox" id="oshift"> Verschieben</label><label><input type="checkbox" id="oscale"> Skalieren</label><label><input type="checkbox" id="omir"> Spiegeln</label><label><input type="checkbox" id="ohide"> KI verdecken</label></div><div id="result"></div><div id="kib" class="kibig"></div><div id="votes" class="votes"></div></div>
  </div>
  <div class="foot"><div class="ctrl"><button class="btn" id="bduel">🎲 Neues Duell</button><button class="btn" id="breveal">✅ Aufdecken</button><button class="btn" id="bnext">▶ Nächste Runde</button><button class="btn alt" id="breplay">↻ Wiederholung</button></div>
  <div class="addrow"><span class="small">Zum Datensatz hinzufügen als:</span><div class="opts" id="addo">${optBtns(CLASSES.map(c => c.id), 'sm')}</div></div>
  <div class="hmsg" id="hmsg">${esc(H.msg)}</div></div>`;
  buildGrid(); updateGrid(); updateKI(); updateWho(); updateButtons(); updateKnow();
  $('hclr').onclick = () => { if (H.replaying) return; H.grid = new Array(64).fill(0); H.hist = []; H.t0 = 0; H.kiHit = null; updateGrid(); updateKI(); };
  const pk = $('hpeek'); const show = v => { H.peek = v; $('peek').textContent = v && H.live.phase === 'draw' ? lab(H.live.target) : ''; };
  pk.onpointerdown = () => show(true); pk.onpointerup = pk.onpointerleave = pk.onpointercancel = () => show(false);
  ['shift','scale','mir'].forEach(k => { const c = $('o'+k); const key = k === 'mir' ? 'mirror' : k; c.checked = !!H.live.opts[key]; c.onchange = () => { H.live.opts[key] = c.checked; applyLive(H.live); saveLive(); updateKI(); }; });
  $('ohide').checked = H.hideKI; $('ohide').onchange = () => { H.hideKI = $('ohide').checked; updateKI(); };
  $('bduel').onclick = newDuel; $('breveal').onclick = reveal; $('bnext').onclick = nextRound; $('breplay').onclick = replay;
  $('addo').querySelectorAll('button').forEach(b => b.onclick = () => addToSet(b.dataset.c));
  if (H.live.phase === 'reveal') showResult();
  H.timer = setInterval(pollVotes, 2000); pollVotes();
}
function buildGrid(){
  const g = $('hg'); g.innerHTML = '<div class="hc"></div>'.repeat(64); let val = null;
  const at = ev => { const r = g.getBoundingClientRect(); const x = Math.floor((ev.clientX-r.left)/r.width*8), y = Math.floor((ev.clientY-r.top)/r.height*8); return (x<0||x>7||y<0||y>7) ? -1 : y*8+x; };
  const set = (c, v) => { if (H.grid[c] === v) return; H.grid[c] = v; if (!H.hist.length && !H.t0) H.t0 = performance.now(); H.hist.push({i:c, v, t: performance.now() - H.t0}); updateGrid(); changed(); };
  g.onpointerdown = ev => { if (H.replaying) return; const c = at(ev); if (c < 0) return; ev.preventDefault(); val = H.grid[c] ? 0 : 1; try { g.setPointerCapture(ev.pointerId); } catch(e){} set(c, val); };
  g.onpointermove = ev => { if (val === null || H.replaying) return; const c = at(ev); if (c >= 0) set(c, val); };
  g.onpointerup = g.onpointercancel = () => { val = null; };
}
function updateGrid(){ const cs = $('hg') && $('hg').children; if (!cs) return; for (let i = 0; i < 64; i++) cs[i].className = 'hc' + (H.grid[i] ? ' b' : ''); }
function changed(){
  if (KI.ones(H.grid)) H.last = {grid: H.grid.slice(), hist: H.hist.slice(), target: H.live.phase === 'draw' ? H.live.target : (H.last && H.last.target), prev: (H.last && H.last.prev) || null};
  const l = ENG.guess(H.grid);
  if (H.live.phase === 'draw' && KI.ones(H.grid)) { if (l[0].id === H.live.target) { if (!H.kiHit) H.kiHit = {t: performance.now() - H.t0, px: KI.ones(H.grid)}; } else H.kiHit = null; }
  updateKI();
}
function updateKI(){
  const k = $('kib'); if (!k) return;
  if (H.hideKI && H.live.phase === 'draw') { k.innerHTML = '<div class="card">🤖 Die Maschine schaut … <span class="small">(verdeckt)</span></div>'; return; }
  const tg = H.live.phase === 'reveal' ? H.live.target : null;
  const g = guessBox(H.grid, ENG, {n: 4, target: tg, size: 84});
  k.innerHTML = '<div class="kt">🤖 Was die Maschine meint</div>' + g.html;
}
function updateKnow(){
  const c = ENG.count(), s = H.live.ds === 'shared';
  const e = $('know'); if (!e) return;
  e.innerHTML = `<span class="chip">🧠 Die Maschine kennt <b>${c.data}</b> Bilder der letzten Stunde${s ? ` + <b>${c.shared}</b> von heute` : ''}</span> <button class="btn alt tiny" id="bds">${s ? 'Nur Bilder von letzter Stunde' : 'Auch unsere Bilder von heute'}</button>`;
  $('bds').onclick = () => { H.live.ds = s ? 'dumb' : 'shared'; applyLive(H.live); saveLive(); updateKnow(); updateKI(); };
}
function updateWho(){
  const L = H.live, e = $('who'); if (!e) return; const d = L.duel;
  if (L.phase === 'idle' || !d) { e.innerHTML = d && d.done ? `🏁 Duell beendet: <b>${esc(d.aName)} ${d.pa} : ${d.pb} ${esc(d.bName)}</b>` : 'Freies Zeichnen. <span class="small">Für ein Spiel: Neues Duell.</span>'; return; }
  e.innerHTML = `Runde ${d.round} von 2 · ✏️ <b>${esc(L.drawerName)}</b> zeichnet · 🤔 <b>${esc(L.guesserName)}</b> rät` + (L.phase === 'draw' ? `<div class="small">Das Motiv steht auf dem Handy von ${esc(L.drawerName)}.</div>` : '');
}
function updateButtons(){
  const ph = H.live.phase, d = H.live.duel;
  $('bduel').disabled = ph !== 'idle';
  $('breveal').disabled = ph !== 'draw';
  $('bnext').disabled = ph !== 'reveal' || !d;
  $('bnext').textContent = d && d.round === 1 ? '▶ Seitenwechsel: Runde 2' : '▶ Duell beenden';
  $('breplay').disabled = !H.last || H.replaying || ph === 'draw';
}
async function loadUsers(){ try { H.users = (await DB.get('users')) || {}; Object.keys(H.users).forEach(k => { if (!H.users[k] || typeof H.users[k] !== 'object') delete H.users[k]; }); } catch(e){} }
async function newDuel(){
  await loadUsers();
  const now = Date.now(), L = H.live; const all = Object.keys(H.users);
  const fresh = all.filter(k => !(L.used || []).includes(k));
  let pool = fresh.filter(k => now - (H.users[k].seen || 0) < 20*60*1000);
  if (pool.length < 2) pool = fresh; if (pool.length < 2) { L.used = []; pool = all.filter(k => now - (H.users[k].seen || 0) < 20*60*1000); if (pool.length < 2) pool = all; }
  if (pool.length < 2) { setHostMsg('Zu wenige Kinder angemeldet (mindestens 2 nötig).'); return; }
  const a = pool.splice(Math.floor(Math.random()*pool.length), 1)[0], b = pick(pool);
  L.used = (L.used || []).concat([a, b]);
  L.duel = {a, b, aName: H.users[a].name || a, bName: H.users[b].name || b, round: 1, pa: 0, pb: 0, done: false};
  setHostMsg(''); startRound();
}
function startRound(){
  const L = H.live, d = L.duel, first = d.round === 1;
  L.drawer = first ? d.a : d.b; L.drawerName = first ? d.aName : d.bName; L.guesser = first ? d.b : d.a; L.guesserName = first ? d.bName : d.aName;
  let t; do { t = pick(CLASSES).id; } while (H.recent.includes(t) && H.recent.length < CLASSES.length); H.recent = [t].concat(H.recent).slice(0, 4);
  L.target = t; L.rnd = Date.now(); L.phase = 'draw'; L.res = null;
  H.grid = new Array(64).fill(0); H.hist = []; H.t0 = 0; H.kiHit = null; H.last = null; $('result').innerHTML = '';
  saveLive(); updateGrid(); updateKI(); updateWho(); updateButtons(); renderVotes({});
}
async function pollVotes(){
  if (H.tab !== 'game' || H.live.phase !== 'draw') return;
  try { renderVotes((await DB.get('votes/' + H.live.rnd)) || {}); } catch(e){}
}
function renderVotes(v){
  const e = $('votes'); if (!e) return; const L = H.live;
  if (L.phase === 'draw') { const n = Object.keys(v).length; e.innerHTML = `<div class="card">✋ Tipps der Klasse: <b>${n}</b> abgegeben</div>`; }
  else if (L.phase === 'reveal') {
    const cnt = {}; Object.values(v).forEach(c => cnt[c] = (cnt[c]||0) + 1); const tot = Object.values(cnt).reduce((a, b) => a + b, 0) || 1;
    e.innerHTML = '<div class="kt">✋ Tipps der Klasse</div>' + CLASSES.filter(c => cnt[c.id]).sort((a, b) => cnt[b.id] - cnt[a.id]).map(c => `<div class="bar ${c.id === L.target ? 'tg' : ''}"><span class="bn">${lab(c.id)}</span><span class="bb"><i style="width:${Math.round(cnt[c.id]/tot*100)}%"></i></span><span class="bp">${cnt[c.id]}</span></div>`).join('');
  } else e.innerHTML = '';
}
async function reveal(){
  const L = H.live; if (L.phase !== 'draw') return;
  let votes = {}; try { votes = (await DB.get('votes/' + L.rnd)) || {}; } catch(e){}
  const list = KI.ones(H.grid) ? ENG.guess(H.grid) : []; const rank = list.findIndex(g => g.id === L.target) + 1;
  const kiOk = list.length && list[0].id === L.target, guess = votes[L.guesser] || null, humOk = guess === L.target;
  const pT = list.length ? Math.round(list.find(g => g.id === L.target).p*100) : 0;
  L.res = {ki: list.length ? list[0].id : null, kiOk: kiOk ? 1 : 0, rank, guess, humOk: humOk ? 1 : 0, kiT: H.kiHit ? Math.round(H.kiHit.t/100)/10 : null, kiPx: H.kiHit ? H.kiHit.px : null};
  L.score.hum += humOk ? 1 : 0; L.score.ki += kiOk ? 1 : 0;
  const d = L.duel; if (d) { if (d.round === 1) d.pb += humOk ? 1 : 0; else d.pa += humOk ? 1 : 0; }
  L.phase = 'reveal'; if (H.last) H.last.prev = {id: L.target, p: pT, top: list.length ? list[0].id : null};
  await saveLive(); renderScore(); updateButtons(); updateWho(); updateKI(); renderVotes(votes); showResult();
}
function showResult(){
  const L = H.live, r = L.res || {}, e = $('result'); if (!e) return;
  e.innerHTML = `<div class="reveal"><div class="rt">Es war: <span class="motif">${lab(L.target)}</span></div>
   <div class="rr"><div class="rc ${r.humOk ? 'ok' : 'no'}">🤔 ${esc(L.guesserName || '')}<br><b>${r.guess ? lab(r.guess) : 'kein Tipp'}</b><br>${r.humOk ? '✔ richtig' : '✘ falsch'}</div>
   <div class="rc ${r.kiOk ? 'ok' : 'no'}">🤖 Maschine<br><b>${r.ki ? lab(r.ki) : '–'}</b><br>${r.kiOk ? '✔ richtig' : '✘ falsch (Platz ' + (r.rank || '–') + ')'}${r.kiT != null ? `<div class="small">hat es nach ${r.kiPx} Pixel${r.kiPx === 1 ? '' : 'n'} erkannt</div>` : ''}</div></div></div>`;
}
function nextRound(){
  const L = H.live, d = L.duel; if (!d || L.phase !== 'reveal') return;
  if (d.round === 1) { d.round = 2; $('result').innerHTML = ''; startRound(); }
  else { d.done = true; L.phase = 'idle'; saveLive(); $('result').innerHTML = `<div class="reveal"><div class="rt">🏁 Duell: ${esc(d.aName)} <span class="motif">${d.pa} : ${d.pb}</span> ${esc(d.bName)}</div></div>`; updateWho(); updateButtons(); updateKI(); renderVotes({}); }
}
async function addToSet(c){
  if (!KI.ones(H.grid)) { setHostMsg('Erst etwas zeichnen.'); return; }
  const before = ENG.guess(H.grid), pBefore = Math.round(before.find(g => g.id === c).p*100), topBefore = before[0].id;
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  try { await DB.set('shared/' + id, {c, b: KI.toBits(H.grid), t: Date.now()}); } catch(e){ setHostMsg('⚠ Speichern hat nicht geklappt.'); return; }
  const wasDumb = H.live.ds !== 'shared';
  ENG.add(c, H.grid, 'shared'); H.live.ds = 'shared'; applyLive(H.live); SHN = (SHN < 0 ? 0 : SHN) + 1; H.live.shn = SHN; saveLive();
  if (H.last) H.last.prev = {id: c, p: pBefore, top: topBefore};
  setHostMsg(`✚ Als ${lab(c)} gespeichert.` + (wasDumb ? ' Die Maschine benutzt ab jetzt auch eure Bilder.' : '') + ' Jetzt: Wiederholung!');
  updateKnow(); updateKI(); updateButtons();
}
function replay(){
  if (!H.last || H.replaying) return;
  const hist = H.last.hist.slice(), L = H.live; if (!hist.length) return;
  H.replaying = true; $('hclr').disabled = true; $('breplay').disabled = true;
  const prev = H.last.prev, target = H.last.target || (prev && prev.id);
  H.grid = new Array(64).fill(0); updateGrid(); updateKI();
  const dt = Math.max(70, Math.min(260, 4500/hist.length)); let k = 0;
  const step = () => {
    if (k >= hist.length) {
      H.replaying = false; $('hclr').disabled = false; updateButtons();
      const l = ENG.guess(H.grid); const id = (prev && prev.id) || target; const g = id && l.find(x => x.id === id);
      if (g && prev) setHostMsg(`Vorher: ${lab(id)} ${prev.p} %  →  Jetzt: ${lab(id)} ${Math.round(g.p*100)} %` + (l[0].id === id ? ' ✔ erkannt!' : ''));
      return;
    }
    const h = hist[k++]; H.grid[h.i] = h.v; updateGrid(); updateKI(); setTimeout(step, dt);
  };
  setTimeout(step, 400);
}

/* ---- Klasse ---- */
async function classTab(){
  $('pane').innerHTML = `<div class="tmeta" id="tm">lädt …</div><div id="tb"></div><div id="ts" class="tmeta"></div>
    <div class="row"><button class="btn alt" id="exj">Daten speichern (JSON)</button><button class="btn alt" id="exc">Tabelle speichern (CSV)</button><button class="btn alt" id="rst">Spiel zurücksetzen</button><button class="btn alt" id="dal">Alle Kinder löschen</button></div><div class="msg" id="cm"></div>`;
  const draw = async () => {
    await loadUsers(); const keys = Object.keys(H.users).sort((a, b) => (H.users[a].name || a).localeCompare(H.users[b].name || b, 'de'));
    let ok = 0, all = 0;
    $('tb').innerHTML = `<table class="tbl"><thead><tr><th>Kind</th><th>Punkte</th><th>Maschine erkennt Bild 1 · 2 · 3</th><th>zuletzt</th><th></th></tr></thead><tbody>${keys.map(k => { const u = H.users[k], d = u.d || {}, e = u.e || {}; const n = Object.keys(d).length;
      ['e1','e2','e3'].forEach(i => { if (e[i]) { all++; if (e[i].ok) ok++; } });
      return `<tr class="${n >= TOTAL_IDS ? 'fin' : ''}"><td class="nmc">${esc(u.name || k)}</td><td><b>${n}</b>/${TOTAL_IDS}</td><td class="sy">${['e1','e2','e3'].map(i => e[i] ? (e[i].ok ? '✔' : '✘') : '○').join(' ')}</td><td>${ago(u.seen)}</td><td><a href="#" data-del="${esc(k)}" class="lnk">✕</a></td></tr>`; }).join('')}</tbody></table>`;
    $('tm').textContent = `${keys.length} Kinder · ✔ Maschine hat das Bild erkannt, ✘ nicht, ○ noch offen · aktualisiert ${new Date().toLocaleTimeString('de-DE')}`;
    $('ts').innerHTML = all ? `<b>Maschine erkennt Bilder der Kinder:</b> ${ok} von ${all} (${Math.round(ok/all*100)} %)` : '';
    document.querySelectorAll('[data-del]').forEach(a => a.onclick = async ev => { ev.preventDefault(); const k = a.dataset.del; if (confirm('„' + ((H.users[k]||{}).name || k) + '“ wirklich löschen?')) { await DB.set('users/' + k, null); draw(); } });
  };
  await draw(); H.timer = setInterval(() => { if (H.tab === 'class') draw(); }, 5000);
  const dl = (name, text, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type})); a.download = name; document.body.appendChild(a); a.click(); a.remove(); };
  $('exj').onclick = async () => { const data = {format:'mensch-maschine', saved:new Date().toISOString(), users:(await DB.get('users')) || {}, shared:(await DB.get('shared')) || {}}; dl('mensch-maschine-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(data, null, 1), 'application/json'); };
  $('exc').onclick = async () => { await loadUsers(); const rows = [['Name','Punkte','Bild1','Bild2','Bild3']]; Object.keys(H.users).forEach(k => { const u = H.users[k], e = u.e || {}; rows.push([u.name || k, Object.keys(u.d || {}).length + '/' + TOTAL_IDS].concat(['e1','e2','e3'].map(i => e[i] ? (e[i].ok ? 'erkannt' : 'nicht erkannt') : '-'))); }); dl('mensch-maschine.csv', '﻿' + rows.map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(';')).join('\r\n'), 'text/csv'); };
  $('rst').onclick = async () => { if (!confirm('Punktestand, Duelle und laufende Runde zurücksetzen? (Kinder und Datensatz bleiben)')) return; H.live = {rnd: 0, phase: 'idle', ds: H.live.ds, opts: H.live.opts, score: {hum:0, ki:0}, used: [], shn: H.live.shn}; await saveLive(); renderScore(); $('cm').textContent = 'Zurückgesetzt.'; };
  $('dal').onclick = () => { const w = prompt('Alle Kinder löschen? Zur Bestätigung LÖSCHEN tippen:'); if (w && w.trim().toUpperCase() === 'LÖSCHEN') { DB.set('users', null).then(() => { draw(); $('cm').textContent = 'Alle Kinder gelöscht.'; }); } };
}
/* ---- Datensatz ---- */
async function setTab(){
  $('pane').innerHTML = `<div class="tmeta" id="sm0">lädt …</div><div id="sg"></div><div class="row"><button class="btn alt" id="sall">Alle Bilder von heute löschen</button></div><div class="msg" id="sm1"></div>`;
  let s = {}; try { s = (await DB.get('shared')) || {}; } catch(e){}
  const ids = Object.keys(s).sort((a, b) => (s[a].t||0) - (s[b].t||0));
  const c = ENG.count();
  $('sm0').textContent = `Bilder von heute: ${ids.length} · Bilder der letzten Stunde: ${c.data}. Tippe auf ein Bild, um es zu löschen.`;
  $('sg').innerHTML = CLASSES.map(k => { const mine = ids.filter(i => s[i].c === k.id); return `<div class="gal"><b>${lab(k.id)}</b><div class="th">${mine.map(i => `<button data-i="${i}" title="löschen">${bitsSvg(s[i].b, 44)}</button>`).join('') || '<span class="small">–</span>'}</div></div>`; }).join('');
  $('sg').querySelectorAll('button').forEach(b => b.onclick = async () => { await DB.set('shared/' + b.dataset.i, null); await loadShared(); H.live.shn = SHN; applyLive(H.live); saveLive(); setTab(); });
  $('sall').onclick = async () => { if (!confirm('Alle Bilder von heute löschen?')) return; await DB.set('shared', null); await loadShared(); H.live.shn = 0; H.live.ds = 'dumb'; applyLive(H.live); saveLive(); setTab(); };
}

/* ===== Start ===== */
(function start(){
  if (Q.has('lehrer')) { renderTeacherGate(); return; }
  const me = localStorage.getItem(SK+'me');
  if (me) { DB.get('users/'+me).then(u => { if (u) { $('app') && login(u.name || me, true); } else renderLogin(); }).catch(() => renderLogin()); }
  else renderLogin();
})();
