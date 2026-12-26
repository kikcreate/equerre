// Outils communs, dessin technique (Dwg) et formats d'export : SVG, PDF, DXF, ZIP, CSV
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const r1 = v => Math.round(v * 10) / 10;
const fr = (v, d = 0) => Number(v).toLocaleString('fr-FR', { maximumFractionDigits: d, minimumFractionDigits: 0 }).replace(/[\u202f\u00a0]/g, ' ');
const clone = o => JSON.parse(JSON.stringify(o));
const num = (v, d) => {                                                          // « 1200 », « 1,2 m », « 120 cm » ou « 600+19 »
  const s = String(v).replace(/,/g, '.').replace(/\s/g, '').toLowerCase(), u = s.match(/^(-?[\d.]+)(mm|cm|m)$/), c = /^[\d.]+([-+*/][\d.]+)+$/.test(s) && s.match(/^[\d.]+|[-+*/][\d.]+/g); let n = u ? parseFloat(u[1]) * { mm: 1, cm: 10, m: 1000 }[u[2]] : parseFloat(s);
  if (c) for (const t of c.slice(1)) { const k = parseFloat(t.slice(1)); n = t[0] === '+' ? n + k : t[0] === '-' ? n - k : t[0] === '*' ? n * k : n / k } return Number.isFinite(n) ? n : d;
};
const dims3 = v => { const L = String(v).toLowerCase().split(/[x×]|\bpar\b/).map(s => s.trim()).filter(Boolean), u = L.at(-1)?.match(/(mm|cm|m)$/)?.[1] || ''; return L.map(s => num(/m$/.test(s) ? s : s + u, NaN)) };      // « 180 × 220 × 40 cm »
const slug = s => (s || 'projet').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'projet';

// ---------- icônes (traits, 24×24) ----------
const IC = {
  soleil: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
  cherche: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16 16l5 5', etirer: 'M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4',
  crayon: 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4', stylo: 'M4 20c4-1 5-3 5-3L20 6l-2-2L7 15s-2 1-3 5z', pinceau: 'M20 4L10 13M10 13c-3 0-4 2-4 4s-2 3-3 3c6 1 10-1 10-4 0-2-1-3-3-3z',
  feutre: 'M7 14L15 4l5 4-8 10H8zM7 14l-3 6h5M8 18l-1-4', plume: 'M5 19L19 5M12 12c0-5 3-8 7-7 1 4-2 7-7 7zM5 19l2-6 5-1-1 5z', fusain: 'M5 17L15 5l4 3L9 20zM5 17l4 3', aero: 'M8 9h7v11H8zM10 9V5h3v4M17 5h.1M19 3h.1M19 7h.1M21 5h.1', aquarelle: 'M12 3c4 5 6 8 6 11a6 6 0 01-12 0c0-3 2-6 6-11zM9 14a3 3 0 003 3',
  aplat: 'M4 14c0-6 5-10 10-9s7 6 5 10-8 5-11 4-4-2-4-5zM8 15l8-7M9 18l9-8', gomme: 'M8 19l-4-4L14 5l6 6-8 8zM9 10l6 6M12 19h8', gommeT: 'M8 19l-4-4L14 5l6 6-8 8zM16 17l4 4M20 17l-4 4',
  ligne: 'M5 19L19 5M4 20h.1M20 4h.1', rect: 'M4 6h16v12H4z', ell: 'M12 5c5 0 8 3 8 7s-3 7-8 7-8-3-8-7 3-7 8-7z', fleche: 'M5 19L19 5M10 5h9v9', cote: 'M4 7v10M20 7v10M4 12h16M7 9l-3 3 3 3M17 9l3 3-3 3', texte: 'M5 6h14M12 6v13M9 19h6', lasso: 'M12 5c5 0 8 2 8 5s-3 5-8 5-8-2-8-5 3-5 8-5zM8 15c-2 1-2 4 1 5', pipette: 'M4 20l1-4 8-8 3 3-8 8zM12 6l6 6M15 7l3-3 2 2-3 3', main: 'M7 12V6.5a1.5 1.5 0 013 0V11V5a1.5 1.5 0 013 0v6V6a1.5 1.5 0 013 0v6V9a1.5 1.5 0 013 0v5c0 4-3 7-6 7-4 0-5-2-9-8 1-2 2-2 3-1z',
  undo: 'M9 7L4 12l5 5M4 12h10a5 5 0 015 5v1', redo: 'M15 7l5 5-5 5M20 12H10a5 5 0 00-5 5v1', calques: 'M12 4l9 5-9 5-9-5zM3 14l9 5 9-5', regle: 'M3 15L15 3l6 6L9 21zM8 10l2 2M11 7l3 3M5 13l3 3', plus: 'M12 5v14M5 12h14', moins: 'M5 12h14', oeil: 'M3 12s3-6 9-6 9 6 9 6-3 6-9 6-9-6-9-6zM12 9.500a2.500 2.500 0 100 5 2.500 2.500 0 000-5z', oeil0: 'M4 4l16 16M3 12s3-6 9-6c2 0 4 1 5 2M21 12s-3 6-9 6c-2 0-4-1-5-2',
  suppr: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', copie: 'M8 8h12v12H8zM4 16V4h12', haut: 'M6 15l6-6 6 6', bas: 'M6 9l6 6 6-6', verrou: 'M6 11h12v9H6zM8 11V8a4 4 0 018 0v3', cadre: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.1', menu: 'M4 7h16M4 12h16M4 17h16', x: 'M6 6l12 12M18 6L6 18', partage: 'M12 15V4M8 8l4-4 4 4M5 13v7h14v-7', aide: 'M9 9a3 3 0 116 0c0 2-3 2-3 5M12 18h.1', rot: 'M19 12a7 7 0 11-2-5M19 4v4h-4', cube: 'M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9', plan: 'M4 4h16v16H4zM4 12h7M14 12h6M11 4v5', meuble: 'M4 4h16v15H4zM12 4v15M4 11h8M9.500 7v1.500M15 11v2M6 19v2M18 19v2', dossier: 'M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7', sym: 'M12 3v18M9 7L4 17h5zM15 7l5 10h-5z', ok: 'M5 12l5 5L20 7', dl: 'M12 4v11M8 11l4 4 4-4M5 20h14', reglages: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 5h4v4h-4zM6 15h4v4H6z'
};
const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n] || ''}"/></svg>`;

