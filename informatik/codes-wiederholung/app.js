'use strict';
/* Codes – kurz wiederholt: ein Comic-Streifen, linear, mit Punkten pro Aufgabe */
const CFG = window.BC_CONFIG || {};
const Q = new URLSearchParams(location.search);
const TEST = Q.has('test');
const ROOT = TEST ? 'bc/cwtest3' : 'bc/cw3';
const SK = TEST ? 'cwt3_' : 'cw3_';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const normName = n => String(n).trim().replace(/\s+/g, ' ');
const keyOf = n => normName(n).toLowerCase().replace(/[.$#\[\]\/]/g, '_');
const okBits = b => typeof b === 'string' && /^[01]{64}$/.test(b);
const bin = (n, len) => n.toString(2).padStart(len, '0');
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const HERZ = '0110011011111111111111111111111101111110001111000001100000000000';
function ago(t){ if(!t) return '–'; const s = Math.max(0,(Date.now()-t)/1000|0); if(s<60) return 'vor '+s+' s'; if(s<3600) return 'vor '+(s/60|0)+' min'; if(s<86400) return 'vor '+(s/3600|0)+' h'; return 'vor '+(s/86400|0)+' d'; }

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
    async get(p){ const v = walk(rd(), p); return v === undefined ? null : v; },
    async set(p, v){ const r = rd(); const [par, k] = parent(r, p); if (v == null) delete par[k]; else par[k] = v; wr(r); },
    async patch(p, v){ const r = rd(); const [par, k] = parent(r, p); par[k] = Object.assign(par[k] || {}, v); wr(r); }};
})();

/* ===== Bilder (Leonardo) ===== */
const GB = 'https://cdn.leonardo.ai/users/c4180d27-76e5-4ce1-9b88-6ad4fd160890/generations/';
const OA = 'openai/gpt-image-2.5-sunburst_', LU = 'lucid-origin_';
const TL = 'Comic_panel_flat_cartoon_illustration_thick_black_outlines_bright_friendly_color-0.jpg';
const IMG = {
  p1: 'img/p1.jpg',
  p2: GB+'1f1f8b9d-2ecf-69a0-8ee7-b6e4cd1ff6a2/'+OA+TL,
  p3: GB+'1f1f8b9d-4048-6420-a0f6-fb846625c04b/'+LU+TL,
  p4: GB+'1f1f8b9d-579e-6610-a098-c30fa09fc435/'+LU+TL,
  p6: GB+'1f1f8bc4-da95-6880-9520-5ea89e9db478/'+OA+TL,
  p7: GB+'1f1f8bb7-1e32-6380-8f23-93a8d06200ee/'+LU+TL,
  e1: GB+'1f1f8bd7-0f52-6f20-82fa-4eef063d832c/'+OA+TL,
  e2: GB+'1f1f8bd7-24a1-60c0-b0c2-493192aefb4e/'+OA+TL,
  k1: GB+'1f1f8bd7-36ff-6320-9a14-a9b052858b15/'+OA+TL,
  h1: GB+'1f1f8bd7-5747-65b0-80e2-72cac080ccde/'+LU+TL,
  lv: GB+'1f1f8c43-ae43-69b0-8c54-c535887d981b/'+LU+TL
};
const DICE = '<svg class="dice" viewBox="0 0 100 100"><rect x="4" y="4" width="92" height="92" rx="16" fill="#fff" stroke="#1a1a1a" stroke-width="6"/><g fill="#1a1a1a"><circle cx="30" cy="28" r="8"/><circle cx="70" cy="28" r="8"/><circle cx="30" cy="50" r="8"/><circle cx="70" cy="50" r="8"/><circle cx="30" cy="72" r="8"/><circle cx="70" cy="72" r="8"/></g></svg>';
const W4 = [8,4,2,1], W5 = [16,8,4,2,1], W8 = [128,64,32,16,8,4,2,1];
let LETTER = 'M';
const CH = {0:'Los geht\'s', 1:'1 · Zahl', 2:'2 · Buchstabe', 3:'3 · ASCII', 4:'4 · Modell', 5:'5 · Bild'};

