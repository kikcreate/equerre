// Devis, factures et avoirs : calculs, numérotation, mentions et mise en page
const r2 = v => { const c = Math.round((Math.abs(v) + 1e-9) * 100) / 100; return v < 0 && c ? -c : c };
const eur = v => (Object.is(v, -0) ? 0 : v).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/[\u202f\u00a0]/g, ' ') + ' €';
const eur0 = v => Math.round(v).toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g, ' ') + ' €';
const p2 = n => String(n).padStart(2, '0'), iso = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const dt = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d) }, addD = (s, n) => { const d = dt(s); d.setDate(d.getDate() + n); return iso(d) };
const dfr = s => s ? dt(s).toLocaleDateString('fr-FR') : '', dlong = (s, o = { weekday: 'long', day: 'numeric', month: 'long' }) => dt(s).toLocaleDateString('fr-FR', o);
const TVA = [20, 10, 5.5, 0], UN = ['u', 'h', 'jour', 'm²', 'ml', 'm³', 'forfait'];
const PENA = 'trois fois le taux d’intérêt légal';
const SOC0 = { id: 'soc', n: '', fj: 'ei', cap: '', a: '', tel: '', em: '', siret: '', tvai: '', ass: '', med: '', reg: 'tva', t: 20, ac: 30, val: 30, ech: 30, tx: 45, iban: '', pena: PENA, deb: false, dern: 0, dernY: 0, cat: [] };
const soc = () => ({ ...SOC0, ...(Store.get('rg', 'soc') || {}) });
const TY = { devis: 'Devis', facture: 'Facture', avoir: 'Avoir' }, KA = { simple: 'Facture', acompte: 'Facture d’acompte', situation: 'Facture de situation', solde: 'Facture de solde' };
const socOf = d => d.soc || soc(), cliOf = d => d.cli || Store.get('cl', d.cl) || { n: '' };
const chOf = d => Store.get('ch', d.ch), title = d => d.ty === 'facture' ? KA[d.ka] || 'Facture' : TY[d.ty];

// ---------- montants ----------
const lht = l => r2((+l.q || 0) * (+l.p || 0));
function totals(d) {
  const fr0 = socOf(d).reg === 'franchise', B = {}; let brut = 0; for (const l of d.li) { const t = fr0 ? 0 : +l.t || 0, h = lht(l); brut += h; B[t] = (B[t] || 0) + h }
  const tv = Object.keys(B).map(Number).sort((a, b) => b - a).map(t => { const b = r2(B[t] * (1 - (d.rem || 0) / 100)); return { t, b, m: r2(b * t / 100) } }), HT = r2(tv.reduce((s, x) => s + x.b, 0)), T = r2(tv.reduce((s, x) => s + x.m, 0));
  return { brut: r2(brut), rem: r2(HT - brut), tv, HT, T, TTC: r2(HT + T) };
}
const docs = f => Store.all('dc').filter(f), linked = dv => docs(x => x.dv === dv.id && x.ty !== 'devis');
const avoirs = d => docs(x => x.ty === 'avoir' && x.fa === d.id && x.em), paid = d => r2((d.pay || []).reduce((s, p) => s + (+p.m || 0), 0));
const due = d => d.ty === 'facture' && d.em ? r2(totals(d).TTC + avoirs(d).reduce((s, a) => s + totals(a).TTC, 0) - paid(d)) : 0;
const late = d => due(d) > 0 && d.ech && d.ech < iso();
function status(d) {
  if (d.ty === 'devis') return { br: ['Brouillon', ''], en: d.env && addD(d.env, +d.val || 30) < iso() ? ['Expiré', 'r'] : ['Envoyé', 'b'], ac: ['Accepté', 'v'], re: ['Refusé', ''] }[d.st] || ['Brouillon', ''];
  if (!d.em) return ['Brouillon', '']; if (d.ty === 'avoir') return ['Émis', 'b'];
  const r = due(d); return r < 0 ? ['À rembourser', 'r'] : r === 0 ? [avoirs(d).length && !paid(d) ? 'Annulée' : 'Payée', 'v'] : late(d) ? ['En retard', 'r'] : paid(d) ? ['Payée en partie', 'b'] : ['À encaisser', 'b'];
}
const locked = d => d.ty === 'devis' ? d.st === 'ac' : !!d.em;
const ordre = (a, b) => (b.em || b.env || b.cr || '').localeCompare(a.em || a.env || a.cr || '') || (b.t0 || 0) - (a.t0 || 0);

