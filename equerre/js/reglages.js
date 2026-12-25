// Paramètres de l'application, gardés sur cet appareil, et numéro de la version utilisée
const VER = { n: 15, d: '25 décembre 2026' };                                    // n : même numéro que la version Android (versionCode)
const Rg = (() => {
  const D0 = { tr: 65, ct: 'mag', fo: 24, ep: 'auto' }, v = { ...D0 };             // tr : transparence des autres pièces (%), ct : contact, fo : force de l'aimant (pixels), ep : recalage
  try { const s = JSON.parse(localStorage.getItem('eq-reg') || '{}'); for (const k in D0) if (typeof s[k] === typeof D0[k]) v[k] = s[k] } catch { }
  solidOn = v.ct !== 'libre';
  const save = () => { try { localStorage.setItem('eq-reg', JSON.stringify(v)) } catch { } }, where = () => window.Natif ? 'Application Android' : 'Version en ligne';
  const CT = [['mag', 'Aimantées : elles se collent, puis traversent si vous insistez'], ['stop', 'Bloquées : elles ne se traversent jamais'], ['libre', 'Libres : rien ne les arrête']], EP = [['auto', 'Recaler tout seul, avec d’autres choix proposés'], ['ask', 'Me demander à chaque fois'], ['non', 'Ne rien recaler']];
  const trT = n => n ? n + ' %' : 'aucune', foT = n => n < 17 ? 'faible' : n < 32 ? 'moyenne' : 'forte';
  function box() {
    dialog('Paramètres', `<div class="ver"><b>Équerre, version ${VER.n}</b><span>${where()}, ${VER.d}</span></div>
    <h2 class="h3">Pièces d’un meuble</h2><label class="f">Transparence des autres pièces quand une pièce est choisie : <output id="rgt">${trT(v.tr)}</output><input type="range" id="rg.tr" min="0" max="95" step="5" value="${v.tr}"></label>
    ${Sx('rg.ct', 'Quand deux pièces se touchent', v.ct, CT)}<label class="f" id="rgf"${v.ct === 'mag' ? '' : ' hidden'}>Force de l’aimant : <output id="rgo">${foT(v.fo)}</output><input type="range" id="rg.fo" min="8" max="48" step="4" value="${v.fo}"></label>
    ${Sx('rg.ep', 'Quand une épaisseur change', v.ep, EP)}<div class="row"><button class="b" data-k="pen">${ic('pinceau')}Régler mon stylet</button><button class="b" data-k="def">Remettre les valeurs de départ</button></div><p class="hint">Ces réglages restent sur cet appareil et valent pour tous vos projets.</p>`, d => {
      const set = e => { const k = e.target.id?.slice(3); if (!(k in D0)) return; v[k] = typeof D0[k] === 'number' ? +e.target.value : e.target.value; if (k === 'ct') { solidOn = v.ct !== 'libre'; $('#rgf', d).hidden = v.ct !== 'mag' } $('#rgt', d).textContent = trT(v.tr); $('#rgo', d).textContent = foT(v.fo); save(); if (mode === 'meubles') k === 'tr' ? cRef(1) : barA(F0()) };
      d.addEventListener('input', e => e.target.type === 'range' && set(e)); d.addEventListener('change', set); d.addEventListener('click', e => { const k = e.target.closest('[data-k]')?.dataset.k; if (k === 'pen') { d.close(); penBox() } if (k === 'def') { Object.assign(v, D0); solidOn = true; save(); if (mode === 'meubles') drawM(); box() } });
    });
  }
  // op : opacité des autres pièces ; mag : seuil de l'aimant en pixels, 0 s'il est coupé
  return { v, box, get op() { return 1 - v.tr / 100 }, get mag() { return v.ct === 'mag' ? v.fo : 0 }, where };
})();
