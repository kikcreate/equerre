// Attendre et voir : barre d'avancement avec la durée estimée (Att), pages à regarder et à agrandir avant d'enregistrer (Voir)
IC.moins = 'M5 12h14'; IC.agrandir = 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5';
const Att = (() => {
  const STOP = Symbol('arrêt'), KEY = 'eq-att', mem = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') } catch { return {} } };
  // durées mesurées sur cet appareil, par sorte de travail et par unité (étape, planche, projet) : la prochaine estimation s'en sert dès le départ
  const note = (k, ms) => { const m = mem(); m[k] = Math.round(m[k] ? m[k] * .4 + ms * .6 : ms); try { localStorage.setItem(KEY, JSON.stringify(m)) } catch { } };
  // laisse l'écran se redessiner avant un calcul qui bloque ; le minuteur sert quand la page est en arrière-plan
  const souffle = () => new Promise(r => { let ok = 0; const f = () => ok++ || setTimeout(r, 0); requestAnimationFrame(f); setTimeout(f, 90) });
  const duree = ms => { const s = ms / 1000; return s < 4 ? 'Encore quelques secondes' : s < 60 ? `Encore ${Math.ceil(s / 5) * 5} s environ` : s < 3300 ? `Encore ${Math.round(s / 60) || 1} min environ` : 'Encore une heure ou plus' };
  let cur = null;
  // run('Notice de montage', { k: 'notice', u: nombre d'unités prévu }, async pas => { await pas('Étape 1', 0, 12); … }) ; rend undefined si la personne arrête
  async function run(t, { k, u = 1, stop = true }, fn) {
    if (cur) return toast('Un document est déjà en préparation.'); const d = document.createElement('dialog'); d.id = 'att'; d.setAttribute('aria-labelledby', 'att-t');
    d.innerHTML = `<h2 id="att-t">${esc(t)}</h2><p class="att-l">Préparation</p><div class="att-b" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i></div><p class="att-r" aria-live="off"></p>${stop ? '<button class="b" data-stop>Arrêter</button>' : ''}`; document.body.append(d);
    const me = cur = { off: false }, t0 = performance.now(), bar = $('i', d), T0 = mem()[k] ? mem()[k] * u : 0; let T = T0, f = 0, tic = 0, n_ = 0; const go = () => performance.now() - t0;
    const rest = () => { const e = go(), r = T - e; $('.att-r', d).textContent = !T ? 'Calcul de la durée…' : r > 400 ? duree(r) : 'C’est presque fini' };
    const halt = () => { if (!stop || me.off) return; me.off = true; $('.att-l', d).textContent = 'Arrêt en cours'; const b = $('[data-stop]', d); if (b) b.disabled = true };
    d.addEventListener('cancel', e => { e.preventDefault(); halt() }); d.addEventListener('click', e => e.target.closest('[data-stop]') && halt()); $('#toast').classList.remove('on'); d.showModal(); d.classList.toggle('sans', !T0); rest(); tic = setInterval(rest, 1000); if (T0) { bar.style.transitionDuration = T0 + 'ms'; bar.getBoundingClientRect(); bar.style.transform = 'scaleX(.92)' }
    // i sur n : l'étape qui commence ; la barre avance pendant qu'elle se calcule
    const pas = async (l, i, n) => {
      if (me.off) throw STOP; $('.att-l', d).textContent = l; if (n) { n_ = n; f = clamp(i / n, 0, 1); const e = go(), vu = f > 0 ? e / f : 0; if (vu) T = T0 ? T0 * (1 - f) + vu * f : vu; const nx = clamp((i + 1) / n, 0, 1); d.classList.remove('sans'); bar.style.transitionDuration = '0ms'; bar.style.transform = `scaleX(${f})`; bar.getBoundingClientRect(); bar.style.transitionDuration = Math.round(T ? T / n : 1500) + 'ms'; bar.style.transform = `scaleX(${f + (nx - f) * .95})`; $('.att-b', d).setAttribute('aria-valuenow', Math.round(f * 100)) } rest(); await souffle(); if (me.off) throw STOP;
    };
    try { await souffle(); const r = await fn(pas); note(k, go() / (n_ && u > 1 ? u : 1)); return r } catch (e) { if (e !== STOP) throw e; toast('Préparation arrêtée.') } finally { clearInterval(tic); cur = null; d.close(); d.remove() }
  }
  // les attentes plus courtes : un message affiché longtemps reçoit lui aussi une barre, et sa durée est apprise de la même façon
  const base = toast; let lg = null; const fini = () => { if (!lg) return; const ms = performance.now() - lg.t; clearInterval(lg.i); if (ms > 700 && ms < lg.m * .95) note(lg.k, ms); lg = null };
  toast = function (m, ms = 3200, act) {
    const long = ms >= 20000 && m, t = $('#toast'); if (!long) { fini(); t.classList.remove('lg'); return base(m, ms, act) }
    const k = 't:' + String(m).replace(/[\d…«»]+.*$/, '').trim().slice(0, 40), T = mem()[k]; if (lg && lg.k !== k) fini(); base(m, ms, act); t.classList.add('lg'); const b = document.createElement('span'); b.className = 'att-m' + (T ? '' : ' sans'); b.innerHTML = '<i></i>'; const s = document.createElement('small'); t.append(s, b); if (!lg) lg = { k, m: ms, t: performance.now() }; clearInterval(lg.i);
    const dit = () => { const r = T - (performance.now() - (lg?.t || 0)); s.textContent = !T ? 'Un instant' : r > 400 ? duree(r) : 'C’est presque fini' }; dit(); lg.i = setInterval(dit, 1000); if (T) { b.firstChild.style.animationDuration = T + 'ms'; b.firstChild.style.animationDelay = lg.t - performance.now() + 'ms' }
  };
  new MutationObserver(() => { if (lg && !$('#toast').classList.contains('on')) fini() }).observe($('#toast'), { attributes: true, attributeFilter: ['class'] });
  return { run, souffle, duree, get on() { return !!cur } };
})();

