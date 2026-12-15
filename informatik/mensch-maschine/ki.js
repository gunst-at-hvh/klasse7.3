'use strict';
/* KI-Kern: vergleicht ein 8x8-Bild mit gespeicherten Beispielen (nächster Nachbar). Keine Server, nur Rechnen. */
window.KI = (function(){
  const TAU = 2.5, W = [1,2,1,2,4,2,1,2,1];
  const SHIFT = 2, SHIFT_PEN = 0.3, SCALES = [0.5,0.625,0.75,0.875,1], SCALE_PEN = 1.0;
  const toArr = b => { const a = []; for (let i = 0; i < 64; i++) a.push(b.charAt(i) === '1' ? 1 : 0); return a; };
  const toBits = a => a.join('');
  const ones = a => { let n = 0; for (let i = 0; i < 64; i++) n += a[i]; return n; };
  function blur(a){
    const o = new Array(64);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      let s = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y+dy, xx = x+dx; if (yy < 0 || yy > 7 || xx < 0 || xx > 7) continue; s += a[yy*8+xx] * W[(dy+1)*3+dx+1]; }
      o[y*8+x] = s / 16;
    }
    return o;
  }
  function shiftArr(a, dx, dy){ const o = new Array(64).fill(0); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const yy = y+dy, xx = x+dx; if (yy >= 0 && yy < 8 && xx >= 0 && xx < 8) o[yy*8+xx] = a[y*8+x]; } return o; }
  function scaleArr(a, f){
    if (f === 1) return a.slice();
    let minx = 8, maxx = -1, miny = 8, maxy = -1;
    for (let i = 0; i < 64; i++) if (a[i]) { const x = i%8, y = (i/8)|0; if (x<minx) minx=x; if (x>maxx) maxx=x; if (y<miny) miny=y; if (y>maxy) maxy=y; }
    if (maxx < 0) return a.slice();
    const cx = (minx+maxx+1)/2*8, cy = (miny+maxy+1)/2*8, o = new Array(64).fill(0);
    for (let Y = 0; Y < 64; Y++) for (let X = 0; X < 64; X++) { const sy = Math.round((Y-cy)/f+cy), sx = Math.round((X-cx)/f+cx); if (sy >= 0 && sy < 64 && sx >= 0 && sx < 64 && a[((sy>>3)*8)+(sx>>3)]) o[(Y>>3)*8+(X>>3)] += 1/64; }
    return o;
  }
  function makeVariants(a){
    const v = [];
    [0,1].forEach(m => {
      let src = a; if (m) { src = new Array(64); for (let i = 0; i < 64; i++) src[i] = a[((i/8)|0)*8 + 7 - (i%8)]; }
      SCALES.forEach(f => { const b = scaleArr(src, f);
        for (let dx = -SHIFT; dx <= SHIFT; dx++) for (let dy = -SHIFT; dy <= SHIFT; dy++) { const s = shiftArr(b, dx, dy);
          v.push({a: s.map(t => t >= .5 ? 1 : 0), bl: blur(s), f, m, moved: (dx||dy) ? 1 : 0, pen: SHIFT_PEN*(Math.abs(dx)+Math.abs(dy)) + SCALE_PEN*Math.abs(Math.log(f))}); }
      });
    });
    return v;
  }
  const dist = (p, q) => { let s = 0; for (let i = 0; i < 64; i++) s += Math.abs(p[i]-q[i]); return s; };

  /* classes: [{id,name}] ; Beispiele: src 'data' (Bilder der letzten Stunde) oder 'shared' (von heute) */
  function make(classes){
    const EX = [];
    const api = {classes, EX, opts: {shift:false, scale:false, mirror:false, shared:false}};
    api.add = function(cls, bitsOrArr, src){
      const a = typeof bitsOrArr === 'string' ? toArr(bitsOrArr) : bitsOrArr.slice();
      const e = {cls, a, bl: blur(a), v: null, src: src || 'data', n: ones(a)};
      EX.push(e); return e;
    };
    api.clearSrc = src => { for (let i = EX.length-1; i >= 0; i--) if (EX[i].src === src) EX.splice(i, 1); };
    api.count = () => { let d = 0, s = 0; EX.forEach(e => { if (api.isOn(e)) { if (e.src === 'data') d++; else s++; } }); return {data:d, shared:s}; };
    api.isOn = e => !(e.src === 'data' && e.n < 8) && !(e.src === 'shared' && !api.opts.shared);
    api.guess = function(a, excludeBits){
      const o = api.opts, bl = blur(a), best = {}, all = {}, any = o.shift || o.scale || o.mirror;
      EX.forEach(e => {
        if (!api.isOn(e)) return;
        if (excludeBits && toBits(e.a) === excludeBits) return;
        let d = dist(bl, e.bl), shown = e.a;
        if (any) {
          if (!e.v) e.v = makeVariants(e.a);
          e.v.forEach(w => { if (w.moved && !o.shift) return; if (w.f !== 1 && !o.scale) return; if (w.m && !o.mirror) return; const dd = dist(bl, w.bl) + w.pen; if (dd < d) { d = dd; shown = w.a; } });
        }
        (all[e.cls] = all[e.cls] || []).push({d, shown});
        if (!best[e.cls] || d < best[e.cls].d) best[e.cls] = {d, shown};
      });
      const list = classes.map(c => { const b = best[c.id]; return {id:c.id, name:c.name, d: b ? b.d : Infinity, shown: b ? b.shown : null, top: (all[c.id] || []).slice().sort((x, y) => x.d - y.d).slice(0, 3)}; });
      let dmin = Infinity; list.forEach(g => { if (g.d < dmin) dmin = g.d; });
      let sum = 0; list.forEach(g => { g.w = isFinite(g.d) ? Math.exp(-(g.d - dmin)/TAU) : 0; sum += g.w; });
      list.forEach(g => { g.p = sum ? g.w/sum : 0; });
      list.sort((x, y) => y.p - x.p || x.d - y.d);
      return list;
    };
    return api;
  }
  return {make, toArr, toBits, ones, blur, dist};
})();