/* ===== Inhalt: ein Streifen ===== */
function panels(){ return [
 {t:'portrait', ch:0, id:'ich'},
 {ch:1, img:'p1', id:'z1', cap:'Ein Computer hat nur Schalter. [[AN]] oder [[AUS]].', sub:'Wie speichert er dann unsere Daten?'},
 {ch:1, img:'p2', id:'z2', cap:'Du denkst an eine 6.', sub:'Das ist die [[Information]]: die Idee in deinem Kopf.'},
 {ch:1, img:'p3', id:'z3', cap:'Du tippst die 6 ein.', sub:'Der Computer muss sie in AN und AUS umbauen: [[codieren]].'},
 {ch:1, img:'p6', cap:'Im Computer sind nur Schalter.', sub:'Die 6 muss aus AN und AUS gebaut werden.'},
 {t:'enc', ch:1, id:'z4', W:W4, target:6, title:'Baue die 6.', tag:'codieren'},
 {t:'enc', ch:1, id:'z5', W:W4, target:11, title:'Baue die 11.', tag:'codieren'},
 {t:'zoom', ch:1, id:'z6', cap:'Die [[Nachricht]] 0110 geht durch den [[Kanal]].', sub:'Der Code heißt [[Binärcode]]: nur 0 und 1.'},
 {t:'dec', ch:1, id:'z7', W:W4, bits:'0110', guided:true, title:'Du bist der Empfänger.', sub:'Welche Zahl steckt in den Schaltern?', tag:'decodieren'},
 {t:'dec', ch:1, id:'z8', W:W4, bits:'1001', guided:false, title:'Noch eine Nachricht.', sub:'Welche Zahl ist das?', tag:'decodieren'},
 {ch:1, img:'p7', dice:true, id:'z9', cap:'Angekommen: eine 6!', sub:'Der Empfänger hat die Nachricht [[decodiert]].', extra:'chain'},
 {ch:2, img:'e1', id:'b1', cap:'Jetzt ein Buchstabe: das E.', sub:'Dafür braucht man einen gemeinsamen [[Code]]: eine Tabelle.', extra:'az'},
 {ch:2, img:'e2', cap:'E ist die 5.', sub:'5 Schalter reichen für A bis Z.'},
 {t:'enc', ch:2, id:'b2', W:W5, target:5, title:'Baue das E.', sub:'E ist die Nummer 5.', tag:'codieren', extra:'az'},
 {t:'enc', ch:2, id:'b3', W:W5, target:'L', title:'Baue deinen Buchstaben: {L}', sub:'Tipp: Schau in der Tabelle nach.', tag:'codieren', extra:'az'},
 {t:'dec', ch:2, id:'b4', W:W5, bits:'01001', guided:true, letter:true, title:'Welcher Buchstabe?', sub:'Zahl ausrechnen, dann in der Tabelle nachschauen.', tag:'decodieren', extra:'az'},
 {t:'dec', ch:2, id:'b5', W:W5, bits:'10100', guided:false, letter:true, title:'Noch ein Buchstabe.', sub:'Zahl, dann Buchstabe.', tag:'decodieren', extra:'az'},
 {ch:3, img:'k1', id:'c1', cap:'Der echte Computer nutzt [[ASCII]].', sub:'1 Zeichen = 8 [[Bit]].'},
 {t:'enc', ch:3, id:'c2', W:W8, target:75, title:'Baue das K.', sub:'K hat in ASCII die Nummer 75. Schau in der Tabelle.', tag:'codieren', extra:'ascii'},
 {t:'dec', ch:3, id:'c3', W:W8, bits:'01010011', guided:false, letter:'ascii', title:'Welches Zeichen?', sub:'Nummer ausrechnen, dann in der Tabelle nachschauen.', tag:'decodieren', extra:'ascii'},
 {ch:4, img:'p4', id:'m1', cap:'Der [[Sender]] schickt die [[Nachricht]] durch den [[Kanal]] zum [[Empfänger]].'},
 {ch:4, id:'m2', cap:'[[Information]] → [[codieren]] → Nachricht → Kanal → [[decodieren]] → Information', sub:'Beide nutzen denselben [[Code]]: [[Binärcode]].'},
 {t:'enc', ch:4, id:'m3', W:W4, target:9, title:'Noch einmal: Baue die 9.', tag:'codieren'},
 {ch:5, img:'h1', id:'i1', cap:'Auch ein Bild kann man verschicken.', sub:'Es besteht aus [[Pixel]]. 1 = schwarz, 0 = weiß.'},
 {t:'heart', ch:5, ids:['i2','i3','i4','i5','i6','i7','i8','i9'], title:'Baue das ganze Herz.', sub:'Jede Zeile sind 8 Bit. Schwarz = 1, weiß = 0.'},
 {t:'anim', ch:5, id:'ia'},
 {ch:5, img:'lv', cap:'Beim Empfänger: Der Junge sieht das Herz.', sub:'Aus 64 Bit ist wieder ein Bild geworden.'},
 {t:'fan', ch:5, id:'i10'},
 {t:'final', ch:5}
];}
const CHAPS = [{ch:0,name:'Bild'},{ch:1,name:'1 Zahl'},{ch:2,name:'2 Buchstabe'},{ch:3,name:'3 ASCII'},{ch:4,name:'4 Modell'},{ch:5,name:'5 Bild'}];
const pids = p => p.ids || (p.id ? [p.id] : []);
const POINTS = panels().flatMap(p => pids(p).map(id => ({id, ch:p.ch})));

/* ===== Zustand ===== */
let ME = null, D = {}, ANS = {}, ICH = '', dirty = new Set(), flushing = false, ALL = [], CUR = 0, BOOK = false;
let N = 0, track, bk, fw, dotsEl;
function setSync(s){ const e = $('sync'); if (e) e.textContent = s==='ok' ? (DB.mode==='cloud' ? '☁ gespeichert' : '💾 lokal') : s==='busy' ? '⏳ …' : '⚠ offline – wird nachgeholt'; }
function saveLocal(){ try { localStorage.setItem(SK+'st_'+ME.key, JSON.stringify({D, ICH, ANS})); } catch(e){} }
async function flush(){
  if (flushing || !ME) return; flushing = true;
  while (dirty.size) {
    setSync('busy'); const id = [...dirty][0];
    try {
      if (id === 'ich') await DB.set(`users/${ME.key}/ich`, ICH); else if (id === 'ans') await DB.set(`users/${ME.key}/ans`, ANS); else await DB.set(`users/${ME.key}/d/${id}`, D[id]);
      dirty.delete(id); await DB.patch('users/'+ME.key, {seen: Date.now(), name: ME.name});
    } catch(e){ setSync('off'); flushing = false; setTimeout(flush, 5000); return; }
  }
  setSync('ok'); flushing = false;
}
function mark(id){
  if (BOOK || D[id]) return;
  D[id] = Date.now(); saveLocal(); dirty.add(id); flush(); refresh();
}

