// Navigation, saisie, actions et démarrage
// ---------- affichage ----------
const route = () => { const h = location.hash.slice(1), m = /^([cdp])-(.+)$/.exec(h); return m ? [m[1], m[2]] : [V[h] && h.length > 1 ? h : 'jour'] };
const go = h => { if (location.hash === h) draw(true); else location.hash = h };
let drawT, down = false, typing = null;
const SY = { ok: 'Synchronisé', envoi: 'Synchronisation…', attente: 'En attente de connexion', plein: 'Espace du compte plein', local: 'Sur cet appareil' };
function draw(top) {
  flush(); const [k, id] = route(), v = V[k](id); if (!v) return location.replace('#jour'); const M = $('#main'), a = document.activeElement, fid = a?.id && (M.contains(a) || a.id === 'q') ? a.id : null, sel = fid && a.selectionStart, y = M.scrollTop, bx = $('#bd')?.scrollLeft;
  const cur = { c: 'chantiers', d: 'papiers', p: 'clients' }[k] || k; $('#nav').innerHTML = Lien.bouton('atl') + NAV.map(n => `<a href="#${n[0]}"${n[0] === cur ? ' aria-current="page"' : ''}>${ic(n[1])}${n[2]}</a>`).join('');
  $('#top').className = v.se ? 'sr' : ''; $('#top').innerHTML = `${v.back ? `<a class="ib i" href="${esc(v.back)}" aria-label="Retour">${ic('g')}</a>` : ''}<div class="t"><h1>${esc(v.h)}</h1></div>${v.se ? `<div class="se">${ic('cherche')}<input class="in" id="q" type="search" placeholder="${esc(v.se)}" aria-label="${esc(v.se)}" value="${esc(U.q)}"></div>` : ''}<span id="sync" class="${Store.state}">${SY[Store.state]}</span>${v.act || ''}`;
  const D = $$('details', M).map(d => d.open); M.innerHTML = v.b; if (!top) $$('details', M).forEach((d, i) => d.open = !!D[i]); fill(M); if (k === 'c') lireAtelier(id); M.scrollTop = top ? 0 : y; if (!top && bx) $('#bd') && ($('#bd').scrollLeft = bx);
  const tr = $('#trk .c'); if (tr) $('#trk').scrollLeft = tr.offsetLeft - 60;
  if (fid) { const n = document.getElementById(fid); if (n) { n.focus({ preventScroll: true }); try { if (sel != null) n.setSelectionRange(sel, sel) } catch { } } }
}
const later = () => { clearTimeout(drawT); drawT = setTimeout(() => down ? later() : draw(), 70) };      // jamais entre l'appui et le relâchement d'un bouton
addEventListener('pointerdown', () => down = true, true); for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => setTimeout(() => down = false, 60), true);
async function fill(r) { for (const i of $$('img[data-ph]', r)) { const p = Store.get('ph', i.dataset.ph); if (p) Store.url(p).then(u => { if (u) i.src = u }) } }
addEventListener('hashchange', () => { U.q = ''; if ($('#dlg').open) $('#dlg').close(); draw(true) });

let undoF; const say = (m, undo) => { const t = $('#toast'); $('#tm').textContent = m; undoF = undo; $('#tu').hidden = !undo; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), undo ? 7000 : 3200) };
toast = (m, ms = 3200) => { say(m); clearTimeout(toastT); toastT = setTimeout(() => $('#toast').classList.remove('on'), ms) };
$('#tu').onclick = () => { undoF?.(); undoF = null; $('#toast').classList.remove('on'); draw() };

// ---------- saisie : chaque champ s'enregistre tout seul ----------
const read = (k, id) => k === 'rg' ? soc() : Store.get(k, id);
function commit(e) {
  const m = /^(\w+):([^:]+):(.+)$/.exec(e.dataset.f || ''); if (!m) return; const [, k, id, p] = m, cur = read(k, id); if (!cur) return; if (k === 'dc' && locked(cur)) return;
  let v = e.dataset.t === 'b' ? e.checked : e.value; if (e.dataset.t === 'n' || e.dataset.t === 'nn') { v = num(v, 0); if (['rem', 'ac'].includes(p)) v = clamp(v, 0, 100) } if (e.type === 'date' && v && !/^\d{4}-\d\d-\d\d$/.test(v)) return;
  if ((G(cur, p) ?? '') === v) return; const o = clone(cur), a = p.split('.'), l = a.pop(); const t = a.reduce((x, y) => x?.[y], o); if (!t) return; t[l] = v;
  if (k === 'rg' && p === 'dern') o.dernY = new Date().getFullYear(); if (k === 'dc' && p === 'ch' && v && !o.cl) o.cl = Store.get('ch', v)?.cl || ''; Store.put(k, o); return true;
}
function flush() { clearTimeout(typing); typing = null; const a = document.activeElement; if (a?.dataset?.f) commit(a) }
document.addEventListener('input', e => { if (e.target.id === 'q') { U.q = e.target.value; clearTimeout(drawT); drawT = setTimeout(draw, 200) } else if (e.target.dataset.f && e.target.type !== 'date') { clearTimeout(typing); typing = setTimeout(() => commit(e.target), 700) } });
document.addEventListener('change', e => { if (!e.target.dataset.f) return; clearTimeout(typing); commit(e.target); later() });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches?.('.tk .t') && e.target.value) { const [, id] = e.target.dataset.f.split(':'); flush(); A.add(`ch:${id}:tk`) } });

