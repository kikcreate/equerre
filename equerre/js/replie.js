// Barres d'outils : l'essentiel reste visible, le reste se range derrière « Plus », et rien ne sort plus de l'écran
IC.points = 'M4 12a1 1 0 1 0 2 0 1 1 0 1 0-2 0M11 12a1 1 0 1 0 2 0 1 1 0 1 0-2 0M18 12a1 1 0 1 0 2 0 1 1 0 1 0-2 0';
const More = (() => {
  let open = '', box = null; const all = () => typeof Rg !== 'undefined' && Rg.v.mo === 0;
  const SRC = { abar: () => clickM, mfoot: () => clickM, pbar: () => clickP, pact: () => clickP };
  // e : barre déjà remplie ; ce qui suit la marque <i class="mo"> est rangé, puis ce qui dépasse à droite
  function fold(e) {
    const id = e.id; e.classList.remove('tight'); const m = e.querySelector(':scope > .mo'); let X = []; if (m) { while (m.nextElementSibling) { X.push(m.nextElementSibling); m.nextElementSibling.remove() } m.remove() } if (e.hidden) { if (open === id) close(); return }
    if (all()) { X.forEach(q => e.append(q)); if (open === id) close(); return }
    const b = document.createElement('button'); b.className = 'b mob'; b.dataset.mo = id; b.setAttribute('aria-haspopup', 'true'); b.innerHTML = ic('points') + '<span>Plus</span>'; if (X.length) e.append(b);
    if (e.clientWidth > 40) while (e.scrollWidth > e.clientWidth + 1 && [...e.children].filter(q => q !== b).length > 1) { if (!b.parentNode) { e.append(b); continue } const q = b.previousElementSibling; q.remove(); X.unshift(q) } if (e.clientWidth > 40 && e.scrollWidth > e.clientWidth + 1) e.classList.add('tight');
    if (!X.length) { if (open === id) close(); return } b.setAttribute('aria-expanded', open === id); b.classList.toggle('dot', X.some(q => q.classList.contains('on') && !q.dataset.calm)); e.moX = X; b.onclick = ev => { ev.stopPropagation(); open === id ? close() : show(e) }; if (open === id) show(e, 1);
  }
  function show(e, keep) {
    if (box && open !== e.id) close(); open = e.id; const b = e.querySelector('[data-mo]'), r = b.getBoundingClientRect(), up = r.top > innerHeight / 2; if (!box) { box = document.createElement('div'); box.className = 'more'; box.setAttribute('role', 'menu'); box.addEventListener('click', ev => { const q = ev.target.closest('button'); if (!q) return; const stay = q.hasAttribute('aria-pressed') && !['add', 'cut', 'start', 'go', 'box'].some(k => Object.values(q.dataset).includes(k)); if (!stay) close(); SRC[e.id]()(ev) }); document.body.append(box) }
    const y = keep ? box.scrollTop : 0; box.replaceChildren(...e.moX); box.scrollTop = y; b.setAttribute('aria-expanded', true); const w = Math.min(430, innerWidth - 16); Object.assign(box.style, { width: w + 'px', left: clamp(r.right - w, 8, innerWidth - w - 8) + 'px', top: up ? 'auto' : r.bottom + 6 + 'px', bottom: up ? innerHeight - r.top + 6 + 'px' : 'auto', maxHeight: (up ? r.top : innerHeight - r.bottom) - 20 + 'px' });
  }
  function close() { if (!open) return false; const e = $('#' + open); open = ''; e?.querySelector('[data-mo]')?.setAttribute('aria-expanded', false); if (box) { box.remove(); box = null } return true }
  document.addEventListener('pointerdown', e => { if (open && !e.target.closest?.('.more, [data-mo], #toast')) close() }, true); document.addEventListener('keydown', e => { if (e.key === 'Escape') close() }); addEventListener('resize', close);
  // ouvre le menu qui contient un outil rangé, pour le guide
  function reveal(s) { for (const id of Object.keys(SRC)) { const e = $('#' + id); if (!e?.hidden && e?.moX?.some(q => q.matches(s) || q.querySelector(s)) && e.querySelector('[data-mo]') && e.offsetParent) { show(e); return $(s, box) || e.moX.find(q => q.matches(s)) } } return null }
  return { fold, close, reveal, get open() { return open } };
})();
