// Outils communs, repris d'Équerre : dialogues, dessin de page (Dwg), PDF, enregistrement de fichier
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const r1 = v => Math.round(v * 10) / 10;
const fr = (v, d = 0) => Number(v).toLocaleString('fr-FR', { maximumFractionDigits: d, minimumFractionDigits: 0 }).replace(/[\u202f\u00a0]/g, ' ');
const clone = o => JSON.parse(JSON.stringify(o));
const num = (v, d) => { const n = parseFloat(String(v).replace(',', '.').replace(/\s/g, '')); return Number.isFinite(n) ? n : d };
const slug = s => (s || 'projet').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'projet';

// ---------- icônes (traits, 24×24) ----------
const IC = {
  plus: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6L6 18', suppr: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', ok: 'M5 12l5 5L20 7', dl: 'M12 4v11M8 11l4 4 4-4M5 20h14', copie: 'M8 8h12v12H8zM4 16V4h12', haut: 'M6 15l6-6 6 6', oeil: 'M3 12s3-6 9-6 9 6 9 6-3 6-9 6-9-6-9-6zM12 9.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5z',
  g: 'M15 6l-6 6 6 6', d: 'M9 6l6 6-6 6', jour: 'M12 7a5 5 0 100 10 5 5 0 000-10zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5', chantier: 'M3 20h18M5 20V10l7-6 7 6v10M10 20v-6h4v6', agenda: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5', papier: 'M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7', client: 'M12 4a4 4 0 100 8 4 4 0 000-8zM4 21c0-5 4-7 8-7s8 2 8 7', regl: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 5h4v4h-4zM6 15h4v4H6z',
  photo: 'M4 7h4l2-3h4l2 3h4v13H4zM12 10a3.5 3.5 0 100 7 3.5 3.5 0 000-7z', image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.1', msg: 'M4 5h16v12H9l-5 4z', cherche: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l5 5', etoile: 'M12 4l2.500 5 5.500 .8-4 3.900 .9 5.500-4.900-2.600-4.900 2.600 .9-5.500-4-3.900 5.500-.8z', ouvrir: 'M4 19V5h6l2 3h8v11z', euro: 'M18 6a7 7 0 100 12M3 10h10M3 14h10'
};
const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n] || ''}"/></svg>`;