// ---------- messages et dialogues ----------
let toastT;
function toast(m, ms = 3200, act) { const t = $('#toast'); t.textContent = m; if (act) { const b = document.createElement('button'); b.textContent = act[0]; b.onclick = () => { t.classList.remove('on'); act[1]() }; t.append(b) } t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms) }
function dialog(title, html, onOpen) {
  const old = $('#dlg'), d = old.cloneNode(false); if (old.open) old.close(); d.removeAttribute('open'); d.className = ''; old.replaceWith(d);  // élément neuf : aucun écouteur d'un dialogue précédent
  d.innerHTML = `<header><h2>${esc(title)}</h2><button class="ib" data-close aria-label="Fermer">${ic('x')}</button></header><div class="dc">${html}</div>`;
  d.onclick = e => { if (e.target === d || e.target.closest('[data-close]')) d.close() };
  d.showModal(); onOpen && onOpen(d); return d;
}
function ask(title, label, val, cb, type = 'text') {
  dialog(title, `<form><label class="f">${esc(label)}<input id="askv" ${type === 'num' ? 'inputmode="decimal"' : ''} value="${esc(val)}" autocomplete="off"></label><footer><button class="b pri">Valider</button></footer></form>`, d => {
    const i = $('#askv', d); i.focus(); i.select();
    $('form', d).onsubmit = e => { e.preventDefault(); d.close(); cb(i.value) };
  });
}
function confirmBox(title, text, yes, cb) {
  dialog(title, `<p>${esc(text)}</p><footer><button class="b" data-close>Annuler</button><button class="b pri" id="cy">${esc(yes)}</button></footer>`, d => $('#cy', d).onclick = () => { d.close(); cb() });
}