/* ===== Aufbau ===== */
function shell(html, cls){
  document.body.className = cls || '';
  $('app').innerHTML = (TEST ? '<div class="testbar">🧪 Testversion – eigene Daten, getrennt von der Klasse</div>' : '') + html;
}
function renderLogin(msg){
  ME = null;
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
  name = normName(name); const key = keyOf(name); const m = $('lmsg');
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
  if (localStorage.getItem(SK+'me') !== key) { FREE = false; try { localStorage.removeItem(SK+'free'); } catch(e){} }
  localStorage.setItem(SK+'me', key);
  D = (u && u.d) || {}; ICH = (u && u.ich) || ''; ANS = (u && u.ans) || {};
  try {
    const loc = JSON.parse(localStorage.getItem(SK+'st_'+key) || '{}');
    for (const id in (loc.D||{})) if (!D[id]) { D[id] = loc.D[id]; dirty.add(id); }
    if (!ICH && okBits(loc.ICH)) { ICH = loc.ICH; dirty.add('ich'); }
    if (!(ANS.h || ANS.m) && loc.ANS && (loc.ANS.h || loc.ANS.m)) { ANS = loc.ANS; dirty.add('ans'); }
  } catch(e){}
  if (okBits(ICH)) D.ich = D.ich || 1;
  const t = ME.name.normalize('NFD').replace(/[^A-Za-z]/g,''); LETTER = (t[0] || 'M').toUpperCase();
  try { await DB.patch('users/'+key, u ? {seen:Date.now(), name:ME.name} : {name:ME.name, seen:Date.now(), created:Date.now()}); } catch(e){ setSync('off'); }
  flush(); renderApp();
}
function reach(){ if (FREE) return ALL.length - 1; for (let i = 0; i < ALL.length; i++) { if (pids(ALL[i].p).some(id => !D[id])) return i; } return ALL.length - 1; }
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
  shell(`<div class="top"><span class="sp"></span><span id="sync" class="sync"></span><span>${esc(ME.name)}</span><button class="lnk" id="fr" title="Freischalten">${FREE ? '🔓' : '🔒'}</button><button class="lnk" id="mn">⋯</button></div>
    <div id="vp"><div id="track"></div></div><div id="nav"><button class="arr" id="bk">◀</button><div id="dots"></div><button class="arr" id="fw">▶</button></div>`, 'fixed');
  track = $('track'); const vp = $('vp'); const lock = () => { vp.scrollLeft = 0; vp.scrollTop = 0; window.scrollTo(0, 0); }; vp.addEventListener('scroll', lock); window.addEventListener('scroll', lock); document.addEventListener('focusin', () => { lock(); setTimeout(lock, 50); setTimeout(lock, 300); }); bk = $('bk'); fw = $('fw'); dotsEl = $('dots');
  ALL = panels().map((p, i) => { const r = buildPanel(p, i, false); return {p, el: r.el, on: r.on}; });
  N = ALL.length;
  ALL.forEach(a => track.appendChild(a.el));
  dotsEl.innerHTML = ALL.map(a => `<div class="dot${pids(a.p).length?' g':''}"></div>`).join('');
  bk.onclick = () => goto(CUR-1); fw.onclick = () => goto(CUR+1);
  let x0 = null;
  track.addEventListener('touchstart', e => { x0 = (e.target.closest && e.target.closest('.hgrid,.prev')) ? null : e.touches[0].clientX; }, {passive:true});
  track.addEventListener('touchend', e => { if (x0===null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 70) goto(CUR + (dx<0?1:-1)); });
  $('fr').onclick = freeDialog; $('mn').onclick = menu;
  setSync('ok');
  goto(reach(), true);
}
function goto(i, first){
  if (i < 0 || i >= N) return;
  if (i > reach()) return;
  CUR = i; { const v = $('vp'); if (v) { v.scrollLeft = 0; v.scrollTop = 0; } } track.style.transform = `translateX(${6.5 - 87*CUR}%)`;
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
  if (BOOK) return;
  const r = reach();
  [].forEach.call(dotsEl.children, (d, k) => { const p = ALL[k].p; d.classList.toggle('dn', !!(pids(p).length && pids(p).every(id => D[id]))); d.classList.toggle('on', k===CUR); });
  bk.disabled = CUR === 0; fw.disabled = CUR >= r || CUR === N-1;
}
function menu(){
  const o = document.createElement('div'); o.className='overlay';
  o.innerHTML = `<div class="card">${esc(ME.name)}<div class="row"><button class="btn alt" id="m1">Anderer Name</button><button class="btn alt" id="m2">Alles neu beginnen</button><button class="btn" id="m3">Zurück</button></div><div id="mm"></div></div>`;
  document.body.appendChild(o);
  o.querySelector('#m3').onclick = () => o.remove();
  o.querySelector('#m1').onclick = () => { o.remove(); localStorage.removeItem(SK+'me'); renderLogin(); };
  o.querySelector('#m2').onclick = () => { o.querySelector('#mm').innerHTML = '<p>Wirklich alles löschen?</p><div class="row"><button class="btn" id="y">Ja</button><button class="btn alt" id="n">Nein</button></div>';
    o.querySelector('#n').onclick = () => { o.querySelector('#mm').innerHTML=''; };
    o.querySelector('#y').onclick = async () => { D = {}; ICH = ''; ANS = {}; dirty.clear(); try { localStorage.removeItem(SK+'st_'+ME.key); await DB.set(`users/${ME.key}/d`, null); await DB.set(`users/${ME.key}/ich`, null); await DB.set(`users/${ME.key}/ans`, null); } catch(e){} o.remove(); renderApp(); }; };
}

/* ===== Bausteine ===== */
function cell(cls, html){ const d = document.createElement('div'); if (cls) d.className = cls; if (html !== undefined) d.innerHTML = html; return d; }
function ghostify(html){ return html.replace(/\[\[([^\]]+)\]\]/g, (m, w) => `<span class="gw" data-w="${esc(w)}"><span class="g">${esc(w)}</span><input autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Wort abtippen"></span>`); }
function wireWords(root, solved, onAll){
  const gws = [...root.querySelectorAll('.gw')]; if (!gws.length) return;
  const check = () => { if (gws.every(g => g.classList.contains('ok'))) onAll(); };
  gws.forEach(g => {
    const inp = g.querySelector('input'), w = g.dataset.w;
    const setOk = () => { inp.value = w; inp.disabled = true; g.classList.add('ok'); g.classList.remove('bad'); };
    if (solved) { setOk(); return; }
    inp.addEventListener('input', () => {
      const v = inp.value.trim().toLowerCase();
      if (v === w.toLowerCase()) { setOk(); check(); }
      else g.classList.toggle('bad', v.length >= w.length);
    });
  });
  if (solved) onAll();
}
function azTable(off){ off = off || 1; return '<div class="az">' + [...ABC].map((c, i) => `<div><b>${c}</b>${i+off}</div>`).join('') + '</div>'; }
function extraHtml(p){ return p.extra==='az' ? azTable() : p.extra==='ascii' ? azTable(65) : p.extra==='chain' ? chainHtml() : ''; }
function chainHtml(){ return '<div class="chain"><span>Information</span><i>▶</i><span>codieren</span><i>▶</i><span>Nachricht</span><i>▶</i><span>Kanal</span><i>▶</i><span>decodieren</span><i>▶</i><span>Information</span></div>'; }
function heartSvg(row, size){
  let r = '';
  for (let i = 0; i < 64; i++) if (HERZ[i]==='1') r += `<rect x="${i%8}" y="${(i/8)|0}" width="1" height="1" fill="#161a20"/>`;
  const hl = row == null ? '' : `<rect x="0.06" y="${row+0.06}" width="7.88" height="0.88" fill="none" stroke="#e63946" stroke-width="0.14"/>`;
  return `<svg class="heart" width="${size}" height="${size}" viewBox="0 0 8 8" shape-rendering="crispEdges"><rect width="8" height="8" fill="#fff"/>${r}${hl}</svg>`;
}
function pixSvg(b, size){ let r=''; if (okBits(b)) for (let i=0;i<64;i++) if (b[i]==='1') r += `<rect x="${i%8}" y="${(i/8)|0}" width="1" height="1" fill="#161a20"/>`; return `<svg class="heart" width="${size}" height="${size}" viewBox="0 0 8 8" shape-rendering="crispEdges"><rect width="8" height="8" fill="#fff"/>${r}</svg>`; }
function pixEditor(host, bits, cs, onChange){
  const b = bits.split('');
  host.className = 'prev'; host.style.setProperty('--cs', cs+'px'); host.innerHTML = '<div class="cell"></div>'.repeat(64);
  const cells = host.children;
  const paint = () => { for (let i = 0; i < 64; i++) cells[i].className = 'cell' + (b[i]==='1' ? ' b' : ''); };
  const at = ev => { const r = host.getBoundingClientRect(); const x = Math.floor((ev.clientX-r.left)/r.width*8), y = Math.floor((ev.clientY-r.top)/r.height*8); return (x<0||x>7||y<0||y>7) ? -1 : y*8+x; };
  let val = null;
  host.addEventListener('pointerdown', ev => { const c = at(ev); if (c<0) return; ev.preventDefault(); val = b[c]==='1' ? '0' : '1'; b[c] = val; try { host.setPointerCapture(ev.pointerId); } catch(e){} paint(); onChange(b.join('')); });
  host.addEventListener('pointermove', ev => { if (val===null) return; const c = at(ev); if (c<0 || b[c]===val) return; b[c] = val; paint(); onChange(b.join('')); });
  const end = () => { val = null; }; host.addEventListener('pointerup', end); host.addEventListener('pointercancel', end);
  paint();
  return {get: () => b.join(''), clear: () => { b.fill('0'); paint(); onChange(b.join('')); }};
}