// ---------- création ----------
const line = (o = {}) => ({ id: uid(), n: '', d: '', q: 1, u: 'u', p: 0, t: soc().t, ...o });
function nextDevis() { const y = new Date().getFullYear(), n = Math.max(0, ...docs(d => d.ty === 'devis').map(d => { const m = /^D-(\d+)-(\d+)$/.exec(d.no || ''); return m && +m[1] === y ? +m[2] : 0 })); return `D-${y}-${String(n + 1).padStart(3, '0')}` }
function nextFact() { const s = soc(), y = new Date().getFullYear(), n = Math.max(s.dernY === y ? +s.dern || 0 : 0, ...docs(d => d.ty !== 'devis' && d.em).map(d => { const m = /^F-(\d+)-(\d+)$/.exec(d.no || ''); return m && +m[1] === y ? +m[2] : 0 })); return `F-${y}-${String(n + 1).padStart(3, '0')}` }
function newDoc(ty, o = {}) {
  const s = soc(), c = o.ch && Store.get('ch', o.ch), d = { id: uid(), ty, cr: iso(), t0: Date.now(), cl: c?.cl || '', ch: '', li: [line()], rem: 0, note: '', op: 'mixte', ...(ty === 'devis' ? { no: nextDevis(), st: 'br', ac: s.ac, val: s.val, deb: '', dur: '', dec: '', ret: false } : { ka: 'simple', dp: iso(), pay: [] }), ...o }; return Store.put('dc', d);
}
const base = dv => totals(dv).tv, before = dv => { const B = {}; linked(dv).filter(x => x.em).forEach(x => totals(x).tv.forEach(v => B[v.t] = r2((B[v.t] || 0) + v.b))); return B };
const tl = (t, n) => n > 1 ? `, part à ${fr(t, 1)} % de TVA` : '';
// facture tirée d'un devis accepté : acompte, avancement cumulé ou solde, calculés pour chaque taux de TVA
function fromDevis(dv, ka, pct = 0) {
  const T = base(dv), P = before(dv), n = T.length, li = [], ref = `devis ${dv.no}`;
  if (ka === 'acompte') T.forEach(v => li.push(line({ n: `Acompte de ${fr(pct, 1)} % sur le ${ref}${tl(v.t, n)}`, u: 'forfait', p: r2(v.b * pct / 100), t: v.t })));
  else {
    if (ka === 'situation') T.forEach(v => li.push(line({ n: `Travaux réalisés à ${fr(pct, 1)} % du ${ref}${tl(v.t, n)}`, u: 'forfait', p: r2(v.b * pct / 100), t: v.t })));
    else { dv.li.forEach(l => li.push({ ...l, id: uid() })); if (dv.rem) { const B = {}; dv.li.forEach(l => { const t = socOf(dv).reg === 'franchise' ? 0 : +l.t; B[t] = (B[t] || 0) + lht(l) }); T.forEach(v => li.push(line({ n: `Remise de ${fr(dv.rem, 1)} %${tl(v.t, n)}`, u: 'forfait', p: r2(v.b - B[v.t]), t: v.t }))) } }
    const nos = linked(dv).filter(x => x.em).map(x => x.no).join(', '); for (const t in P) if (P[t]) li.push(line({ n: `Déjà facturé (${nos})${tl(+t, Object.keys(P).length)}`, u: 'forfait', p: -P[t], t: +t }));
  }
  return newDoc('facture', { ka, dv: dv.id, ch: dv.ch, cl: dv.cl, obj: dv.obj || '', li, op: dv.op || 'mixte', pct, ...(dv.ex ? { ex: 1 } : {}) });
}
const toAvoir = f => newDoc('avoir', { fa: f.id, dv: f.dv || '', ch: f.ch, cl: f.cl, obj: f.obj || '', op: f.op, rem: f.rem, li: f.li.map(l => ({ ...l, id: uid(), q: -l.q })), note: `Avoir sur la facture ${f.no} du ${dfr(f.em)}.` });