// « clé:reste », coupé au premier deux-points
const cut2 = s => { const i = s.indexOf(':'); return [s.slice(0, i), s.slice(i + 1)] };

// ---------- mesure de texte ----------
const mctx = document.createElement('canvas').getContext('2d');
const textW = (s, size, bold) => { mctx.font = `${bold ? 'bold ' : ''}100px Helvetica, Arial, sans-serif`; return mctx.measureText(s).width * size / 100 };

// ---------- dessin technique : primitives en mm, y vers le bas ----------
class Dwg {
  constructor(S = 10) { this.S = S; this.o = [] }                    // S = dénominateur d'échelle, fixe la taille des textes
  line(x1, y1, x2, y2, w = .25, o = {}) { this.o.push({ k: 'l', x1, y1, x2, y2, w, c: '#111', L: 'TRAITS', ...o }); return this }
  poly(p, o = {}) { this.o.push({ k: 'p', p, w: .3, c: '#111', L: 'TRAITS', ...o }); return this }
  rect(x, y, w, h, o) { return this.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], o) }
  text(x, y, s, size = 2.6, o = {}) { this.o.push({ k: 't', x, y, s: String(s), z: size * this.S, a: 'm', r: 0, c: '#111', L: 'TEXTES', ...o }); return this }
  circ(x, y, r, o = {}) { this.o.push({ k: 'c', x, y, r, w: .3, c: '#111', L: 'TRAITS', ...o }); return this }
  img(x, y, w, h, jpg) { this.o.push({ k: 'i', x, y, w, h, jpg }); return this }
  // cote : off = décalage (mm papier) perpendiculaire au segment, signe = côté
  dim(x1, y1, x2, y2, off, txt, ed, kk) {
    const S = this.S, l = Math.hypot(x2 - x1, y2 - y1); if (l < .5) return this; let ck = '';
    if (this.cv && ed) { const C = this.cv; ck = kk ?? Cb.key(ed); if (ck) { ck = C.v + '/' + ck; const n = C.n[ck] = (C.n[ck] || 0) + 1; if (n > 1) ck += '#' + n; if (C.h?.[ck]) return this; if (C.m?.[ck] !== undefined) off = C.m[ck] / S } }   // cote masquée ou déplacée (cotes-outils.js)
    const ux = (x2 - x1) / l, uy = (y2 - y1) / l, nx = -uy * off * S, ny = ux * off * S, sg = Math.sign(off) || 1, C = { c: '#c4301c', L: 'COTES' };
    const a = [x1 + nx, y1 + ny], b = [x2 + nx, y2 + ny], e = 1.2 * S;
    const ex = -uy * sg, ey = ux * sg;
    if (Math.abs(off) > .1) for (const [p, q] of [[[x1, y1], a], [[x2, y2], b]]) this.line(p[0] + ex * e, p[1] + ey * e, q[0] + ex * e, q[1] + ey * e, .13, C);
    this.line(a[0], a[1], b[0], b[1], .18, C);
    for (const p of [a, b]) this.line(p[0] - (ux - uy) * e * .7, p[1] - (uy + ux) * e * .7, p[0] + (ux - uy) * e * .7, p[1] + (uy + ux) * e * .7, .35, C);
    let r = Math.atan2(uy, ux) * 180 / Math.PI; if (r > 90.01) r -= 180; if (r <= -89.99) r += 180;
    const rr = r * Math.PI / 180, t = txt ?? fr(l), z = 2.5 * S;
    let mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    this.text(mx + Math.sin(rr) * z * .4, my - Math.cos(rr) * z * .4, t, 2.5, { r, c: '#c4301c', L: 'COTES', ed, ...(ck ? { ck, seg: [x1, y1, x2, y2] } : {}) });
    return this;
  }
  add(d, dx = 0, dy = 0) {
    for (const e of d.o) {
      const c = { ...e };
      if (e.k === 'l') { c.x1 += dx; c.x2 += dx; c.y1 += dy; c.y2 += dy } else if (e.k === 'p') { c.p = e.p.map(q => [q[0] + dx, q[1] + dy]); if (e.h) c.h = e.h.map(l => l.map(q => [q[0] + dx, q[1] + dy])) } else { c.x += dx; c.y += dy }
      this.o.push(c);
    } return this;
  }
  box() {
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9; const g = (x, y) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y) };
    for (const e of this.o) {
      if (e.k === 'l') { g(e.x1, e.y1); g(e.x2, e.y2) } else if (e.k === 'p') e.p.forEach(q => g(q[0], q[1])); else if (e.k === 'c') { g(e.x - e.r, e.y - e.r); g(e.x + e.r, e.y + e.r) } else if (e.k === 'i') { g(e.x, e.y); g(e.x + e.w, e.y + e.h) }
      else { const w = textW(e.s, e.z), v = Math.abs(e.r) > 45; const x0 = e.a === 'm' ? w / 2 : e.a === 'e' ? w : 0; v ? (g(e.x - e.z, e.y - w / 2), g(e.x, e.y + w / 2)) : (g(e.x - x0, e.y - e.z), g(e.x - x0 + w, e.y)) }
    }
    return this.o.length ? { x: a, y: b, w: c - a, h: d - b } : { x: 0, y: 0, w: 1, h: 1 };
  }
  svgInner() {
    const S = this.S, n = v => +v.toFixed(2);
    return this.o.map(e => { if (e.c || e.f) e = { ...e, c: esc(e.c), f: e.f && esc(e.f) };
      if (e.k === 'l') return `<path d="M${n(e.x1)} ${n(e.y1)}L${n(e.x2)} ${n(e.y2)}" stroke="${e.c}" stroke-width="${n(e.w * S)}"${e.dash ? ` stroke-dasharray="${e.dash.map(v => v * S).join(' ')}"` : ''} fill="none"/>`;
      if (e.k === 'p' && !e.p.length) return ''; if (e.k === 'p') return `<path d="M${e.p.map(q => n(q[0]) + ' ' + n(q[1])).join('L')}${e.open ? '' : 'Z'}${(e.h || []).map(l => `M${l.map(q => n(q[0]) + ' ' + n(q[1])).join('L')}Z`).join('')}"${e.h ? ' fill-rule="evenodd"' : ''} fill="${e.f || 'none'}"${e.fo ? ` fill-opacity="${e.fo}"` : ''} stroke="${e.w ? e.c : 'none'}" stroke-width="${n(e.w * S)}" stroke-linejoin="round"${e.op !== undefined ? ` opacity="${+e.op}"` : ''}${e.open ? ' stroke-linecap="round"' : ''}${e.al ? ` stroke-opacity="${+e.al}" style="mix-blend-mode:multiply"` : ''}${e.dash ? ` stroke-dasharray="${e.dash.map(v => v * S).join(' ')}"` : ''}/>`;
      if (e.k === 'c') return `<circle cx="${n(e.x)}" cy="${n(e.y)}" r="${n(e.r)}" fill="${e.f || 'none'}" stroke="${e.c}" stroke-width="${n(e.w * S)}"${e.dash ? ` stroke-dasharray="${e.dash.map(v => v * S).join(' ')}"` : ''}/>`;
      if (e.k === 'i') return `<image x="${n(e.x)}" y="${n(e.y)}" width="${n(e.w)}" height="${n(e.h)}" href="${esc(e.jpg.url)}"/>`;
      return `<text x="${n(e.x)}" y="${n(e.y)}" font-size="${n(e.z)}" fill="${e.c}" text-anchor="${{ m: 'middle', s: 'start', e: 'end' }[e.a]}"${e.b ? ' font-weight="700"' : ''}${e.r ? ` transform="rotate(${n(e.r)} ${n(e.x)} ${n(e.y)})"` : ''} font-family="Helvetica,Arial,sans-serif">${esc(e.s)}</text>`;
    }).join('');
  }
  svg(pad = 4) { const b = this.box(), p = pad * this.S; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${r1(b.x - p)} ${r1(b.y - p)} ${r1(b.w + 2 * p)} ${r1(b.h + 2 * p)}" width="${r1((b.w + 2 * p) / this.S)}mm" height="${r1((b.h + 2 * p) / this.S)}mm">${this.svgInner()}</svg>` }
  dxf() {
    const L = [], g = (...a) => { for (let i = 0; i < a.length; i += 2) L.push(a[i], a[i + 1]) }, f = v => (+v).toFixed(3), asc = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/×/g, 'x').replace(/[^\x20-\x7e]/g, '-');
    g(0, 'SECTION', 2, 'HEADER', 9, '$ACADVER', 1, 'AC1009', 9, '$INSUNITS', 70, 4, 0, 'ENDSEC', 0, 'SECTION', 2, 'TABLES', 0, 'TABLE', 2, 'LAYER', 70, 40);
    for (const [n, c] of [['TRAITS', 7], ['COTES', 1], ['TEXTES', 3], ...[...new Set(this.o.map(e => e.L))].filter(l => l && !['TRAITS', 'COTES', 'TEXTES'].includes(l)).map((l, i) => [l.replace(/\./g, '_'), 2 + i % 5 + (i % 5 > 0)])]) g(0, 'LAYER', 2, n, 70, 0, 62, c, 6, 'CONTINUOUS');
    g(0, 'ENDTAB', 0, 'ENDSEC', 0, 'SECTION', 2, 'ENTITIES');
    for (let e of this.o) { if (e.L) e = { ...e, L: e.L.replace(/\./g, '_') };
      if (e.k === 'l') g(0, 'LINE', 8, e.L, 10, f(e.x1), 20, f(-e.y1), 11, f(e.x2), 21, f(-e.y2));
      else if (e.k === 'p') { if (!e.w) continue; g(0, 'POLYLINE', 8, e.L, 66, 1, 70, e.open ? 0 : 1); e.p.forEach(q => g(0, 'VERTEX', 8, e.L, 10, f(q[0]), 20, f(-q[1]))); g(0, 'SEQEND'); for (const l of e.h || []) { g(0, 'POLYLINE', 8, e.L, 66, 1, 70, 1); l.forEach(q => g(0, 'VERTEX', 8, e.L, 10, f(q[0]), 20, f(-q[1]))); g(0, 'SEQEND') } }
      else if (e.k === 'c') g(0, 'CIRCLE', 8, e.L, 10, f(e.x), 20, f(-e.y), 40, f(e.r));
      else if (e.k === 't') g(0, 'TEXT', 8, e.L, 10, f(e.x), 20, f(-e.y), 40, f(e.z), 1, asc(e.s), 50, f(-e.r), 72, { s: 0, m: 1, e: 2 }[e.a], 11, f(e.x), 21, f(-e.y));
    }
    g(0, 'ENDSEC', 0, 'EOF'); return L.join('\r\n') + '\r\n';
  }
}