/* Rechnung in Spalten: Schalter, darunter die Zahlen mit Plus, am Ende das Ergebnis */
function calc(host, o){
  const W = o.W, n = W.length, c8 = n > 5, enc = o.mode === 'enc';
  const bits = (enc ? (o.solved ? bin(o.target, n) : '0'.repeat(n)) : o.bits).split('').map(Number);
  host.innerHTML = '';
  const wrap = cell('box'); host.appendChild(wrap);
  const g = cell('calc' + (c8 ? ' c8' : '')); wrap.appendChild(g);
  g.style.gridTemplateColumns = c8 ? `repeat(${n}, minmax(0,1fr))` : `repeat(${n}, minmax(0,1fr) 16px) minmax(0,1.1fr)`;
  const row = (fn, op, last, eq) => { for (let i = 0; i < n; i++) { fn(i); if (!c8) g.appendChild(cell('op', i < n-1 ? (op||'') : (eq||''))); } if (!c8) g.appendChild(last || cell()); };
  row(i => g.appendChild(cell('w', W[i])), '', cell('w', 'Summe'));
  const sw = [];
  row(i => { const b = document.createElement('button'); b.type='button'; b.className='sw'+(enc?'':' fix'); sw.push(b); g.appendChild(b);
    if (enc) b.onclick = () => { bits[i] = bits[i] ? 0 : 1; upd(); }; });
  const val = () => bits.reduce((a, b, k) => a + (b ? W[k] : 0), 0);
  const msg = cell('msg'); host.appendChild(msg);
  let nums = [], res = null, ins = [], sumIn = null, letIn = null;
  const sumRow = c8 ? cell('resrow') : null;
  if (enc) {
    row(i => { const d = cell('num','0'); nums.push(d); g.appendChild(d); }, '+', (res = cell('num res','0')), '=');
    if (c8) { sumRow.innerHTML = 'Summe = <b id="s8">0</b>'; wrap.appendChild(sumRow); }
  } else {
    if (o.guided) row(i => { const inp = document.createElement('input'); inp.inputMode='numeric'; inp.maxLength=3; inp.placeholder='?'; ins.push(inp); g.appendChild(inp); inp.oninput = chk; }, '+', (sumIn = document.createElement('input')), '=');
    else { row(i => g.appendChild(cell()), '', (sumIn = document.createElement('input'))); }
    if (!c8 || true) {}
    if (c8) { sumRow.innerHTML = 'Summe = '; sumRow.appendChild(sumIn); wrap.appendChild(sumRow); }
    sumIn.inputMode='numeric'; sumIn.maxLength=3; sumIn.placeholder='?'; sumIn.oninput = chk;
    if (o.letter) { const lab = document.createElement('div'); lab.className='resrow'; lab.innerHTML = 'Zeichen: '; letIn = document.createElement('input'); letIn.maxLength=1; letIn.placeholder='?'; letIn.oninput = chk; lab.appendChild(letIn); wrap.appendChild(lab); }
  }
  function paint(){ sw.forEach((b, i) => { b.textContent = bits[i]; b.classList.toggle('on', !!bits[i]); }); }
  function upd(){
    paint(); const s = val();
    nums.forEach((d, i) => d.textContent = bits[i] ? W[i] : 0);
    if (res) res.textContent = s; const s8 = host.querySelector('#s8'); if (s8) s8.textContent = s;
    if (s === o.target) { msg.className='msg ok'; msg.textContent = 'Geschafft! Die Nachricht ist ' + bits.join('') + '.'; o.done(); }
    else { msg.className='msg'; msg.textContent = s > o.target ? 'Zu viel. Schalte etwas AUS.' : 'Noch zu wenig.'; }
  }
  function expLetter(s){ return o.letter === 'ascii' ? String.fromCharCode(s) : ABC[s-1]; }
  function chk(){
    const s = val(); let ok = true;
    ins.forEach((inp, i) => { const v = inp.value.trim(), want = String(bits[i] ? W[i] : 0); if (v==='') { inp.className=''; ok=false; } else if (v===want) inp.className='ok'; else { inp.className='bad'; ok=false; } });
    const v = sumIn.value.trim(); if (v==='') { sumIn.className = c8 ? '' : 'res'; ok=false; } else if (v===String(s)) sumIn.className='ok res'; else { sumIn.className='bad res'; ok=false; }
    if (letIn) { const l = letIn.value.trim(); if (l==='') { letIn.className=''; ok=false; } else if (l.toUpperCase()===expLetter(s)) letIn.className='ok'; else { letIn.className='bad'; ok=false; } }
    if (ok) { msg.className='msg ok'; msg.textContent = 'Richtig! ' + s + (letIn ? ' = ' + expLetter(s) : '') + '.'; o.done(); } else { msg.className='msg'; msg.textContent=''; }
  }
  if (enc) { upd(); if (!o.solved) { msg.textContent=''; } }
  else {
    paint();
    if (o.solved) { const s = val(); ins.forEach((inp, i) => { inp.value = bits[i] ? W[i] : 0; }); sumIn.value = s; if (letIn) letIn.value = expLetter(s); chk(); [...ins, sumIn, letIn].forEach(x => x && (x.disabled = true)); }
  }
  if (enc && o.solved) sw.forEach(b => b.disabled = true);
}
function rowTask(host, o){
  const target = HERZ.substr(o.row*8, 8), bits = o.solved ? target.split('') : '00000000'.split('');
  host.innerHTML = heartSvg(o.row, 140);
  const wrap = cell('box'); host.appendChild(wrap);
  const g = cell('calc c8'); g.style.gridTemplateColumns = 'repeat(8,minmax(0,1fr))'; wrap.appendChild(g);
  const sw = []; for (let i = 0; i < 8; i++) { const b = document.createElement('button'); b.type='button'; b.className='sw'; sw.push(b); g.appendChild(b); b.onclick = () => { bits[i] = bits[i]==='1' ? '0' : '1'; upd(); }; }
  const msg = cell('msg'); host.appendChild(msg);
  function upd(){ sw.forEach((b, i) => { b.textContent = bits[i]; b.classList.toggle('on', bits[i]==='1'); }); if (bits.join('') === target) { msg.className='msg ok'; msg.textContent = 'Richtig! Die Zeile ist ' + target + '.'; o.done(); } else { msg.className='msg'; msg.textContent=''; } }
  upd(); if (o.solved) sw.forEach(b => b.disabled = true);
}
function badBitsOf(){ return ''; }