// ---------- actions ----------
const edit = (k, id, f) => { const o = clone(read(k, id)); f(o); return Store.put(k, o) }, log = (id, x) => { if (Store.get('ch', id)) edit('ch', id, c => (c.log ||= []).push({ t: Date.now(), x })) };
const newCh = (o = {}) => Store.put('ch', { id: uid(), t0: Date.now(), n: '', cl: '', ad: '', st: 'contact', deb: '', fin: '', note: '', tk: [], dp: [], hr: [], log: [{ t: Date.now(), x: 'Chantier créé' }], ...o });
const newCl = (o = {}) => Store.put('cl', { id: uid(), n: '', a: '', tel: '', em: '', pro: false, siren: '', tvai: '', note: '', ...o });
const focusOn = id => setTimeout(() => document.getElementById(id)?.focus(), 90);
const pushSt = (id, st) => { const c = Store.get('ch', id), i = s => ET.findIndex(e => e[0] === s); if (c && i(st) > i(c.st)) edit('ch', id, c => c.st = st) };
function drop(k, id, msg) { const o = clone(Store.get(k, id)); Store.del(k, id); say(msg, () => Store.put(k, o)) }
const busyA = new Set();
const A = {
  newch(d) { const c = newCh({ cl: d || '' }); go('#c-' + c.id); focusOn(`ch:${c.id}:n`) },
  newcl(d) { const c = newCl(); if (d) edit('ch', d, x => x.cl = c.id); go('#p-' + c.id); focusOn(`cl:${c.id}:n`) },
  newrv(d = '') { const [ch, day] = d.split(':'), c = Store.get('ch', ch); const r = Store.put('rv', { id: uid(), d: day || (route()[0] === 'agenda' ? U.sel : iso()), h: '09:00', k: 'visite', n: '', ch: c ? ch : '', cl: c?.cl || '', ad: c?.ad || Store.get('cl', c?.cl)?.a || '', note: '' }); draw(); A.rv(r.id) },
  rv(id) {
    const r = Store.get('rv', id), f = (p, l, x) => F('rv', r, p, l, x); if (!r) return; const d = dialog('Rendez-vous', `<div class="g2">${f('d', 'Jour', { ty: 'date' })}${f('h', 'Heure', { ty: 'time' })}${f('k', 'Type', { op: Object.entries(RT) })}${f('n', 'Titre', { ph: 'Facultatif' })}${f('ch', 'Chantier', { op: chOp(r.ch) })}${f('cl', 'Client', { op: clOp() })}${f('ad', 'Lieu', { w: 1 })}${f('note', 'Notes', { w: 1, ml: 2 })}</div><footer>${B('delrv', 'Supprimer', 'suppr', 'dan', id)}${B('ics', 'Fichier agenda', 'dl', '', id)}<button class="b pri" data-close>Terminé</button></footer>`); d.addEventListener('close', () => { flush(); draw() });
  },
  delrv(id) { $('#dlg').close(); drop('rv', id, 'Rendez-vous supprimé.'); draw() },
  ics(id) { flush(); const r = Store.get('rv', id), t = s => String(s || '').replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n'), D = r.d.replace(/-/g, ''), z = r.h && `T${r.h.replace(':', '')}00`, e = r.h && new Date(dt(r.d).getTime() + (+r.h.slice(0, 2) + 1) * 36e5 + +r.h.slice(3) * 6e4); saveFile('rendez-vous-' + r.d + '.ics', new Blob([['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Suivi de chantier//FR', 'BEGIN:VEVENT', 'UID:' + r.id + '@suivi', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''), r.h ? 'DTSTART:' + D + z : 'DTSTART;VALUE=DATE:' + D, r.h ? `DTEND:${iso(e).replace(/-/g, '')}T${p2(e.getHours())}${p2(e.getMinutes())}00` : '', 'SUMMARY:' + t([r.n || RT[r.k], clN(r.cl)].filter(Boolean).join(', ')), r.ad ? 'LOCATION:' + t(r.ad) : '', r.note ? 'DESCRIPTION:' + t(r.note) : '', 'END:VEVENT', 'END:VCALENDAR'].filter(Boolean).join('\r\n') + '\r\n'], { type: 'text/calendar' })) },
  step(d) { const [id, st] = d.split(':'), was = Store.get('ch', id).st; if (was === st) return; edit('ch', id, c => { c.st = st; c.perdu = false; (c.log ||= []).push({ t: Date.now(), x: 'Étape : ' + ET.find(e => e[0] === st)[1] }) }); draw(); say('Étape : ' + ET.find(e => e[0] === st)[1] + '.', () => edit('ch', id, c => { c.st = was; c.log.pop() })) },
  lost(id) { edit('ch', id, c => c.perdu = !c.perdu); draw() }, lostv() { U.perdu = !U.perdu; draw(true) },
  delch(id) { const n = phs(id).length, k = docs(d => d.ch === id).length; confirmBox('Supprimer ce chantier ?', `Le chantier, ses rendez-vous${n ? ` et ses ${n} photos` : ''} seront supprimés pour de bon.${k ? ' Ses devis et factures sont conservés.' : ''}`, 'Supprimer', () => { phs(id).forEach(p => { Store.del('ph', p.id); Store.dropImage(p) }); Store.all('rv').filter(r => r.ch === id).forEach(r => Store.del('rv', r.id)); Store.del('ch', id); go('#chantiers') }) },
  delcl(id) { if (docs(d => d.cl === id && !locked(d)).length || Store.all('ch').some(c => c.cl === id)) return toast('Ce client a encore un chantier ou un document en cours. Changez-les de client avant de le supprimer.', 6000); drop('cl', id, 'Client supprimé.'); go('#clients') },
  add(d) { const [k, id, p] = d.split(':'); let j; edit(k, id, o => { j = (o[p] ||= []).push(p === 'tk' ? { id: uid(), n: '', d: '', ok: false } : { id: uid(), d: iso(), n: '', m: 0 }) - 1 }); draw(); focusOn(`${k}:${id}:${p}.${j}.n`) },
  rm(d) { const [k, id, p, j] = d.split(':'); let x; edit(k, id, o => x = o[p].splice(+j, 1)[0]); draw(); say('Ligne retirée.', () => edit(k, id, o => o[p].splice(+j, 0, x))) },
  tkstd(id) { edit('ch', id, c => c.tk = ['Prendre les cotes', 'Faire valider le plan', 'Commander les panneaux et la quincaillerie', 'Débiter et percer', 'Monter à blanc', 'Finition', 'Poser et régler', 'Réception avec le client'].map(n => ({ id: uid(), n, d: '', ok: false }))); draw() },
  // relevé, dessin et achats
  'x-ouvrir'(d) { const [k, id] = d.split(':'); Lien.A.ouvrir(k, { id }) },
  'x-rel'(id) { const c = Store.get('ch', id), p = Store.get('cl', c.cl); Lien.A.ouvrir('releve', { neuf: { ch: id, client: p?.n || '', tel: p?.tel || '', ad: c.ad || p?.a || '' } }) },
  async 'x-des'(id) { const c = Store.get('ch', id); try { await Lien.A.appel('equerre', 'nouveau', { ch: id, n: c.n || 'Nouveau projet', client: clN(c.cl) }); Lien.A.ouvrir('equerre', { mode: 'meubles' }) } catch (e) { console.error(e); toast('Le dessin n’a pas pu être créé.') } },
  async 'x-versdes'(id) { await Lien.A.ouvrir('releve', { id }); Lien.A.appel('releve', 'envoyer') },
  async 'x-devis'(id) { const ch = route()[1]; try { const o = JSON.parse(await Lien.A.appel('equerre', 'complet', id)); if (!o) throw new Error('absent'); if (!o.devis) return toast('Ce dessin n’a pas encore de meuble à chiffrer.', 5000); await equerre(o.projet, o.devis, ch) } catch (e) { console.error(e); toast('Le devis n’a pas pu être préparé. Vérifiez la connexion.', 5000) } },
  async 'x-achats'(id) { const ch = route()[1]; toast('Calcul des pièces…', 60000); try { const n = await Lien.A.appel('stock', 'ajouter', await Lien.A.appel('equerre', 'projet', id), ch); toast(n ? 'La liste d’achats est prête dans Stock.' : 'Ce dessin n’a pas encore de meuble.', 5000); lireAtelier(ch) } catch (e) { console.error(e); toast('Les achats n’ont pas pu être préparés.', 5000) } },
  async 'x-dep'(id) { const ch = route()[1]; try { const n = depenses(await Lien.A.appel('stock', 'depenses', id), ch); draw(); toast(n ? `${n} dépense${n > 1 ? 's' : ''} à jour dans le chantier.` : 'Aucun prix saisi pour ce projet.', 5000) } catch (e) { console.error(e); toast('Le coût n’a pas pu être lu.') } },
  async 'x-lier'(d) {
    const [k, ch] = d.split(':'), l = (LA[ch]?.[k] || []); let L; try { L = JSON.parse(JSON.stringify(await Lien.A.appel(k, 'libres'))) } catch (e) { console.error(e); return toast('La liste n’a pas pu être lue.') }
    dialog(TA[k][0], `${L.length ? L.sort((a, b) => (b.t || 0) - (a.t || 0)).map(x => `<button class="li" data-i="${esc(x.id)}"><span class="x"><b>${esc(x.n)}</b><small>${esc(x.s || (x.t ? new Date(x.t).toLocaleDateString('fr-FR') : ''))}</small></span></button>`).join('') : '<p>Tout est déjà rangé dans un chantier.</p>'}${l.length ? `<h3 style="margin-top:16px">Retirer de ce chantier</h3>${l.map(x => `<button class="li" data-r="${esc(x.id)}"><span class="x"><b>${esc(x.n)}</b><small>Reste dans son application</small></span></button>`).join('')}` : ''}`, q => q.addEventListener('click', async e => { const b = e.target.closest('[data-i],[data-r]'); if (!b) return; q.close(); try { await Lien.A.appel(k, 'lier', b.dataset.i || b.dataset.r, b.dataset.i ? ch : ''); lireAtelier(ch); toast(b.dataset.i ? 'Rangé dans ce chantier.' : 'Retiré de ce chantier.') } catch (x) { console.error(x); toast('Le lien n’a pas pu être enregistré.') } }));
  },
  // photos
  cam(id) { shotFor = id; $('#fcam').click() }, img(id) { shotFor = id; $('#fimg').click() },
  ph(id) { const p = Store.get('ph', id), L = phs(p.ch), i = L.findIndex(x => x.id === id), f = (a, l, x) => F('ph', p, a, l, x); const d = dialog(`Photo ${i + 1} sur ${L.length}`, `<img class="full" data-ph="${esc(id)}" alt=""><div class="g2" style="margin-top:12px">${f('p', 'Moment', { op: [['', 'Non classée'], ...Object.entries(PHT)] })}${f('n', 'Légende')}</div><footer>${IB('delph', 'suppr', 'Supprimer la photo', id)}${B('cov', 'Mettre en couverture', '', '', id)}<span class="grow"></span>${L[i - 1] ? IB('ph', 'g', 'Précédente', L[i - 1].id) : ''}${L[i + 1] ? IB('ph', 'd', 'Suivante', L[i + 1].id) : ''}</footer>`); d.classList.add('big'); fill(d); d.addEventListener('close', () => { flush(); later() }) },
  delph(id) { const p = clone(Store.get('ph', id)); $('#dlg').close(); Store.del('ph', id); const t = setTimeout(() => Store.dropImage(p), 9000); draw(); say('Photo supprimée.', () => { clearTimeout(t); Store.put('ph', p) }) },
  cov(id) { const p = Store.get('ph', id); edit('ch', p.ch, c => c.cov = id); $('#dlg').close(); toast('Photo de couverture choisie.') },
  // agenda
  mois(n) { const [y, m] = U.cal.split('-').map(Number); U.cal = iso(new Date(y, m - 1 + +n, 1)).slice(0, 7); draw() }, sel(d) { U.sel = d; if (d.slice(0, 7) !== U.cal) U.cal = d.slice(0, 7); draw() }, today() { U.sel = iso(); U.cal = U.sel.slice(0, 7); draw() },
  // devis et factures
  tab(k) { U.tab = k; draw() }, newdv(ch) { const d = newDoc('devis', { ch: ch || '' }); go('#d-' + d.id) }, newfa(ch) { const d = newDoc('facture', { ch: ch || '' }); go('#d-' + d.id) },
  deldc(id) { const d = Store.get('dc', id); if (d.em) return; if (d.ty === 'devis' && linked(d).length) return toast('Ce devis a des factures : il ne peut pas être supprimé.', 5000); const b = d.ch ? '#c-' + d.ch : '#papiers'; drop('dc', id, 'Document supprimé.'); go(b) },
  addli(id) { let n; edit('dc', id, d => { n = d.li.push(line({ t: d.li.at(-1)?.t ?? soc().t })) - 1 }); draw(); focusOn(`dc:${id}:li.${n}.n`) },
  up(d) { const [id, j] = d.split(':'); edit('dc', id, o => o.li.splice(+j - 1, 0, ...o.li.splice(+j, 1))); draw() }, dup(d) { const [id, j] = d.split(':'); edit('dc', id, o => o.li.splice(+j + 1, 0, { ...clone(o.li[+j]), id: uid() })); draw() },
  fav(d) { const [id, j] = d.split(':'), l = Store.get('dc', id).li[+j]; if (!l.n) return toast('Donnez d’abord un nom à la ligne.'); edit('rg', 'soc', s => { s.cat = s.cat.filter(c => c.n !== l.n); s.cat.push({ n: l.n, d: l.d, u: l.u, p: l.p, t: l.t }) }); draw(); toast('« ' + l.n + ' » est dans vos prestations.') },
  cat(id) { dialog('Mes prestations', soc().cat.map((l, j) => `<button class="li" data-a="addcat" data-d="${esc(id)}:${j}"><span class="x"><b>${esc(l.n)}</b><small>${esc(l.d || '')}</small></span><span class="n">${eur(+l.p || 0)}</span></button>`).join('')) },
  addcat(d) { const [id, j] = d.split(':'), l = soc().cat[+j]; edit('dc', id, o => { if (o.li.length === 1 && !o.li[0].n && !o.li[0].p) o.li = []; o.li.push(line(l)) }); $('#dlg').close(); draw() },
  send(id) { const d = Store.get('dc', id), m = missing(d); const f = () => { edit('dc', id, d => { d.st = 'en'; d.env = iso() }); if (d.ch) { pushSt(d.ch, 'devis'); log(d.ch, `Devis ${d.no} envoyé`) } draw(); toast('Devis marqué envoyé. Il reste valable ' + fr(d.val) + ' jours.') }; m.length ? confirmBox('Il manque des informations', `Le devis n’indique pas ${m.join(', ')}.`, 'Marquer envoyé quand même', f) : f() },
  acc(id) { const d = Store.get('dc', id); edit('dc', id, d => { d.st = 'ac'; d.acd = iso(); freeze(d) }); if (d.ch) { pushSt(d.ch, 'fab'); log(d.ch, `Devis ${d.no} accepté`) } draw(); toast('Devis accepté. Vous pouvez facturer l’acompte.') },
  ref(id) { const d = edit('dc', id, d => d.st = 're'); if (d.ch) log(d.ch, `Devis ${d.no} refusé`); draw() },
  reop(id) { const d = Store.get('dc', id); if (linked(d).length) return toast('Ce devis a déjà des factures : faites plutôt un nouveau devis pour les travaux en plus.', 6000); edit('dc', id, d => { d.st = 'en'; d.env ||= iso(); delete d.soc; delete d.cli; delete d.adr }); draw() },
  bill(id) {
    const d = Store.get('dc', id), dr = linked(d).find(x => !x.em); if (dr) { toast('Une facture de ce devis est déjà en brouillon.'); return go('#d-' + dr.id) } const K = linked(d).filter(x => x.em), done = r2(K.reduce((s, x) => s + totals(x).HT, 0)), T = totals(d), r = r2(T.HT - done); if (K.length && r <= 0) return toast('Ce devis est entièrement facturé.');
    dialog('Facturer le devis ' + d.no, `<p style="margin-top:0">${K.length ? `${eur(done)} HT déjà facturés sur ${eur(T.HT)}. Reste ${eur(r)} HT.` : `Montant du devis : ${eur(T.TTC)} TTC.`}</p><div class="li"><span class="x"><b>Acompte</b><small>Un pourcentage du devis, à la commande</small></span><input class="in n" id="pa" style="width:84px" inputmode="decimal" value="${fr(d.ac || 30, 1)}" aria-label="Pourcentage d’acompte"> % <button class="b" data-b="acompte">Créer</button></div><div class="li"><span class="x"><b>Avancement</b><small>Part réalisée depuis le début, moins ce qui est déjà facturé</small></span><input class="in n" id="ps" style="width:84px" inputmode="decimal" value="50" aria-label="Pourcentage réalisé"> % <button class="b" data-b="situation">Créer</button></div><div class="li"><span class="x"><b>${K.length ? 'Solde' : 'Totalité'}</b><small>${K.length ? 'Tout le devis, moins ce qui est déjà facturé' : 'Tout le devis en une facture'}</small></span><span class="n">${eur(r)} HT</span><button class="b pri" data-b="solde">Créer</button></div>`, x => x.addEventListener('click', e => { const b = e.target.closest('[data-b]')?.dataset.b; if (!b) return; const p = clamp(num($(b === 'acompte' ? '#pa' : '#ps').value, 0), 0, 100), s = r2(T.HT * p / 100); if (b === 'acompte' && (p <= 0 || s > r + .01) || b === 'situation' && s <= done) return toast(b === 'acompte' ? 'Cet acompte dépasse ce qui reste à facturer.' : 'Ce pourcentage est déjà facturé.', 5000); x.close(); const f = fromDevis(d, b === 'solde' && !K.length ? 'simple' : b === 'solde' ? 'solde' : b, p); if (b === 'solde' && !K.length) edit('dc', f.id, q => q.li = q.li.filter(l => lht(l) || l.n)); go('#d-' + f.id) }));
  },
  emit(id) {
    const d = Store.get('dc', id), m = missing(d), s = soc(); if (d.ex || Store.get('cl', d.cl)?.ex) return toast('Ceci est l’exemple : une facture d’exemple ne prend pas de vrai numéro.', 5000); if (m.filter(x => x !== 'votre SIRET').length) return dialog('Facture incomplète', `<p>Il manque ${esc(m.join(', '))}. Ces informations sont obligatoires sur une facture.</p><footer><a class="b pri" href="#reglages">Ouvrir les réglages</a></footer>`); if (d.ty === 'facture' && totals(d).TTC <= 0) return toast('Le total de la facture doit être supérieur à zéro.');
    confirmBox('Émettre définitivement ?', `${title(d)} de ${eur(totals(d).TTC)} pour ${cliOf(d).n}, datée d’aujourd’hui. Elle recevra le prochain numéro et ne pourra plus être modifiée ni supprimée.${m.length ? ' Votre SIRET n’est pas renseigné : il est obligatoire si vous facturez comme professionnel.' : ''}`, 'Émettre', async () => {
      if (busyA.has(id)) return; busyA.add(id); toast('Vérification du numéro…', 9000); const ok = await Store.fresh(); busyA.delete(id); if (!ok) { dialog('Connexion nécessaire', window.Natif ? '<p>Une facture s’émet depuis la version en ligne : son numéro doit se suivre sans trou ni doublon entre tous vos appareils. Le brouillon est gardé, et le fichier commun l’y emmène.</p>' : '<p>Le numéro d’une facture doit se suivre sans trou ni doublon entre vos appareils. Reconnectez-vous à Internet puis réessayez. Le brouillon est gardé.</p>'); return }
      const q = Store.get('dc', id); if (!q || q.em) return draw(); const n = edit('dc', id, d => { d.no = nextFact(); d.em = iso(); d.te = Date.now(); if (d.ty === 'facture') d.ech = addD(iso(), +s.ech || 0); freeze(d) }); if (n.ch) log(n.ch, `${title(n)} ${n.no} ${n.ty === 'avoir' ? 'émis' : 'émise'}`); draw(true); toast(`${n.no} ${n.ty === 'avoir' ? 'émis' : 'émise'}.`);
    });
  },
  pay(id) { const d = Store.get('dc', id); dialog('Règlement reçu', `<form><div class="g3"><label class="f">Date<input class="in" id="yd" type="date" value="${iso()}" required></label><label class="f">Montant (€)<input class="in n" id="ym" inputmode="decimal" value="${String(due(d)).replace('.', ',')}"></label><label class="f">Moyen<select class="in" id="yk">${['Virement', 'Chèque', 'Carte', 'Espèces'].map(k => `<option>${k}</option>`).join('')}</select></label></div><footer><button class="b pri">Enregistrer</button></footer></form>`, x => $('form', x).onsubmit = e => { e.preventDefault(); const m = r2(num($('#ym').value, 0)); if (m <= 0) return toast('Indiquez un montant.'); edit('dc', id, d => (d.pay ||= []).push({ id: uid(), d: $('#yd').value || iso(), m, k: $('#yk').value })); if (d.ch) log(d.ch, `${eur(m)} reçus sur ${d.no}`); x.close(); draw() }) },
  rmpay(a) { const [id, j] = a.split(':'); let p; edit('dc', id, d => p = d.pay.splice(+j, 1)[0]); draw(); say('Règlement retiré.', () => edit('dc', id, d => d.pay.splice(+j, 0, p))) },
  avoir(id) { const d = Store.get('dc', id), o = docs(x => x.ty === 'avoir' && x.fa === id); if (o.length) return go('#d-' + o[0].id); const a = toAvoir(d); go('#d-' + a.id); toast('Avoir préparé pour toute la facture. Ajustez les lignes pour un avoir partiel.', 6000) },
  async pdf(id) { const d = Store.get('dc', id); await saveFile(fileName(d), docPdf(d)) },
  voir(id) { dialog('Aperçu', docSvg(Store.get('dc', id))).classList.add('big') },
  msg(id) {
    const d = Store.get('dc', id), c = cliOf(d), s = soc(), T = totals(d), S = `\n\nCordialement,\n${s.n}${s.tel ? '\n' + s.tel : ''}`, ob = d.obj || chOf(d)?.n || 'votre projet', dv = d.ty === 'devis', old = dv ? d.st === 'en' && d.env < iso() : late(d);
    const t = dv ? old ? `Bonjour,\n\nJe reviens vers vous au sujet du devis ${d.no} du ${dfr(d.env)} pour ${ob}, d’un montant de ${eur(T.TTC)}. Avez-vous pu en prendre connaissance ? Je peux l’ajuster si besoin.${S}` : `Bonjour,\n\nVous trouverez ci-joint le devis ${d.no} pour ${ob}, d’un montant de ${eur(T.TTC)}. Il est valable ${fr(d.val)} jours. Pour l’accepter, renvoyez-le daté et signé avec la mention « bon pour accord ».${S}`
      : d.ty === 'avoir' ? `Bonjour,\n\nVous trouverez ci-joint l’avoir ${d.no || ''} pour ${ob}, d’un montant de ${eur(Math.abs(T.TTC))}.${S}` : old ? `Bonjour,\n\nSauf erreur de ma part, la facture ${d.no} du ${dfr(d.em)}, à régler avant le ${dfr(d.ech)}, présente encore un solde de ${eur(due(d))}. Pouvez-vous me dire quand le règlement partira ? S’il est déjà fait, ne tenez pas compte de ce message.${S}` : `Bonjour,\n\nVous trouverez ci-joint la facture ${d.em ? d.no : ''} pour ${ob}, d’un montant de ${eur(T.TTC)}${d.ech ? `, à régler avant le ${dfr(d.ech)}` : ''}.${S}`;
    const su = `${title(d)} ${dv || d.em ? d.no : ''}, ${ob}`; dialog(old ? 'Message de relance' : 'Message au client', `<p class="mut sm" style="margin-top:0">${c.em ? 'Pour ' + esc(c.em) + '. ' : ''}Enregistrez d’abord le PDF, puis joignez-le vous-même au message.</p><textarea class="in" id="mt" rows="11" aria-label="Message">${esc(t)}</textarea><footer>${B('pdf', 'PDF', 'dl', '', id)}<button class="b" id="mc">${ic('copie')}Copier</button><a class="b pri" id="mm" href="#">Ouvrir ma messagerie</a></footer>`, x => { const u = () => $('#mm').href = `mailto:${encodeURIComponent(c.em || '').replace('%40', '@')}?subject=${encodeURIComponent(su)}&body=${encodeURIComponent($('#mt').value)}`; u(); $('#mt').oninput = u; $('#mc').onclick = () => navigator.clipboard.writeText($('#mt').value).then(() => toast('Message copié.'), () => { $('#mt').select(); toast('Copie refusée : sélectionnez le texte et copiez-le.') }) });
  },
  csv() { const n = v => String(r2(v)).replace('.', ','), q = s => `"${String(s ?? '').replace(/^([=+@-])/, "'$1").replace(/"/g, '""')}"`; const R = [['Numéro', 'Type', 'Date', 'Échéance', 'Client', 'Objet', 'Total HT', 'TVA', 'Total TTC', 'Réglé', 'Reste', 'Dates et moyens de règlement'].join(';')]; docs(d => d.ty !== 'devis' && d.em).sort((a, b) => a.no.localeCompare(b.no)).forEach(d => { const T = totals(d); R.push([q(d.no), q(title(d)), dfr(d.em), dfr(d.ech), q(cliOf(d).n), q(d.obj || chOf(d)?.n), n(T.HT), n(T.T), n(T.TTC), n(paid(d)), n(due(d)), q((d.pay || []).map(p => `${dfr(p.d)} ${p.k} ${n(p.m)}`).join(', '))].join(';')) }); saveFile('factures-' + iso() + '.csv', new Blob(['\ufeff' + R.join('\r\n')], { type: 'text/csv' })) },
  // réglages et fichiers
  logo() { $('#flogo').click() }, nologo() { edit('rg', 'soc', s => { delete s.logo }); draw() }, open() { $('#fprj').click() },
  async save() { toast('Préparation de la sauvegarde…', 60000); const o = { suivi: 1, fiches: {}, images: {} }; KINDS.forEach(k => o.fiches[k] = Store.all(k)); for (const p of o.fiches.ph) { const b = await Store.image(p.id); if (b) o.images[p.id] = bytesB64(new Uint8Array(await b.arrayBuffer())) } $('#toast').classList.remove('on'); await saveFile('suivi-de-chantier-' + iso() + '.json', new Blob([JSON.stringify(o)], { type: 'application/json' })) },
  demo() { demo(); go('#jour'); draw(true) }, nodemo() { for (const k of ['ph', 'rv', 'dc', 'ch', 'cl']) Store.all(k).filter(o => o.ex && !o.em).forEach(o => Store.del(k, o.id)); go('#jour'); toast('Exemple supprimé.') }
};
const freeze = d => { const { cat, ...s } = soc(); d.soc = s; d.cli = clone(Store.get('cl', d.cl) || { n: '' }); d.adr = chOf(d)?.ad || ''; if (!d.obj) d.obj = chOf(d)?.n || '' };
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && A[b.dataset.a]) { flush(); A[b.dataset.a](b.dataset.d) } });