// ---------- mentions ----------
const HAB = 'de locaux à usage d’habitation achevés depuis plus de deux ans, qu’ils ne concourent pas, sur une période de deux ans au plus, à la production d’un immeuble neuf et n’augmentent pas de plus de 10 % la surface de plancher des locaux existants';
function mentions(d) {
  const s = socOf(d), c = cliOf(d), T = totals(d), o = [], red = T.tv.some(v => v.b > 0 && (v.t === 10 || v.t === 5.5)), ren = T.tv.some(v => v.b > 0 && v.t === 5.5);
  if (d.note) o.push(d.note);
  if (d.ty === 'devis') {
    if (d.deb) o.push(`Début prévu : ${dfr(d.deb)}.${d.dur ? ` Durée estimée : ${d.dur}.` : ''}`); else if (d.dur) o.push(`Durée estimée : ${d.dur}.`);
    if (+d.ac) o.push(`Acompte de ${fr(d.ac, 1)} % à la commande, soit ${eur(r2(T.TTC * d.ac / 100))} TTC. Solde à la réception des travaux.`);
    o.push(`Devis gratuit, valable ${fr(d.val)} jours à compter du ${dfr(d.env || iso())}.`); if (d.dec) o.push(`Déchets du chantier : ${d.dec}`);
    if (red) o.push(`TVA à taux réduit : en signant ce devis, le client certifie qu’il s’agit ${HAB}${ren ? ', et que les travaux au taux de 5,5 % ont la nature de travaux de rénovation énergétique' : ''}.`);
    if (d.ret) o.push('Contrat conclu hors établissement : le client dispose de 14 jours à compter de la signature pour se rétracter, sans motif (articles L221-18 et suivants du code de la consommation). Aucun paiement n’est demandé avant 7 jours.');
  } else {
    if (d.dp) o.push(`Date de la prestation ou de l’acompte : ${dfr(d.dp)}.`); o.push(`Nature de l’opération : ${{ biens: 'livraison de biens', services: 'prestation de services', mixte: 'livraison de biens et prestation de services' }[d.op]}.`);
    if (d.ty === 'facture') { o.push(`Escompte pour paiement anticipé : néant. Pénalités de retard : ${s.pena || PENA}.${c.pro ? ' Indemnité forfaitaire pour frais de recouvrement : 40 €.' : ''}`); if (s.iban) o.push(`Règlement par virement : IBAN ${s.iban}`) }
    if (red) o.push(`TVA à taux réduit : le client a certifié qu’il s’agit ${HAB}${ren ? ', et que les travaux au taux de 5,5 % ont la nature de travaux de rénovation énergétique' : ''}.`); if (s.deb && s.reg !== 'franchise') o.push('Option pour le paiement de la taxe d’après les débits.');
  }
  if (s.reg === 'franchise') o.push('TVA non applicable, art. 293 B du code général des impôts.'); if (s.ass) o.push(`Assurance professionnelle : ${s.ass}`); if (s.med && !c.pro) o.push(`Médiateur de la consommation : ${s.med}`); return o;
}
const missing = d => { const s = soc(), c = cliOf(d), m = []; if (!s.n) m.push('votre nom ou celui de l’entreprise'); if (!s.a) m.push('votre adresse'); if (!s.siret) m.push('votre SIRET'); if (!c.n) m.push('le client'); else if (!c.a) m.push('l’adresse du client'); if (!d.li.some(l => l.n && lht(l))) m.push('une ligne avec un prix'); return m };