/* ===== Panels bauen ===== */
function buildPanel(p, i, solved){
  const el = document.createElement('section'); el.className = 'slide' + (solved ? ' act' : '');
  const done = solved || !!(p.id && D[p.id]);
  const chip = `<div class="chap">${CH[p.ch]}</div>`;
  const pic = p.img ? `<div class="picw"><img class="pic${(p.img === 'lv' || p.img === 'h1') ? ' flip' : ''}" src="${IMG[p.img]}" alt="">${p.dice ? DICE : ''}</div>` : '';
  const finish = p.id ? (() => mark(p.id)) : (() => {});
  const result = {el, p};
  if (p.t === 'portrait') {
    el.innerHTML = `${chip}<div class="cap">Dein Bild</div><div class="sub">Male ein kleines Bild. Das bist du in der Tabelle.</div><div id="pe-${i}"></div><div class="row"><button class="btn alt" id="pc-${i}">Löschen</button><button class="btn" id="pd-${i}">Fertig</button></div><div class="msg" id="pm-${i}"></div>`;
    if (!solved) {
      const ed = pixEditor(el.querySelector('#pe-'+i), okBits(ICH) ? ICH : '0'.repeat(64), 30, b => { el.querySelector('#pm-'+i).textContent = ''; });
      el.querySelector('#pc-'+i).onclick = () => ed.clear();
      el.querySelector('#pd-'+i).onclick = () => { const b = ed.get(); if ((b.match(/1/g)||[]).length < 6) { el.querySelector('#pm-'+i).textContent = 'Male ein bisschen mehr.'; return; } ICH = b; dirty.add('ich'); mark('ich'); flush(); saveLocal(); goto(CUR+1); };
    } else el.querySelector('#pe-'+i).innerHTML = '';
    return result;
  }
  if (p.t === 'enc' || p.t === 'dec') {
    let target = p.target; let title = p.title || '';
    if (target === 'L') { target = ABC.indexOf(LETTER) + 1; title = title.replace('{L}', LETTER); }
    el.innerHTML = `${chip}<div class="cap">${p.tag ? `<span class="tag">${p.tag}</span> ` : ''}${title}</div>${p.sub ? `<div class="sub">${p.sub}</div>` : ''}<div class="host"></div>${extraHtml(p)}`;
    calc(el.querySelector('.host'), {W:p.W, mode:p.t, target, bits:p.bits, guided:p.guided, letter:p.letter, solved:done, done:finish});
    return result;
  }
  if (p.t === 'row') {
    el.innerHTML = `${chip}<div class="cap"><span class="tag">codieren</span> ${p.title}</div><div class="sub">${p.sub}</div><div class="host"></div>`;
    rowTask(el.querySelector('.host'), {row:p.row, solved:done, done:finish});
    return result;
  }
  if (p.t === 'heart') { heartPanel(el, p, chip, solved); return result; }
  if (p.t === 'anim') { animPanel(el, p, chip, solved, result); return result; }
  if (p.t === 'fan') { fanPanel(el, p, chip, solved); return result; }
  if (p.t === 'final') {
    el.innerHTML = `${chip}<div class="cap">Geschafft! 🎉</div>${chainHtml()}<div class="sub">Dein Nachschlagewerk ist fertig.</div><div id="fn-${i}"></div>`;
    result.on = () => { const st = okBits(ICH) ? `<div class="sub">Dein Bild besteht aus 64 Bit.</div>${pixSvg(ICH, 110)}` : ''; el.querySelector('.cap').insertAdjacentHTML('afterend', el.querySelector('.fin-pic') ? '' : `<div class="fin-pic">${st}</div>`); finalBox(el.querySelector('#fn-'+i)); };
    return result;
  }
  /* Story / Zoom */
  let body = '';
  if (p.t === 'zoom') body = `<div class="zoomwrap"><img src="${IMG.p4}" alt=""><svg viewBox="0 0 600 450" preserveAspectRatio="xMidYMid slice"><rect width="600" height="450" fill="#fff7e6"/><rect x="0" y="150" width="600" height="150" fill="#9aa5b1" stroke="#1a1a1a" stroke-width="6"/><rect x="0" y="162" width="600" height="126" fill="#dfe7ee"/><text x="10" y="120" font-size="30" font-weight="800" fill="#1a1a1a">Sender</text><text x="590" y="120" font-size="30" font-weight="800" fill="#1a1a1a" text-anchor="end">Empfänger</text><text x="300" y="350" font-size="30" font-weight="800" fill="#1a1a1a" text-anchor="middle">Kanal</text><g class="bit" style="animation-delay:-${5-1.5*1.25}s;transform-box:fill-box"><text x="-32" y="176" font-size="13" font-weight="700" text-anchor="middle" fill="#555" opacity=".8">Nachricht</text></g><g>${[0,1,2,3].map(k => { const bb = '0110'[k]; return `<g class="bit" style="animation-delay:-${5-k*1.25}s;transform-box:fill-box"><g transform="translate(-60,186)"><rect width="56" height="78" rx="10" fill="${bb==='1'?'#e63946':'#fff'}" stroke="#1a1a1a" stroke-width="5"/><text x="28" y="56" font-size="46" font-weight="900" text-anchor="middle" fill="${bb==='1'?'#fff':'#1a1a1a'}">${bb}</text></g></g>`; }).join('')}</g></svg></div>`;
  else body = pic;
  el.innerHTML = `${chip}${body}${p.cap ? `<div class="cap">${ghostify(esc(p.cap).replace(/\[\[/g,'[[').replace(/\]\]/g,']]'))}</div>` : ''}${p.sub ? `<div class="sub">${ghostify(esc(p.sub))}</div>` : ''}${extraHtml(p)}`;
  if (p.id) wireWords(el, done, finish);
  if (p.t === 'zoom') { const zw = el.querySelector('.zoomwrap'); if (solved) zw.classList.add('go'); result.on = () => { zw.classList.remove('go'); void zw.offsetWidth; setTimeout(() => { if (solved || ALL[CUR] && ALL[CUR].el === el) zw.classList.add('go'); }, 300); }; }
  return result;
}
/* ===== Kapitel 5: Herz ===== */
function heartPanel(el, p, chip, solved){
  el.innerHTML = `${chip}<div class="cap"><span class="tag">codieren</span> ${p.title}</div><div class="sub">${p.sub}</div>${heartSvg(null, 120)}<div class="hgrid"></div><div class="msg"></div>`;
  const grid = el.querySelector('.hgrid'), msg = el.querySelector('.msg');
  const rows = [];
  for (let r = 0; r < 8; r++) {
    const target = HERZ.substr(r*8, 8), rowEl = document.createElement('div'); rowEl.className = 'hrow';
    const bits = (solved || D[p.ids[r]] ? target : '00000000').split(''), btns = [];
    const paint = () => btns.forEach((b, i) => { b.textContent = bits[i]; b.classList.toggle('on', bits[i]==='1'); });
    const lock = () => { rowEl.classList.add('ok'); btns.forEach(b => b.disabled = true); };
    for (let c = 0; c < 8; c++) { const b = document.createElement('button'); b.type='button'; b.className='hb'; b.dataset.r = r; b.dataset.c = c; btns.push(b); rowEl.appendChild(b); }
    const setBit = (c, v) => { if (rowEl.classList.contains('ok') || bits[c] === v) return; bits[c] = v; paint(); if (bits.join('') === target) { lock(); mark(p.ids[r]); count(); } };
    rowEl._set = setBit; rowEl._bits = bits;
    paint(); if (solved || D[p.ids[r]]) lock();
    grid.appendChild(rowEl); rows.push(rowEl);
  }
  /* Malen: gedrückt halten und ziehen */
  let val = null;
  const hit = ev => { const e = document.elementFromPoint(ev.clientX, ev.clientY); return e && e.classList && e.classList.contains('hb') && grid.contains(e) ? e : null; };
  grid.addEventListener('pointerdown', ev => { const e = hit(ev); if (!e) return; const r = +e.dataset.r, c = +e.dataset.c; if (rows[r].classList.contains('ok')) return; ev.preventDefault(); val = rows[r]._bits[c] === '1' ? '0' : '1'; try { grid.setPointerCapture(ev.pointerId); } catch(x){} rows[r]._set(c, val); });
  grid.addEventListener('pointermove', ev => { if (val === null) return; const e = hit(ev); if (e) rows[+e.dataset.r]._set(+e.dataset.c, val); });
  const endp = () => { val = null; }; grid.addEventListener('pointerup', endp); grid.addEventListener('pointercancel', endp);
  grid.addEventListener('click', ev => { if (ev.detail !== 0) return; const e = ev.target; if (e.classList && e.classList.contains('hb')) { const r = +e.dataset.r, c = +e.dataset.c; rows[r]._set(c, rows[r]._bits[c] === '1' ? '0' : '1'); } });
  function count(){
    rows.forEach((re, r) => { if (HERZ.substr(r*8, 8) === '00000000' && !D[p.ids[r]] && p.ids.every((id, k) => k === r || D[id] || HERZ.substr(k*8, 8) === '00000000')) { re.classList.add('ok'); re.querySelectorAll('.hb').forEach(b => b.disabled = true); mark(p.ids[r]); } });
    const n = p.ids.filter(id => D[id]).length; msg.className = 'msg' + (n===8 ? ' ok' : ''); msg.textContent = n===8 ? 'Geschafft! Das ganze Herz: 64 Bit.' : n + ' von 8 Zeilen'; }
  count();
}
function animPanel(el, p, chip, solved, result){
  const rows = []; for (let r = 0; r < 8; r++) rows.push(HERZ.substr(r*8, 8));
  const XL = 10, XR = 440, Y = r => 14 + 30*r;
  let g = '';
  for (let r = 0; r < 8; r++) g += `<rect x="${XL}" y="${Y(r)}" width="150" height="26" rx="6" fill="none" stroke="#bbb" stroke-dasharray="4 4"/><rect x="${XR}" y="${Y(r)}" width="150" height="26" rx="6" fill="none" stroke="#bbb" stroke-dasharray="4 4"/>`;
  let blocks = '';
  for (let r = 0; r < 8; r++) blocks += `<g class="rw" data-r="${r}" transform="translate(${XL},${Y(r)})"><rect width="150" height="26" rx="6" fill="#fff" stroke="#1a1a1a" stroke-width="2.5"/><text x="75" y="19" text-anchor="middle" font-family="monospace" font-weight="800" font-size="18" letter-spacing="3">${rows[r]}</text></g>`;
  el.innerHTML = `${chip}<div class="cap">Das Herz wird verschickt.</div><div class="zoomwrap" style="max-height:none;aspect-ratio:600/330"><svg viewBox="0 0 600 330" style="opacity:1;transition:none"><rect x="205" y="0" width="190" height="330" fill="#dfe7ee" stroke="#9aa5b1" stroke-width="4"/>${g}<text x="85" y="300" font-size="20" font-weight="800" text-anchor="middle">Sender</text><text x="300" y="300" font-size="20" font-weight="800" text-anchor="middle">Kanal</text><text x="515" y="300" font-size="20" font-weight="800" text-anchor="middle">Empfänger</text>${blocks}</svg></div><div class="sub" id="as">&nbsp;</div><div class="row"><button class="btn alt" id="ar">Nochmal ansehen</button></div>`;
  if (!solved && !D['ia']) { const d = el.querySelector('#as'); d.textContent = 'Schau zu …'; }
  const svg = el.querySelector('svg'), cap = el.querySelector('#as');
  const grp = [...svg.querySelectorAll('.rw')];
  let raf = 0;
  const setX = (r, x) => grp[r].setAttribute('transform', `translate(${x},${Y(r)})`);
  const pixel = () => grp.forEach((gg, r) => { gg.querySelector('text').setAttribute('opacity', '0'); if (gg.querySelector('.px')) return; for (let c = 0; c < 8; c++) { const e = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); e.setAttribute('class','px'); e.setAttribute('x', c*18.75); e.setAttribute('y', 0); e.setAttribute('width', 18.75); e.setAttribute('height', 26); e.setAttribute('fill', rows[r][c]==='1' ? '#161a20' : '#fff'); gg.appendChild(e); } });
  const reset = () => { grp.forEach((gg, r) => { setX(r, XL); gg.querySelector('text').setAttribute('opacity', '1'); gg.querySelectorAll('.px').forEach(x => x.remove()); }); };
  const finalState = () => { grp.forEach((gg, r) => setX(r, XR)); pixel(); cap.textContent = 'Angekommen: Das Herz ist wieder da.'; };
  const ease = t => t < .5 ? 2*t*t : 1 - Math.pow(-2*t + 2, 2) / 2;
  function play(){
    cancelAnimationFrame(raf); reset(); const t0 = performance.now(); cap.textContent = 'Zeile für Zeile durch den Kanal …';
    const step = now => {
      const t = (now - t0) / 1000; let done = true;
      grp.forEach((gg, r) => { const k = Math.min(1, Math.max(0, (t - r*0.9) / 2.6)); if (k < 1) done = false; setX(r, XL + (XR - XL) * ease(k)); });
      if (done) { pixel(); cap.textContent = 'Angekommen: Das Herz setzt sich wieder zusammen.'; mark('ia'); return; }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  el.querySelector('#ar').onclick = play;
  if (solved || D['ia']) finalState(); result.on = () => { if (!D['ia']) play(); };
}
const FAN = [
  {k:'wort', lab:'Wort', h:'<b style="font-size:30px">Herz</b>'},
  {k:'sym', lab:'Symbol', h:'<span style="font-size:44px">❤️</span>'},
  {k:'pix', lab:'Pixel', h:heartSvg(null, 72)},
  {k:'bits', lab:'Nullen und Einsen', h:`<span class="bitsx">${HERZ}</span>`},
  {k:'ar', lab:'Arabisch', h:'<span dir="rtl" style="font-size:36px;font-weight:700">قلب</span>'},
  {k:'ko', lab:'Koreanisch', h:'<span style="font-size:32px;font-weight:700">하트</span>'}
];
function fanPanel(el, p, chip, solved){
  const q = (key, txt) => `<div class="cap" style="font-size:19px;margin:12px 0 4px">${txt}</div><div class="opts" data-q="${key}">${FAN.map(f => `<button type="button" class="opt" data-k="${f.k}">${f.lab}</button>`).join('')}</div>`;
  el.innerHTML = `${chip}<div class="cap">Die Information <span class="tag">Herz</span></div><div class="sub">Alles bedeutet dasselbe. Nur anders dargestellt.</div><div class="fan">${FAN.map(f => `<div class="fc">${f.h}<small>${f.lab}</small></div>`).join('')}</div>${BOOK ? '' : q('h', 'Welche erkennst du am schnellsten?') + q('m', 'Welche erkennt die <u>Maschine</u> am schnellsten?')}<div class="msg"></div>`;
  if (BOOK) return;
  const paint = () => el.querySelectorAll('.opts').forEach(o => o.querySelectorAll('.opt').forEach(b => b.classList.toggle('on', ANS[o.dataset.q] === b.dataset.k)));
  paint();
  el.querySelectorAll('.opt').forEach(b => b.onclick = () => {
    ANS[b.parentElement.dataset.q] = b.dataset.k; paint(); saveLocal(); dirty.add('ans'); flush();
    if (ANS.h && ANS.m) { el.querySelector('.msg').className = 'msg ok'; el.querySelector('.msg').textContent = 'Danke!'; mark(p.id); }
  });
}

/* Fertig: Nachschlagewerk-Link (anonym) */
function finalBox(host){
  if (BOOK || !host) return;
  host.innerHTML = '<button class="btn" id="mk">Link für mein Nachschlagewerk</button><div class="small">Ohne Namen. Du kannst den Link in den Chat posten.</div><div id="lk"></div>';
  const show = tok => {
    const url = location.origin + location.pathname + '?buch=' + tok + (TEST ? '&test' : '') + (Q.get('db') ? '&db=' + encodeURIComponent(Q.get('db')) : '');
    host.querySelector('#lk').innerHTML = `<input class="linkbox" readonly value="${esc(url)}"><div class="row"><button class="btn" id="cp">Kopieren</button><a class="btn alt" href="${esc(url)}" target="_blank" style="text-decoration:none;color:#1a1a1a">Ansehen</a></div><div class="msg" id="cm"></div>`;
    host.querySelector('#cp').onclick = async () => { const inp = host.querySelector('.linkbox'); try { await navigator.clipboard.writeText(url); } catch(e){ inp.select(); try { document.execCommand('copy'); } catch(e2){} } host.querySelector('#cm').textContent = 'Kopiert ✓'; };
  };
  host.querySelector('#mk').onclick = async () => {
    let tok = localStorage.getItem(SK+'share_'+ME.key);
    if (!tok) { const a = new Uint8Array(9); crypto.getRandomValues(a); tok = [...a].map(x => x.toString(36).padStart(2,'0')).join('').slice(0, 12); try { await DB.set('shares/'+tok, Date.now()); await DB.patch('users/'+ME.key, {share: tok}); } catch(e){ host.querySelector('#lk').innerHTML = '<div class="msg err">Keine Verbindung. Bitte noch einmal.</div>'; return; } localStorage.setItem(SK+'share_'+ME.key, tok); }
    host.querySelector('#mk').style.display='none'; show(tok);
  };
}

/* ===== Nachschlagewerk (anonym, nur ansehen) ===== */
async function renderBook(tok){
  document.body.className = 'book';
  let ok = false; try { ok = !!(await DB.get('shares/' + tok)); } catch(e){}
  if (!ok) { shell('<div class="page"><h1>Nachschlagewerk</h1><p class="err">Diesen Link gibt es nicht (mehr).</p></div>'); return; }
  BOOK = true; LETTER = 'M'; D = {}; ICH = '';
  POINTS.forEach(p => D[p.id] = 1);
  shell('<div class="page"><h1>📖 Codes – Nachschlagewerk</h1><p class="small noprint">So sieht das fertige Heft aus. Scrolle durch den Comic. Beim Drucken bekommt jedes Kapitel einen Streifen.</p></div><div id="bk" style="padding:0 10px 40px"></div>', 'book');
  const host = $('bk'); let last = -1, strip;
  panels().forEach((p, i) => {
    if (p.t === 'portrait' || p.t === 'final') return;
    if (p.ch !== last) { last = p.ch; const h = document.createElement('h2'); h.style.cssText='text-align:center;margin:24px 0 0'; h.textContent = CH[p.ch]; host.appendChild(h); strip = document.createElement('div'); strip.className = 'strip'; host.appendChild(strip); }
    const box = document.createElement('div'); box.className = 'bp'; const a = buildPanel(p, i, true); box.appendChild(a.el); strip.appendChild(box); if (a.on) a.on();
  });
  const pr = document.createElement('div'); pr.className='page noprint'; pr.innerHTML = '<button class="btn" onclick="window.print()">Drucken</button>'; host.appendChild(pr);
}

/* ===== Lehrkraft / Beamer ===== */
function renderTeacherGate(){
  shell(`<div class="page"><h1>Lehrkraft</h1><input id="pw" class="nm" type="password" placeholder="Passwort"><button class="btn" id="ok">Weiter</button><div id="m" class="err"></div></div>`);
  const run = () => { if ($('pw').value === (TEST ? (CFG.teacherPwTest || 'test') : (CFG.teacherPw || 'hvh73'))) renderTeacher(); else $('m').textContent = 'Falsch.'; };
  $('ok').onclick = run; $('pw').addEventListener('keydown', e => { if (e.key==='Enter') run(); });
}
let tTimer = null;
const ANSLAB = Object.fromEntries(FAN.map(f => [f.k, f.lab]));
let USERS = {};
function download(name, text, type){ const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type})); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
const stamp = () => new Date().toISOString().slice(0, 10);
function rowsOf(us){
  return Object.keys(us).map(k => { const u = us[k] || {}; const d = u.d || {}; const n = POINTS.filter(p => p.id === 'ich' ? okBits(u.ich) : d[p.id]).length;
    return {k, u, d, n, last: Math.max(u.seen||0, ...Object.values(d).filter(x => typeof x==='number'))}; })
    .sort((a, b) => b.n - a.n || (b.last||0) - (a.last||0) || String(a.u.name).localeCompare(String(b.u.name)));
}
function askConfirm(html, needWord, onYes){
  const o = document.createElement('div'); o.className = 'overlay';
  o.innerHTML = `<div class="card">${html}${needWord ? `<p class="small">Zur Sicherheit tippe: <b>${needWord}</b></p><input class="nm" id="cw" autocomplete="off">` : ''}<div class="row"><button class="btn" id="cy">Ja, löschen</button><button class="btn alt" id="cn">Abbrechen</button></div></div>`;
  document.body.appendChild(o);
  o.querySelector('#cn').onclick = () => o.remove();
  o.querySelector('#cy').onclick = async () => { if (needWord && o.querySelector('#cw').value.trim() !== needWord) { o.querySelector('#cw').style.borderColor = '#e63946'; return; } o.remove(); await onYes(); };
}
async function delUser(key){ const u = USERS[key] || {}; try { await DB.set('users/' + key, null); if (u.share) await DB.set('shares/' + u.share, null); } catch(e){ alert('Löschen hat nicht geklappt (keine Verbindung).'); } }
function renderTeacher(){
  shell(`<div style="padding:10px 14px"><div class="tmeta" id="tm">lädt …</div><div id="tb"></div><div id="ts" class="tmeta"></div>
    <div class="noprint row" style="justify-content:flex-start;margin-top:14px"><button class="btn alt" id="ej">Daten speichern (JSON)</button><button class="btn alt" id="ec">Tabelle speichern (CSV)</button><button class="btn alt" id="ed">Alle Kinder löschen</button></div>
    <p class="noprint small"><a href="#" id="bk2">← zurück</a></p></div>`, 'teach');
  $('app').style.maxWidth = 'none';
  $('bk2').onclick = e => { e.preventDefault(); clearInterval(tTimer); $('app').style.maxWidth=''; renderLogin(); };
  $('ej').onclick = () => download(`codes-daten-${stamp()}.json`, JSON.stringify({exportiert: new Date().toISOString(), seite: ROOT, kinder: USERS}, null, 1), 'application/json');
  $('ec').onclick = () => {
    const rows = rowsOf(USERS), total = POINTS.length, q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    const head = ['Name', 'Punkte', 'von', ...CHAPS.slice(1).map(g => g.name), 'Mensch erkennt schnellsten', 'Maschine erkennt schnellsten', 'zuletzt aktiv'];
    const lines = [head.map(q).join(';')].concat(rows.map(r => [r.u.name || r.k, r.n, total, ...CHAPS.slice(1).map(g => POINTS.filter(p => p.ch === g.ch && r.d[p.id]).length + '/' + POINTS.filter(p => p.ch === g.ch).length), ANSLAB[(r.u.ans||{}).h] || '', ANSLAB[(r.u.ans||{}).m] || '', r.last ? new Date(r.last).toLocaleString('de-DE') : ''].map(q).join(';')));
    download(`codes-tabelle-${stamp()}.csv`, '﻿' + lines.join('\r\n'), 'text/csv;charset=utf-8');
  };
  $('ed').onclick = () => askConfirm('<b>Alle Kinder löschen?</b><br>Alle Fortschritte, Antworten und Nachschlagewerk-Links sind dann weg.', 'LÖSCHEN', async () => { for (const k of Object.keys(USERS)) await delUser(k); load(); });
  $('tb').onclick = e => { const b = e.target.closest('[data-del]'); if (!b) return; const k = b.dataset.del, nm = (USERS[k] || {}).name || k; askConfirm(`<b>${esc(nm)}</b> löschen?<br>Fortschritt, Antworten und Link sind dann weg.`, null, async () => { await delUser(k); load(); }); };
  const load = async () => {
    let us = null; try { us = await DB.get('users'); } catch(e){ $('tm').textContent = '⚠ keine Verbindung'; return; }
    USERS = us || {};
    const rows = rowsOf(USERS), total = POINTS.length, cols = CHAPS.filter(g => g.ch !== 0);
    const dots = (u, ch) => POINTS.filter(p => p.ch === ch).map(p => `<span class="td${(u.d||{})[p.id] ? ' dn' : ''}"></span>`).join('');
    $('tb').innerHTML = `<table class="tbl"><thead><tr><th>Kind</th><th>Punkte</th>${cols.map(g => `<th class="chg">${g.name}</th>`).join('')}<th class="chg">Mensch</th><th class="chg">Maschine</th><th class="chg">zuletzt</th><th class="noprint"></th></tr></thead><tbody>` +
      rows.map(r => `<tr class="${r.n===total?'fin':''}"><td><span class="nmc">${okBits(r.u.ich) ? pixSvg(r.u.ich, 36).replace('class="heart"','class="pc"') : ''}${esc(r.u.name||r.k)}</span></td><td><b>${r.n}</b>/${total}</td>${cols.map(g => `<td class="chg">${dots(r.u, g.ch)}</td>`).join('')}<td class="chg">${esc(ANSLAB[(r.u.ans||{}).h] || '–')}</td><td class="chg">${esc(ANSLAB[(r.u.ans||{}).m] || '–')}</td><td class="chg">${ago(r.last)}</td><td class="noprint"><button class="lnk" data-del="${esc(r.k)}" title="Kind löschen">✕</button></td></tr>`).join('') + '</tbody></table>';
    const cnt = key => { const c = {}; rows.forEach(r => { const a = (r.u.ans || {})[key]; if (a) c[a] = (c[a]||0) + 1; }); return Object.keys(c).length ? FAN.filter(f => c[f.k]).map(f => `${f.lab}: ${c[f.k]}`).join(' · ') : 'noch keine Antworten'; };
    $('ts').innerHTML = `<b>Mensch erkennt am schnellsten:</b> ${esc(cnt('h'))}<br><b>Maschine erkennt am schnellsten:</b> ${esc(cnt('m'))}`;
    $('tm').textContent = rows.length + ' Kinder · ● geschafft ○ offen · aktualisiert ' + new Date().toLocaleTimeString('de-DE', {hour:'2-digit', minute:'2-digit', second:'2-digit'});
  };
  load(); clearInterval(tTimer); tTimer = setInterval(load, 5000);
}

/* ===== Start ===== */
if (Q.get('buch')) renderBook(Q.get('buch'));
else if (Q.has('lehrer')) renderTeacherGate();
else renderLogin();