// ---------- images et fichiers reçus ----------
let shotFor = '';
async function shrink(file, max = 1800, q = .84, png) { const b = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(1, max / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height); return { c, blob: await new Promise(r => c.toBlob(r, 'image/jpeg', q)) } }
async function addPhoto(blob, ch, o = {}) { const s = await shrink(blob), id = o.id || uid(); await Store.putImage(id, s.blob); return Store.put('ph', { id, ch, w: s.c.width, h: s.c.height, t: Date.now(), n: '', p: '', ...o, id }) }
for (const f of ['#fcam', '#fimg']) $(f).onchange = async e => { const L = [...e.target.files], ch = shotFor; e.target.value = ''; let bad = 0; const c = Store.get('ch', ch), P = { fab: 'pendant', pose: 'pendant', fini: 'apres' }[c?.st] || 'avant'; for (const x of L) try { await addPhoto(x, ch, { p: P }); later() } catch { bad++ } draw(); if (bad) toast(bad > 1 ? `${bad} images n’ont pas pu être lues.` : 'Cette image n’a pas pu être lue.', 5000) };
$('#flogo').onchange = async e => { const x = e.target.files[0]; e.target.value = ''; if (x) try { const { c } = await shrink(x, 420); edit('rg', 'soc', s => s.logo = { src: c.toDataURL('image/jpeg', .85), w: c.width, h: c.height }); draw() } catch { toast('Cette image n’a pas pu être lue.') } };
$('#fprj').onchange = async e => { const x = e.target.files[0]; e.target.value = ''; if (x) try { await receive(JSON.parse(await x.text())) } catch (r) { console.error(r); toast('Ce fichier n’est ni un projet Équerre, ni une sauvegarde.', 5000) } };
const S = (v, n = 300) => typeof v === 'string' ? v.slice(0, n) : '', okId = i => typeof i === 'string' && /^[\w-]{3,60}$/.test(i);
async function receive(o) {
  if (o.suivi && o.fiches) return restore(o); if (o.suivi && Array.isArray(o.depenses)) return spend(o.depenses); if (!o.equerre) throw new Error('format');
  const L = (o.projets || [o.projet]).filter(p => p && okId(p.id) && p.id !== 'biblio-perso'); if (!L.length) throw new Error('vide'); if (L.length === 1) return equerre(L[0], o.devis);
  dialog('Quel projet ouvrir ?', L.map((p, i) => `<button class="li" data-i="${i}"><span class="x"><b>${esc(S(p.name) || 'Projet')}</b><small>${esc(S(p.client))}</small></span></button>`).join(''), d => d.addEventListener('click', e => { const i = e.target.closest('[data-i]')?.dataset.i; if (i != null) { d.close(); equerre(L[+i]) } }));
}
async function equerre(p, q, ch) {                                                    // projet Équerre ou relevé -> chantier, client, photos et devis
  toast('Ouverture du projet…', 60000); const nom = S(p.name) || 'Projet Équerre', cn = S(p.client).trim(), adr = S(q?.adresse || p.quote?.cl, 400); let c = Store.get('ch', ch || p.ch) || Store.all('ch').find(x => x.eq === p.id), cl = cn && Store.all('cl').find(x => norm(x.n) === norm(cn)); const neuf = !c;
  if (cn && !cl) cl = newCl({ n: cn, a: adr }); if (!c) c = newCh({ n: nom, eq: p.id, cl: cl?.id || '', st: 'releve' }); else if (!c.cl && cl) c = edit('ch', c.id, x => x.cl = cl.id);
  const cap = new Map((p.rep?.caps || []).map(x => [x.i, S(x.n)])); let nph = 0; for (const [k, g] of Object.entries(p.imgs || {}).slice(0, 80)) { const id = 'e' + slug(p.id + '-' + k).slice(0, 56); if (!/^data:image\/(jpeg|png|webp);base64,/.test(g?.src || '') || Store.get('ph', id)) continue; try { await addPhoto(new Blob([b64bytes(g.src.split(',')[1])]), c.id, { id, n: cap.get(k) || '', p: cap.has(k) ? 'plan' : 'avant' }); nph++ } catch { } }
  const N = v => Number.isFinite(+v) ? +v : 0, s = soc(), t = q && TVA.includes(+q.tva) ? +q.tva : s.t; let li = [], mq = 0;
  if (Array.isArray(q?.lignes)) { li = q.lignes.slice(0, 200).map(l => { const n = Math.max(1, N(l.q)), u = r2(N(l.ht) / n), ex = r2(u * n) === r2(N(l.ht)); return line({ n: S(l.n), d: [S(l.d, 600), !ex && `Quantité : ${n}`].filter(Boolean).join('\n'), q: ex ? n : 1, p: ex ? u : r2(N(l.ht)), t }) }); mq = Math.max(0, N(q.prixManquants)) }
  else if (Array.isArray(p.furn)) { li = p.furn.slice(0, 100).map(f => line({ n: S(f.name) || 'Meuble', d: [f.W, f.H, f.D].every(v => N(v) > 0) ? `Fabrication sur mesure. ${fr(f.W)} × ${fr(f.H)} × ${fr(f.D)} mm` : 'Fabrication sur mesure', q: Math.max(1, N(f.q)), t })); if (li.length) (p.quote?.li || []).forEach(x => x.p && li.push(line({ n: S(x.n), p: N(x.p), t }))) }
  let dv = null; if (li.length) { const o = docs(d => d.ch === c.id && d.ty === 'devis' && d.eq === p.id && d.st === 'br')[0], has = docs(d => d.ch === c.id && d.ty === 'devis' && d.eq === p.id).length; const x = { li, mq, ...(q ? { ac: clamp(N(q.ac), 0, 100), val: N(q.val) || s.val, note: S(q.note, 1000) } : {}) }; if (o) dv = Object.assign({}, o, x), Store.put('dc', dv); else if (!has || neuf) dv = newDoc('devis', { ch: c.id, cl: c.cl, obj: nom, eq: p.id, ...x }); else dv = newDoc('devis', { ch: c.id, cl: c.cl, obj: nom, eq: p.id, ...x }) }
  log(c.id, neuf ? 'Créé depuis Équerre' : 'Mis à jour depuis Équerre'); go('#c-' + c.id); toast([neuf ? 'Chantier créé' : 'Chantier mis à jour', nph && `${nph} photo${nph > 1 ? 's' : ''}`, dv && `devis ${dv.no} en brouillon`].filter(Boolean).join(', ') + '.', 6000);
}
// dépenses venues de Stock, rangées d'après le chantier ; une même dépense est remplacée, jamais comptée deux fois
function depenses(L, id) { let n = 0; for (const x of L) if (x?.id && Number.isFinite(+x.m)) { edit('ch', id, c => { const v = { id: S(x.id), d: /^\d{4}-\d\d-\d\d$/.test(x.d) ? x.d : iso(), n: S(x.n), m: r2(+x.m) }, i = (c.dp ||= []).findIndex(e => e.id === v.id); i < 0 ? c.dp.push(v) : c.dp[i] = v }); n++ } return n }
function spend(L) {
  let n = 0, no = new Set(); for (const x of L.slice(0, 2000)) { if (typeof x?.id !== 'string' || !x.id || x.id.length > 300 || !Number.isFinite(+x.m)) continue; const c = Store.get('ch', x.ch) || Store.all('ch').find(c => norm(c.n) === norm(x.chantier) && c.n); if (!c) { no.add(S(x.chantier) || 'sans nom'); continue } edit('ch', c.id, c => { const v = { id: x.id, d: /^\d{4}-\d\d-\d\d$/.test(x.d) ? x.d : iso(), n: S(x.n), m: r2(+x.m) }, i = (c.dp ||= []).findIndex(e => e.id === x.id); i < 0 ? c.dp.push(v) : c.dp[i] = v }); n++ }
  draw(); dialog('Dépenses reçues', `<p>${n} dépense${n > 1 ? 's' : ''} ajoutée${n > 1 ? 's' : ''} ou mise${n > 1 ? 's' : ''} à jour.</p>${no.size ? `<p>Aucun chantier ne porte ces noms : ${esc([...no].join(', '))}. Créez-les ou renommez-les, puis rouvrez le fichier.</p>` : ''}`);
}
function restore(o) {
  const n = KINDS.reduce((s, k) => s + (o.fiches[k]?.length || 0), 0); confirmBox('Reprendre cette sauvegarde ?', `${n} fiches. Celles qui existent déjà ici sont remplacées par la version du fichier, sauf les factures émises.`, 'Reprendre', async () => {
    for (const [id, b] of Object.entries(o.images || {})) if (okId(id) && !await Store.image(id)) try { await Store.putImage(id, new Blob([b64bytes(b)], { type: 'image/jpeg' })) } catch { }
    for (const k of KINDS) for (const v of o.fiches[k] || []) { if (!okId(v?.id) || k === 'dc' && (!Array.isArray(v.li) || Store.get('dc', v.id)?.em)) continue; Store.put(k, v) } draw(true); toast('Sauvegarde reprise.');
  });
}