// Un PDF garde la trace de ce qu'il contient : ses pages se redessinent à l'écran, en vectoriel
{ const put = PDF.prototype.put, blob = PDF.prototype.blob, page = PDF.prototype.page;
  PDF.prototype.page = function () { (this.vu ||= []).push([]); return page.call(this) };
  PDF.prototype.put = function (d, ox = 0, oy = 0, S = d.S) { this.vu?.at(-1)?.push([d, ox, oy, S]); return put.call(this, d, ox, oy, S) };
  PDF.prototype.svg = function (i) { return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${this.W} ${this.H}">${this.vu[i].map(([d, x, y, S]) => `<g transform="translate(${+x.toFixed(3)} ${+y.toFixed(3)}) scale(${1 / S})">${d.svgInner()}</g>`).join('')}</svg>` };
  PDF.prototype.blob = function () { return Object.assign(blob.call(this), { pdf: this }) } }

const Voir = (() => {
  // lecteur de pages dans un élément : pincer, molette, double toucher, boutons ; glisser déplace la page agrandie, ou tourne la page
  // D : { n, W, H, svg(i), titles }
  function lecteur(el, D) {
    const MAX = 12; let at = 0, z = 1, zc = 1, x = 0, y = 0, raf = 0, idle = 0; el.classList.add('vz');
    el.innerHTML = `<div class="vz-s" tabindex="0" role="group" aria-label="Page à agrandir : pincez, ou touchez deux fois"><div class="vz-p"></div></div><div class="vz-b"><div class="row"><button class="b" data-vz="-1" aria-label="Page précédente">${ic('prec')}</button><select class="in vz-t" aria-label="Page">${Array.from({ length: D.n }, (_, i) => `<option value="${i}">${i + 1} / ${D.n}${D.titles?.[i] ? '  ' + esc(D.titles[i]) : ''}</option>`).join('')}</select><button class="b" data-vz="1" aria-label="Page suivante">${ic('suiv')}</button></div><div class="row"><button class="b" data-vz="out" aria-label="Réduire">${ic('moins')}</button><button class="b vz-z" data-vz="fit" aria-label="Voir la page entière"></button><button class="b" data-vz="in" aria-label="Agrandir">${ic('plus')}</button><button class="b" data-vz="full" aria-label="Plein écran" aria-pressed="false">${ic('agrandir')}</button></div></div>`;
    const S = $('.vz-s', el), Pg = $('.vz-p', el), box = () => [S.clientWidth, S.clientHeight], f0 = () => { const [w, h] = box(); return Math.min((w - 12) / D.W, (h - 12) / D.H) };
    const borne = () => { const [w, h] = box(), k = f0() * z, c = (v, a, b) => b <= a ? (a - b) / 2 : clamp(v, a - b - 6, 6); x = c(x, w, D.W * k); y = c(y, h, D.H * k) };
    const pose = () => { raf = 0; Pg.style.transform = `translate(${x}px,${y}px) scale(${z / zc})`; $('.vz-z', el).textContent = Math.round(z * 100) + ' %'; $('[data-vz=out]', el).disabled = z <= 1.001; $('[data-vz=in]', el).disabled = z >= MAX - .001; S.classList.toggle('vz-g', z > 1.001) };
    // après le geste, la page est redessinée à sa taille : le trait reste net
    const net = () => { clearTimeout(idle); const k = f0() * z; zc = z; Pg.style.width = D.W * k + 'px'; Pg.style.height = D.H * k + 'px'; pose() }, req = () => { borne(); raf ||= requestAnimationFrame(pose); clearTimeout(idle); idle = setTimeout(net, 140) };
    const zoom = (v, cx, cy) => { const [w, h] = box(); cx ??= w / 2; cy ??= h / 2; const n = clamp(v, 1, MAX), r = n / z; x = cx - (cx - x) * r; y = cy - (cy - y) * r; z = n; req() }, fit = () => { z = 1; x = y = 0; borne(); net() };
    const page = i => { at = clamp(i, 0, D.n - 1); Pg.innerHTML = D.svg(at); const s = $('svg', Pg); s.setAttribute('role', 'img'); s.setAttribute('aria-label', D.titles?.[at] || `Page ${at + 1}`); $('.vz-t', el).value = at; $('[data-vz="-1"]', el).disabled = !at; $('[data-vz="1"]', el).disabled = at === D.n - 1; fit() };
    const M = new Map(); let g = null, tap = null; const pt = e => { const r = S.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }, deb = () => { const Q = [...M.values()]; g = Q.length > 1 ? { t: 2, d: Math.hypot(Q[0][0] - Q[1][0], Q[0][1] - Q[1][1]) || 1, z, m: [(Q[0][0] + Q[1][0]) / 2, (Q[0][1] + Q[1][1]) / 2], x, y } : Q.length ? { t: 1, p: Q[0], x, y, dx: 0, mv: g?.t === 2 } : null };
    S.addEventListener('pointerdown', e => { if (e.button) return; S.setPointerCapture(e.pointerId); M.set(e.pointerId, pt(e)); deb() });
    S.addEventListener('pointermove', e => { if (!M.has(e.pointerId) || !g) return; M.set(e.pointerId, pt(e)); const Q = [...M.values()]; if (g.t === 2) { const d = Math.hypot(Q[0][0] - Q[1][0], Q[0][1] - Q[1][1]), m = [(Q[0][0] + Q[1][0]) / 2, (Q[0][1] + Q[1][1]) / 2], n = clamp(g.z * d / g.d, 1, MAX), r = n / g.z; z = n; x = m[0] - (g.m[0] - g.x) * r; y = m[1] - (g.m[1] - g.y) * r; tap = null; return req() } g.dx = Q[0][0] - g.p[0]; const dy = Q[0][1] - g.p[1]; if (Math.hypot(g.dx, dy) > 8) g.mv = true; if (z > 1.001 && g.mv) { x = g.x + g.dx; y = g.y + dy; req() } });
    const fin = (e, ok) => { if (!M.delete(e.pointerId)) return; const q = g; if (M.size) return deb(); g = null; if (!ok || q?.t !== 1) return; if (q.mv) { tap = null; if (z <= 1.001 && Math.abs(q.dx) > 60) page(at + (q.dx < 0 ? 1 : -1)); return } const p = q.p, t = performance.now(); if (tap && t - tap.t < 340 && Math.hypot(p[0] - tap.p[0], p[1] - tap.p[1]) < 36) { tap = null; z > 1.001 ? fit() : zoom(3, ...p) } else tap = { t, p } };
    S.addEventListener('pointerup', e => fin(e, 1)); S.addEventListener('pointercancel', e => fin(e, 0)); S.addEventListener('wheel', e => { e.preventDefault(); zoom(z * Math.exp(-clamp(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120) * .004), ...pt(e)) }, { passive: false });
    const full = v => { const d = el.closest('dialog') || el, on = v ?? !d.classList.contains('vz-f'); d.classList.toggle('vz-f', on); $('[data-vz=full]', el).setAttribute('aria-pressed', on); fit() };
    el.addEventListener('click', e => { const k = e.target.closest('[data-vz]')?.dataset.vz; if (!k) return; e.stopPropagation(); k === 'in' ? zoom(z * 1.5) : k === 'out' ? zoom(z / 1.5) : k === 'fit' ? fit() : k === 'full' ? full() : page(at + +k) }); $('.vz-t', el).addEventListener('change', e => { e.stopPropagation(); page(+e.target.value) });
    const cle = e => { if (e.target.matches('input,select,textarea')) return; const m = { ArrowRight: [-80, 0, 1], ArrowLeft: [80, 0, -1], ArrowDown: [0, -80], ArrowUp: [0, 80] }[e.key]; if (e.key === '+' || e.key === '=') zoom(z * 1.5); else if (e.key === '-') zoom(z / 1.5); else if (e.key === '0') fit(); else if (e.key === 'PageDown') page(at + 1); else if (e.key === 'PageUp') page(at - 1); else if (m && z > 1.001) { x += m[0]; y += m[1]; req() } else if (m?.[2]) page(at + m[2]); else return; e.preventDefault() }; (el.closest('dialog') || el).addEventListener('keydown', cle);
    new ResizeObserver(() => { if (S.clientWidth) { borne(); net() } }).observe(S); page(0); return { page, zoom, fit, full, get at() { return at }, get z() { return z } };
  }
  const du = pdf => ({ n: pdf.vu.length, W: pdf.W, H: pdf.H, svg: i => pdf.svg(i), titles: pdf.titles });
  // o : { t titre, pdf ou D, F : [[icône, titre, précision, action, garder la fenêtre ouverte]] }
  function open(o) { const D = o.D || du(o.pdf), F = o.F; dialog(o.t, `<div class="vz-k">${F.map(([i, t, s], j) => `<button class="b${j ? '' : ' pri'}" data-vf="${j}">${ic(i)}<span><b>${esc(t)}</b>${s ? `<small>${esc(s)}</small>` : ''}</span></button>`).join('')}</div>${o.h || ''}<div class="vz-h"></div>`, d => { d.classList.add('vzd'); const L = lecteur($('.vz-h', d), D); o.on?.(d, L); d.addEventListener('click', e => { const b = e.target.closest('[data-vf]'); if (!b) return; const q = F[+b.dataset.vf]; if (!q[4]) d.close(); q[3]() }) }) }
  // plans de fabrication : un meuble, ou tout le projet
  async function plans(only) {
    const nm = slug(only ? only.name : P.name); let b; try { b = await Att.run('Plans de fabrication', { k: 'plans', u: Math.max(1, only ? 1 : usedFurn(P).length) + 1 }, pas => makePDF(P, pas, only)) } catch (e) { console.error(e); return toast('Les plans n’ont pas pu être préparés.') } finally { cutList(usedFurn(P)); last3 = ''; drawAll() } if (b === undefined) return; if (!b) return toast('Rien à dessiner pour l’instant.');
    open({ t: only ? `Plans de « ${only.name} »` : 'Plans de fabrication', pdf: b.pdf, F: [['dl', 'PDF', 'À imprimer en A3', () => saveFile(nm + (only ? '-plan.pdf' : '-plans.pdf'), b), 1], ['meuble', 'DXF', 'CAO ou CNC', () => { const z = makeDXF(P, only); cutList(usedFurn(P)); z ? saveFile(nm + '-dxf.zip', z) : toast('Rien à exporter pour l’instant.') }, 1], ['dossier', 'Liste', 'Pour tableur', () => { const c = makeCSV(P, only); cutList(usedFurn(P)); saveFile(nm + (only ? '-pieces.csv' : '-debit.csv'), c) }, 1]] });
  }
  return { open, lecteur, plans };
})();