// ---------- messages et dialogues ----------
let toastT;
function toast(m, ms = 3200) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms) }
function dialog(title, html, onOpen) {
  const old = $('#dlg'), d = old.cloneNode(false); if (old.open) old.close(); d.removeAttribute('open'); old.replaceWith(d);  // élément neuf : aucun écouteur d'un dialogue précédent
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
  dim(x1, y1, x2, y2, off, txt) {
    const S = this.S, l = Math.hypot(x2 - x1, y2 - y1); if (l < .5) return this;
    const ux = (x2 - x1) / l, uy = (y2 - y1) / l, nx = -uy * off * S, ny = ux * off * S, sg = Math.sign(off) || 1, C = { c: '#c4301c', L: 'COTES' };
    const a = [x1 + nx, y1 + ny], b = [x2 + nx, y2 + ny], e = 1.2 * S;
    const ex = -uy * sg, ey = ux * sg;
    if (Math.abs(off) > .1) for (const [p, q] of [[[x1, y1], a], [[x2, y2], b]]) this.line(p[0] + ex * e, p[1] + ey * e, q[0] + ex * e, q[1] + ey * e, .13, C);
    this.line(a[0], a[1], b[0], b[1], .18, C);
    for (const p of [a, b]) this.line(p[0] - (ux - uy) * e * .7, p[1] - (uy + ux) * e * .7, p[0] + (ux - uy) * e * .7, p[1] + (uy + ux) * e * .7, .35, C);
    let r = Math.atan2(uy, ux) * 180 / Math.PI; if (r > 90.01) r -= 180; if (r <= -89.99) r += 180;
    const rr = r * Math.PI / 180, t = txt ?? fr(l), z = 2.5 * S;
    let mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    this.text(mx + Math.sin(rr) * z * .4, my - Math.cos(rr) * z * .4, t, 2.5, { r, c: '#c4301c', L: 'COTES' });
    return this;
  }
  add(d, dx = 0, dy = 0) {
    for (const e of d.o) {
      const c = { ...e };
      if (e.k === 'l') { c.x1 += dx; c.x2 += dx; c.y1 += dy; c.y2 += dy } else if (e.k === 'p') c.p = e.p.map(q => [q[0] + dx, q[1] + dy]); else { c.x += dx; c.y += dy }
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
      if (e.k === 'p') return `<path d="M${e.p.map(q => n(q[0]) + ' ' + n(q[1])).join('L')}${e.open ? '' : 'Z'}" fill="${e.f || 'none'}"${e.fo ? ` fill-opacity="${e.fo}"` : ''} stroke="${e.w ? e.c : 'none'}" stroke-width="${n(e.w * S)}" stroke-linejoin="round"${e.open ? ' stroke-linecap="round"' : ''}${e.al ? ` stroke-opacity="${+e.al}" style="mix-blend-mode:multiply"` : ''}${e.dash ? ` stroke-dasharray="${e.dash.map(v => v * S).join(' ')}"` : ''}/>`;
      if (e.k === 'c') return `<circle cx="${n(e.x)}" cy="${n(e.y)}" r="${n(e.r)}" fill="${e.f || 'none'}" stroke="${e.c}" stroke-width="${n(e.w * S)}"${e.dash ? ` stroke-dasharray="${e.dash.map(v => v * S).join(' ')}"` : ''}/>`;
      if (e.k === 'i') return `<image x="${n(e.x)}" y="${n(e.y)}" width="${n(e.w)}" height="${n(e.h)}" href="${esc(e.jpg.url)}"/>`;
      return `<text x="${n(e.x)}" y="${n(e.y)}" font-size="${n(e.z)}" fill="${e.c}" text-anchor="${{ m: 'middle', s: 'start', e: 'end' }[e.a]}"${e.b ? ' font-weight="700"' : ''}${e.r ? ` transform="rotate(${n(e.r)} ${n(e.x)} ${n(e.y)})"` : ''} font-family="Helvetica,Arial,sans-serif">${esc(e.s)}</text>`;
    }).join('');
  }
  svg(pad = 4) { const b = this.box(), p = pad * this.S; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${r1(b.x - p)} ${r1(b.y - p)} ${r1(b.w + 2 * p)} ${r1(b.h + 2 * p)}" width="${r1((b.w + 2 * p) / this.S)}mm" height="${r1((b.h + 2 * p) / this.S)}mm">${this.svgInner()}</svg>` }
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
      else if (e.k === 'p') { if (e.p.length < 2) continue; if (e.al) c.push('q /GA gs'); c.push(`${e.w ? lw(e) : ''} ${e.f ? rgb(e.f) + ' rg' : ''} ${e.p.map((q, i) => `${X(q[0])} ${Y(q[1])} ${i ? 'l' : 'm'}`).join(' ')} ${e.open ? '' : 'h'} ${e.f ? (e.w ? 'B' : 'f') : e.w ? 'S' : 'n'}`); if (e.al) c.push('Q') }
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

// ---------- enregistrement d'un fichier ----------
async function saveFile(filename, data) {
  if (!Lien.claude?.use) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3); return true;
  }
  const dl = CAP.downloads; if (!dl) { toast('Le téléchargement n’est pas disponible ici. Ouvrez l’application dans un navigateur, connecté à votre compte.', 6000); return false }
  try { const r = await dl.save({ filename, data }); if (r.status === 'saved') toast('Fichier enregistré : ' + filename); return true }
  catch (e) {
    toast({ declined: 'Enregistrement annulé.', rate_limited: 'Une autre demande est en cours, réessayez dans un instant.', host_unavailable: 'Cette application ne peut pas enregistrer de fichiers. Ouvrez la page dans Chrome.', too_large: 'Fichier trop lourd.' }[e.code] || 'Enregistrement impossible ici. Essayez depuis un navigateur.', 6000); return false;
  }
}
const CAP = {};                                                                  // services de la plateforme, remplis au démarrage