// ---------- exemple, seulement à la demande ----------
function demo() {
  const T = iso(), ex = 1, c = newCl({ ex, n: 'Camille Exemple', a: '12 rue des Essais\n69000 Lyon', tel: '01 55 55 01 55' }), c2 = newCl({ ex, n: 'Atelier Démonstration', a: '3 place du Modèle\n69000 Lyon', pro: true });
  const a = newCh({ ex, n: 'Bibliothèque du salon', cl: c.id, st: 'fab', note: 'Mur du fond pas droit : prévoir des tasseaux de compensation.', tk: [['Prendre les cotes', 1], ['Faire valider le plan', 1], ['Débiter et percer', 0, addD(T, 1)], ['Finition', 0], ['Poser et régler', 0]].map(([n, ok, d]) => ({ id: uid(), n, ok: !!ok, d: d || '' })), dp: [{ id: uid(), d: addD(T, -4), n: 'Panneaux chêne', m: 412.5 }], hr: [{ id: uid(), d: addD(T, -2), n: 'Plans et débit', m: 6 }] }), b = newCh({ ex, n: 'Dressing sous pente', cl: c.id, st: 'devis' }), d = newCh({ ex, n: 'Comptoir d’accueil', cl: c2.id, st: 'contact' });
  newDoc('devis', { ex, ch: a.id, no: 'EXEMPLE-1', obj: 'Bibliothèque du salon', st: 'ac', env: addD(T, -20), li: [line({ n: 'Bibliothèque sur mesure', d: 'Chêne plaqué, 2 400 × 2 500 × 320 mm, 5 colonnes', p: 2150 }), line({ n: 'Livraison et pose', u: 'forfait', p: 380 })] }); newDoc('devis', { ex, ch: b.id, no: 'EXEMPLE-2', obj: 'Dressing sous pente', st: 'en', env: addD(T, -9), li: [line({ n: 'Dressing sur mesure', d: 'Mélaminé blanc, façades coulissantes', p: 1890 })] });
  Store.put('rv', { ex, id: uid(), d: addD(T, 1), h: '09:30', k: 'visite', n: '', ch: d.id, cl: c2.id, ad: '3 place du Modèle, Lyon', note: '' }); Store.put('rv', { ex, id: uid(), d: addD(T, 8), h: '08:00', k: 'pose', n: '', ch: a.id, cl: c.id, ad: '12 rue des Essais, Lyon', note: '' });
  toast('Exemple chargé. Vous pourrez le supprimer dans Réglages.', 6000);
}