// ---------- mise en page A4 ----------
const wrap = (t, w, z, b) => { const o = []; for (const p of String(t).split('\n')) { let c = ''; for (const m of p.split(' ')) { const n = c ? c + ' ' + m : m; if (c && textW(n, z, b) > w) { o.push(c); c = m } else c = n } o.push(c) } return o };
function pages(d) {
  const s = socOf(d), c = cliOf(d), ch = d.adr != null ? { ad: d.adr } : chOf(d), T = totals(d), B = '#1d3a5f', M = '#566069', R = '#c5ccd1', out = [], F = s.reg === 'franchise'; let g, y;
  const page = () => { out.push(g = new Dwg(1)); g.rect(0, 0, 210, 297, { w: 0, f: '#ffffff' }); y = 20 }, tx = (x, t, z = 3.2, o = {}) => g.text(x, y, t, z, { a: 's', ...o });
  page(); let x0 = 18; if (s.logo) { const h = 20, w = Math.min(44, h * s.logo.w / s.logo.h), hh = w * s.logo.h / s.logo.w; g.img(18, 13, w, hh, logoJpg(s.logo)); x0 = 18 + w + 5 }
  const w0 = 122 - x0; wrap(s.n || 'Votre nom ou entreprise', w0, 5, 1).forEach(l => { tx(x0, l, 5, { b: 1, c: B }); y += 5.8 }); y -= .4;
  const forme = s.fj === 'ei' ? 'Entrepreneur individuel (EI)' : s.cap; [forme, s.a, [s.tel, s.em].filter(Boolean).join('  '), s.siret && 'SIRET ' + s.siret, s.tvai && !F && 'TVA ' + s.tvai].filter(Boolean).forEach(t => wrap(t, w0, 3).forEach(l => { tx(x0, l, 3, { c: M }); y += 4.2 }));
  const ye = y; y = 20; const tt = title(d); g.text(192, y, tt, tt.length > 12 ? 5.6 : 8, { a: 'e', b: 1, c: B }); g.text(192, y + 7, d.ty !== 'devis' && !d.em ? 'Brouillon, sans numéro' : 'n° ' + d.no, 3.8, { a: 'e', b: 1 }); g.text(192, y + 12.5, d.ty === 'devis' ? 'Le ' + dfr(d.env || iso()) : d.em ? 'Émise le '.replace('Émise', d.ty === 'avoir' ? 'Émis' : 'Émise') + dfr(d.em) : '', 3.2, { a: 'e', c: M });
  if (d.ty === 'facture' && d.em) g.text(192, y + 17.5, 'À régler avant le ' + dfr(d.ech), 3.2, { a: 'e', c: M }); const dv = d.dv && Store.get('dc', d.dv); if (dv) g.text(192, y + 22.5, 'Devis ' + dv.no, 3.2, { a: 'e', c: M });
  y = Math.max(ye, 46) + 6; const y1 = y; tx(18, 'Objet', 3, { c: M }); y += 5.5; wrap(d.obj || chOf(d)?.n || '', 82, 4, 1).forEach(l => { tx(18, l, 4, { b: 1 }); y += 5.2 }); if (ch?.ad && ch.ad !== c.a) wrap('Chantier : ' + ch.ad, 82, 3.1).forEach(l => { tx(18, l, 3.1); y += 4.4 });
  const yl = y; y = y1; tx(112, 'Client', 3, { c: M }); y += 5.5; wrap(c.n || 'Client à choisir', 78, 4, 1).forEach(l => { tx(112, l, 4, { b: 1 }); y += 5.2 }); [c.a, c.tel, c.pro && c.siren && 'SIREN ' + c.siren, c.pro && c.tvai && 'TVA ' + c.tvai].filter(Boolean).forEach(t => wrap(t, 78, 3.1).forEach(l => { tx(112, l, 3.1); y += 4.4 }));
  y = Math.max(y, yl) + 6;
  const X = F ? { q: 134, p: 160 } : { q: 122, p: 148, t: 163 }, dw = X.q - 14 - 21, head = () => { g.rect(18, y - 5, 174, 8, { f: B, w: 0 }); const o = { c: '#ffffff', b: 1 }; tx(21, 'Désignation', 3.1, o); g.text(X.q, y, 'Quantité', 3.1, { a: 'e', ...o }); g.text(X.p, y, 'Prix unit. HT', 3.1, { a: 'e', ...o }); if (!F) g.text(X.t, y, 'TVA', 3.1, { a: 'e', ...o }); g.text(189, y, 'Total HT', 3.1, { a: 'e', ...o }); y += 9 }; head();
  const need = (h, t) => { if (y + h > 274) { page(); if (t) head() } };
  for (const l of d.li) { if (!l.n && !lht(l)) continue; const N = wrap(l.n || 'Prestation', dw, 3.5, 1), D = l.d ? wrap(l.d, dw, 2.9) : []; need(Math.min(60, N.length * 4.6 + 6), 1); const e = { a: 'e' }; g.text(X.q, y, `${fr(l.q, 3)} ${l.u === 'forfait' ? '' : l.u}`.trim(), 3.2, e); g.text(X.p, y, eur(+l.p || 0), 3.2, e); if (!F) g.text(X.t, y, fr(l.t, 1) + ' %', 3.2, e); g.text(189, y, eur(lht(l)), 3.2, e); N.forEach(t => { tx(21, t, 3.5, { b: 1 }); y += 4.6 }); D.forEach(t => { need(5, 1); tx(21, t, 2.9, { c: M }); y += 4 }); g.line(18, y - .6, 192, y - .6, .12, { c: R }); y += 5 }
  const rows = []; if (d.rem) rows.push(['Total avant remise', T.brut], [`Remise ${fr(d.rem, 1)} %`, T.rem]); rows.push([F ? 'Total' : 'Total HT', T.HT]); if (!F) T.tv.forEach(v => rows.push([`TVA ${fr(v.t, 1)} % sur ${eur(v.b)}`, v.m])); need(rows.length * 6 + 16); y += 2;
  rows.forEach(([a, b]) => { tx(118, a, 3.3); g.text(189, y, eur(b), 3.3, { a: 'e' }); y += 5.8 }); y += 1; g.rect(115, y - 5, 77, 9.5, { f: '#dfe8f2', w: 0 }); y += 1.4; tx(118, F ? 'Net à payer' : d.ty === 'devis' ? 'Total TTC' : 'Total TTC', 4.2, { b: 1, c: B }); g.text(189, y, eur(T.TTC), 4.2, { a: 'e', b: 1, c: B }); y += 9;
  if (d.ty === 'facture' && d.em && paid(d)) { tx(118, 'Déjà réglé', 3.3); g.text(189, y, eur(paid(d)), 3.3, { a: 'e' }); y += 5.6; tx(118, 'Reste à régler', 3.3, { b: 1 }); g.text(189, y, eur(due(d)), 3.3, { a: 'e', b: 1 }); y += 7 }
  y += 1; for (const m of mentions(d)) for (const l of wrap(m, 174, 2.9)) { need(6); tx(18, l, 2.9, { c: '#333333' }); y += 4.3 }
  if (d.ty === 'devis') { need(40); y += 5; g.rect(104, y, 88, 32, { w: .25, c: '#9aa3aa' }); y += 5; tx(107, 'Reçu avant l’exécution des travaux, bon pour accord', 2.9, { c: M }); y += 4.3; tx(107, 'Date et signature du client', 2.9, { c: M }) }
  out.forEach((q, i) => { q.line(18, 283, 192, 283, .12, { c: R }); q.text(18, 288, [s.n, s.siret && 'SIRET ' + s.siret].filter(Boolean).join(', '), 2.6, { a: 's', c: M }); q.text(192, 288, `Page ${i + 1} sur ${out.length}`, 2.6, { a: 'e', c: M }) }); return out;
}
const LG = {}; const logoJpg = l => LG[l.src] ||= { url: l.src, w: l.w, h: l.h, b: b64bytes(l.src.split(',')[1]) };
const docSvg = d => pages(d).map(g => `<svg viewBox="0 0 210 297" class="a4" role="img" aria-label="Page du document">${g.svgInner()}</svg>`).join('');
function docPdf(d) { const pdf = new PDF(210, 297); pages(d).forEach(g => { pdf.page(); pdf.put(g) }); return pdf.blob() }
const fileName = d => slug([title(d), d.ty === 'devis' || d.em ? d.no : 'brouillon', cliOf(d).n].filter(Boolean).join(' ')) + '.pdf';