// ---------- PDF vectoriel ----------
const W1252 = { '€': 128, '‚': 130, '„': 132, '…': 133, 'Œ': 140, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151, 'œ': 156, '\u202f': 32 };
class PDF {
  constructor(W = 420, H = 297) { this.W = W; this.H = H; this.pages = []; this.imgs = [] }
  page() { this.pages.push(this.c = []); return this }
  // place un Dwg : échelle 1/S, origine papier (ox,oy) en mm
  put(d, ox = 0, oy = 0, S = d.S) {
    const K = 72 / 25.4, X = x => ((ox + x / S) * K).toFixed(2), Y = y => ((this.H - oy - y / S) * K).toFixed(2), c = this.c;
    const rgb = h => { const v = parseInt((h.length === 4 ? h.replace(/#(.)(.)(.)/, '#$1$1$2$2$3$3') : h).slice(1), 16); return [v >> 16, v >> 8 & 255, v & 255].map(q => (q / 255).toFixed(3)).join(' ') };
    const lw = e => `${rgb(e.c)} RG ${(e.w * K).toFixed(2)} w [${(e.dash || []).map(v => (v * K).toFixed(1)).join(' ')}] 0 d`;
    for (let e of d.o) { if (e.k === 'c') e = { ...e, k: 'p', p: Array.from({ length: 28 }, (_, i) => [e.x + Math.cos(i / 14 * Math.PI) * e.r, e.y + Math.sin(i / 14 * Math.PI) * e.r]) };
      if (e.k === 'l') c.push(`${lw(e)} ${X(e.x1)} ${Y(e.y1)} m ${X(e.x2)} ${Y(e.y2)} l S`);
      else if (e.k === 'p') { if (e.p.length < 2) continue; if (e.al) c.push('q /GA gs'); c.push(`${e.w ? lw(e) : ''} ${e.f ? rgb(e.f) + ' rg' : ''} ${e.p.map((q, i) => `${X(q[0])} ${Y(q[1])} ${i ? 'l' : 'm'}`).join(' ')} ${e.open ? '' : 'h'} ${(e.h || []).map(l => l.map((q, i) => `${X(q[0])} ${Y(q[1])} ${i ? 'l' : 'm'}`).join(' ') + ' h').join(' ')} ${e.f ? (e.w ? 'B' : 'f') + (e.h ? '*' : '') : e.w ? 'S' : 'n'}`); if (e.al) c.push('Q') }
      else if (e.k === 'i') { let i = this.imgs.indexOf(e.jpg); if (i < 0) i = this.imgs.push(e.jpg) - 1; c.push(`q ${(e.w / S * K).toFixed(2)} 0 0 ${(e.h / S * K).toFixed(2)} ${X(e.x)} ${Y(e.y + e.h)} cm /I${i} Do Q`) }
      else {
        const z = e.z / S, w = textW(e.s, z, e.b), t = -e.r * Math.PI / 180, dx = e.a === 'm' ? w / 2 : e.a === 'e' ? w : 0, cs = Math.cos(t), sn = Math.sin(t);
        const s = [...e.s].map(ch => { const o = W1252[ch] || ch.charCodeAt(0); return o > 255 ? '?' : '()\\'.includes(ch) ? '\\' + ch : String.fromCharCode(o) }).join('');
        c.push(`BT ${rgb(e.c)} rg /F${e.b ? 2 : 1} ${(z * K).toFixed(2)} Tf ${cs.toFixed(4)} ${sn.toFixed(4)} ${(-sn).toFixed(4)} ${cs.toFixed(4)} ${((ox + e.x / S - dx * cs) * K).toFixed(2)} ${((this.H - oy - e.y / S - dx * sn) * K).toFixed(2)} Tm (${s}) Tj ET`);
      }
    } return this;
  }
  blob() {
    const enc = s => { const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255; return b };
    const out = [], off = []; let len = 0; const w = b => { if (typeof b === 'string') b = enc(b); out.push(b); len += b.length };
    const obj = (n, h, body) => { off[n] = len; w(`${n} 0 obj\n${h}\n`); if (body) { w('stream\n'); w(body); w('\nendstream\n') } w('endobj\n') };
    w('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');
    const np = this.pages.length, ni = this.imgs.length, P0 = 5, I0 = P0 + np * 2, K = 72 / 25.4;
    obj(1, '<</Type/Catalog/Pages 2 0 R>>');
    obj(2, `<</Type/Pages/Count ${np}/Kids[${this.pages.map((_, i) => P0 + i * 2 + ' 0 R').join(' ')}]>>`);
    obj(3, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>');
    obj(4, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>');
    this.pages.forEach((c, i) => {
      obj(P0 + i * 2, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${(this.W * K).toFixed(2)} ${(this.H * K).toFixed(2)}]/Contents ${P0 + i * 2 + 1} 0 R/Resources<</Font<</F1 3 0 R/F2 4 0 R>>/ExtGState<</GA<</CA .38/ca .38/BM/Multiply>>>>/XObject<<${this.imgs.map((_, j) => `/I${j} ${I0 + j} 0 R`).join('')}>>>>>>`);
      const s = enc('1 J 1 j\n' + c.join('\n')); obj(P0 + i * 2 + 1, `<</Length ${s.length}>>`, s);
    });
    this.imgs.forEach((g, j) => obj(I0 + j, `<</Type/XObject/Subtype/Image/Width ${g.w}/Height ${g.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${g.b.length}>>`, g.b));
    const n = I0 + ni, x = len;
    w(`xref\n0 ${n}\n0000000000 65535 f \n`); for (let i = 1; i < n; i++) w(String(off[i]).padStart(10, '0') + ' 00000 n \n');
    w(`trailer\n<</Size ${n}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
    return new Blob(out, { type: 'application/pdf' });
  }
}
function b64bytes(s) { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a }
function bytesB64(a) { let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode(...a.subarray(i, i + 32768)); return btoa(s) }
function jpgOf(cv, q = .88) {                                                   // canvas -> jpeg sur fond blanc
  const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(cv, 0, 0);
  const url = c.toDataURL('image/jpeg', q); return { url, w: c.width, h: c.height, b: b64bytes(url.split(',')[1]) };
}

// ---------- ZIP sans compression ----------
const CRC = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ c >>> 1 : c >>> 1; t[n] = c >>> 0 } return b => { let c = ~0; for (const v of b) c = t[(c ^ v) & 255] ^ c >>> 8; return ~c >>> 0 } })();
function zip(files) {                                                           // [{name, data:string}]
  const te = new TextEncoder(), out = [], cd = []; let off = 0;
  const D = new Date(), dt = (D.getFullYear() - 1980 << 9 | D.getMonth() + 1 << 5 | D.getDate()) << 16 | D.getHours() << 11 | D.getMinutes() << 5;
  for (const f of files) {
    const n = te.encode(f.name), d = te.encode(f.data), c = CRC(d);
    const head = (sig, ex) => { const v = new DataView(new ArrayBuffer(sig === 0x04034b50 ? 30 : 46)); let p = 0; const u4 = x => { v.setUint32(p, x, true); p += 4 }, u2 = x => { v.setUint16(p, x, true); p += 2 }; u4(sig); if (ex) u2(20); u2(20); u2(0x800); u2(0); u4(dt >>> 0); u4(c); u4(d.length); u4(d.length); u2(n.length); u2(0); if (ex) { u2(0); u2(0); u2(0); u4(0); u4(off) } return new Uint8Array(v.buffer) };
    const l = head(0x04034b50); cd.push(head(0x02014b50, 1), n); out.push(l, n, d); off += l.length + n.length + d.length;
  }
  const cs = cd.reduce((a, b) => a + b.length, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cs, true); e.setUint32(16, off, true);
  return new Blob([...out, ...cd, new Uint8Array(e.buffer)], { type: 'application/zip' });
}

// ---------- enregistrement d'un fichier ----------
async function saveFile(filename, data) {
  if (window.Natif) { const b = data instanceof Blob ? data : new Blob([data]), id = uid(), a = new Uint8Array(await b.arrayBuffer()); for (let i = 0; i < a.length; i += 393216) Natif.part(id, bytesB64(a.subarray(i, i + 393216))); const r = Natif.end(id, filename, b.type || ''); r ? dialog('Fichier enregistré', `<p>${esc(filename)} est dans Téléchargements, dossier Equerre.</p><footer><button class="b pri" data-nv>Envoyer</button></footer>`, d => d.addEventListener('click', e => { if (e.target.closest('[data-nv]')) { d.close(); Natif.envoyer() } })) : toast('Enregistrement impossible.'); return !!r }
  if (!window.claude?.use) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3); return true;
  }
  const dl = CAP.downloads; if (!dl) { toast('Le téléchargement n’est pas disponible ici. Ouvrez l’application dans un navigateur, connecté à votre compte.', 6000); return false }
  try { const r = await dl.save({ filename, data }); if (r.status === 'saved') toast('Fichier enregistré : ' + filename); return true }
  catch (e) {
    toast({ declined: 'Enregistrement annulé.', rate_limited: 'Une autre demande est en cours, réessayez dans un instant.', host_unavailable: 'Cette application ne peut pas enregistrer de fichiers. Ouvrez la page dans Chrome.', too_large: 'Fichier trop lourd.' }[e.code] || 'Enregistrement impossible ici. Essayez depuis un navigateur.', 6000); return false;
  }
}
const CAP = {};                                                                  // services de la plateforme, remplis au démarrage