// ---------- lien avec les autres applis ----------
const Atl = window.Atl = (() => {
  let ok; const pret = new Promise(r => ok = r);
  return {
    pret, depart: () => ok(), depenses: (t, ch) => { const n = Store.get('ch', ch) ? depenses(JSON.parse(t), ch) : 0; later(); return n }, aller(c) { if (c?.ch && Store.get('ch', c.ch)) go('#c-' + c.ch); if (route()[0] === 'c') lireAtelier(route()[1]) },
    chantiers: () => JSON.stringify(Store.all('ch').filter(c => !c.perdu).sort((a, b) => (b.t0 || 0) - (a.t0 || 0)).map(c => { const p = Store.get('cl', c.cl); return { id: c.id, n: chN(c), client: p?.n || '', ad: c.ad || p?.a || '', tel: p?.tel || '' } })),
    nouveau({ n, client, ad, tel }) { let p = client && Store.all('cl').find(x => norm(x.n) === norm(client)); if (client && !p) p = newCl({ n: client, a: ad || '', tel: tel || '' }); const c = newCh({ n: n || client || '', cl: p?.id || '', ad: ad || '', st: 'releve' }); later(); return c.id },
    change() { clearTimeout(this.t); this.t = setTimeout(() => { if (route()[0] === 'c') lireAtelier(route()[1]) }, 400) },
    async fichier(txt) { await receive(JSON.parse(txt)) },
    index() { flush(); const o = {}; for (const r of Store.fiches()) o[r.k + '/' + r.id] = r.u; return o },
    async sortir() { flush(); const L = []; for (const r of Store.fiches()) { const { k, id, u, v, x } = r, b = k === 'ph' && !x && await Store.photo(v); L.push({ k, id, u, ...(x ? { x: true } : { v }), ...(b ? { b: bytesB64(new Uint8Array(await b.arrayBuffer())) } : {}) }) } return L },
    async entrer(L) {
      flush(); const c = { neuf: 0, maj: 0, copie: 0 }; for (const m of L) { if (!KINDS.includes(m?.k) || !okId(m.id) || !(+m.u > 0) || !m.x && (!m.v || m.v.id !== m.id || m.k === 'dc' && !Array.isArray(m.v.li))) continue; if (m.b && !await Store.image(m.id)) await Store.putImage(m.id, new Blob([b64bytes(m.b)], { type: 'image/jpeg' })); const { b, ...f } = m, n = Store.entrer(m.k, m.id, { u: +m.u, ...(m.x ? { x: true } : { v: f.v }) }); if (m.k === 'ch' && n) c[n > 1 ? 'maj' : 'neuf']++ }
      Store.envoyer(); later(); return c;
    }
  };
})();
// touche Retour d'Android : ferme la fenêtre, revient à la liste, puis à l'accueil
window.retour = () => { if ($('#dlg').open) { $('#dlg').close(); return true } const [k, id] = route(), b = V[k](id)?.back; if (b) { go(b); return true } if (k !== 'jour') { go('#jour'); return true } return false };
// ---------- démarrage ----------
Store.onState = s => { const e = $('#sync'); if (e) { e.textContent = SY[s]; e.className = s } };
Store.onChange = () => { if ($('#dlg').open) return $('#dlg').addEventListener('close', later, { once: true }); later() };
addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush() });
async function boot(d = {}) {
  await Store.start(); Atl.depart(); if (d.h && !location.hash) location.replace(d.h); draw(true);
  if (Lien.claude?.use) { const use = n => Lien.claude.use(n).catch(() => null); use('downloads').then(x => CAP.downloads = x); CAP.assets = null; const [db, user, as] = await Promise.all([use('db'), use('user'), Promise.race([use('assets'), new Promise(r => setTimeout(r, 8000, null))])]); CAP.db = db; CAP.assets = as; const me = user && await user.id().catch(() => null); if (db && me) await Store.connect(me) }
}
Lien.claude?.hot?.snapshot?.(() => { flush(); return { h: location.hash } });
Lien.claude?.hot?.ready ? Lien.claude.hot.ready(boot) : boot(Lien.claude?.hot?.data ?? {});
