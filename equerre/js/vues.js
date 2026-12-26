// Affichage et vues : cotes montrées ou masquées, transparence, loupe des vues à plat, endroits des vues 3D sur le plan, meuble bloqué, lumière continue des rubans
IC.vue3 = 'M4 8h9v9H4zM13 11l7-4v11l-7-4M6 5h5'; IC.fantome = 'M12 3a9 9 0 100 18 9 9 0 000-18M12 3v18M14.500 6.500h3.500M14.500 10h5.500M14.500 14h5.500M14.500 17.500h3.500';
// ---------- lumière des rubans ----------
// Un ruban n'est plus une suite de spots : le calcul additionne la lumière de toute sa longueur, point par point sur la pièce éclairée. Les ombres viennent d'une carte par tronçon.
const Ligne = (() => {
  const N = 20, OPEN = [0, 0, 0, 1]; let A = null, B = null, C2 = null, D2 = null;
  const PARS = `
#if NUM_SPOT_LIGHTS > 0
uniform vec4 eqA[ ${N} ];
uniform vec4 eqB[ ${N} ];
uniform vec4 eqC[ ${N} ];
uniform vec4 eqD[ ${N} ];
float eqP( float s, float k, float m, float q, float d ) { float w = s * s + q; return k * ( s / ( 2. * q * w ) + atan( s / d ) / ( 2. * q * d ) ) - m / ( 2. * w ); }
float eqLigne( vec3 r, vec3 u, float l, float h, vec3 n ) {
  float b = dot( r, u ), q = max( dot( r, r ) - b * b, 0. ) + 500., d = sqrt( q ), m = dot( n, u ), k = dot( n, r ) - m * b, x = b - l, y = b + l;
  if ( m > 1e-4 ) x = max( x, - k / m ); else if ( m < - 1e-4 ) y = min( y, - k / m ); else if ( k <= 0. ) return 0.;
  return y > x ? max( 0., h * ( eqP( y, k, m, q, d ) - eqP( x, k, m, q, d ) ) ) : 0.;
}
#endif
`, IF = `if ( eqA[ i ].w > 0. ) {
			vec3 eqU = mat3( viewMatrix ) * eqA[ i ].xyz, eqR = spotLight.position - geometry.position; float eqH = dot( eqR, spotLight.direction ), eqX = - dot( eqR, eqU );
			float eqE = eqH > 0. ? eqLigne( eqR, eqU, eqA[ i ].w, eqH, geometry.normal ) : 0.;
			if ( eqE > 0. ) {
				float eqW = dot( eqR, eqR ) - eqX * eqX, eqS = 1., eqG = smoothstep( .36, .54, eqH / length( eqR ) ), eqF = step( eqB[ i ].x, eqX ) * step( eqX, eqB[ i ].y ) * step( 0., eqC[ i ].w + dot( eqR, mat3( viewMatrix ) * eqC[ i ].xyz ) ) * step( 0., eqD[ i ].w + dot( eqR, mat3( viewMatrix ) * eqD[ i ].xyz ) );
				#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
				spotLightShadow = spotLightShadows[ i ];
				eqS = receiveShadow ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotShadowCoord[ i ] ) : 1.;
				#else
				eqG = 0.;
				#endif
				eqW = max( 0., 1. - eqW / ( spotLight.distance * spotLight.distance ) );
				eqT += spotLight.color * eqE * eqW * eqW * mix( eqF, eqS, eqG );
			}
		} else {
		`;
  // le calcul des spots de three.js garde sa place ; seuls les rubans passent par le nouveau
  function patch() {
    const C = THREE.ShaderChunk, k = 'lights_fragment_begin'; if (A || !C) return; const s = C[k], a = 'getSpotDirectLightIrradiance( spotLight, geometry, directLight );', i = s.indexOf(a), z = 'RE_Direct( directLight, geometry, material, reflectedLight );', j = s.indexOf(z, i), e = s.indexOf('#pragma unroll_loop_end', j), b = s.lastIndexOf('SpotLight spotLight;', i); if ([i, j, e, b].some(v => v < 0)) return;
    A = Array.from({ length: N }, () => new THREE.Vector4()); B = A.map(() => new THREE.Vector4()); C2 = A.map(() => new THREE.Vector4()); D2 = A.map(() => new THREE.Vector4()); const e1 = e + '#pragma unroll_loop_end'.length;
    C[k] = s.slice(0, b) + 'vec3 eqT = vec3( 0. );\n\t' + s.slice(b, i) + IF + s.slice(i, j + z.length) + '\n\t\t}\n\t' + s.slice(j + z.length, e1) + '\n\t#ifdef STANDARD\n\teqT /= 1. + .33 * max( eqT.r, max( eqT.g, eqT.b ) );\n\treflectedLight.directDiffuse += eqT * material.diffuseColor;\n\t#endif\n' + s.slice(e1);
    C.lights_physical_pars_fragment = PARS + C.lights_physical_pars_fragment;
    THREE.MeshStandardMaterial.prototype.onBeforeCompile = function (s) { s.uniforms.eqA = { value: A }; s.uniforms.eqB = { value: B }; s.uniforms.eqC = { value: C2 }; s.uniforms.eqD = { value: D2 } };
  }
  const reset = () => A?.forEach(v => v.set(0, 0, 0, 0));
  // tronçons libres d'un ruban : il s'arrête à chaque pièce qui le coupe. x, y : bornes le long du ruban ; lo, hi : où la lumière est arrêtée ; pz, pv : plans des premières surfaces en face et sur le côté
  function cells(s, root) {
    const P = new THREE.Vector3(...s.P.map((v, i) => v + s.n[i] * (s.rn ? 4 : 9))), u = new THREE.Vector3(...s.u).normalize(), n = new THREE.Vector3(...s.n), M = []; root.traverseVisible(m => m.isMesh && m.userData.dp && m.material.opacity > .6 && M.push(m)); const rc = new THREE.Raycaster(), hit = (p, d, f) => { rc.set(p, d); rc.near = 0; rc.far = f; return rc.intersectObjects(M, false) }, FAR = 4000, l = s.L / 2, back = u.clone().negate();
    const go = hit(P.clone().addScaledVector(u, -l + 1), u, s.L + FAR).map(h => h.distance - l + 1), rt = hit(P.clone().addScaledVector(u, l - 1), back, s.L + FAR).map(h => l - 1 - h.distance), a = go.filter(v => v < l - 1).sort((p, q) => p - q), b = rt.filter(v => v > -l + 1).sort((p, q) => p - q), lo0 = Math.max(-1e6, ...rt.filter(v => v <= -l + 1)), hi0 = Math.min(1e6, ...go.filter(v => v >= l - 1)), o = [];
    let x = -l, lo = lo0; for (const c of [...a, l]) { const end = c === l; if (c > x) { if (c - x > 15) o.push({ x, y: c, lo, hi: end ? hi0 : c }) } const nx = b.find(v => v > c + .1); if (end) break; if (nx === undefined) { x = l; break } x = lo = Math.max(x, nx) }
    if (!o.length) o.push({ x: -l, y: l, lo: lo0, hi: hi0 }); for (const c of o) { const m = P.clone().addScaledVector(u, (c.x + c.y) / 2), v = u.clone().cross(n).normalize(), pl = d => { for (const k of hit(m.clone().addScaledVector(n, 3), d, FAR)) { const a = k.face.normal.clone().transformDirection(k.object.matrixWorld); if (a.dot(d) < 0) a.negate(); if (a.dot(d) > .5) return [...a.toArray(), k.point.clone().sub(m).dot(a) + 6] } return null }, a = pl(v), b = pl(v.negate()); c.pz = pl(n) || OPEN; c.pv = (a && b ? a[3] < b[3] ? a : b : a || b) || OPEN } return o;
  }
  // nb : place dans la liste des lumières ; c : tronçon ; p : milieu
  const put = (nb, s, x, y, c) => { const m = (x + y) / 2, l = Math.hypot(...s.u) || 1; A?.[nb].set(...s.u.map(v => v / l), (y - x) / 2); B?.[nb].set(c.lo - m - 6, c.hi - m + 6, 0, 0); C2?.[nb].set(...c.pz); D2?.[nb].set(...c.pv) };
  return { patch, reset, cells, put, N };
})();
// ---------- vues ----------
const Vu = (() => {
  const store = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k) } catch { } }, has = k => { try { return !!localStorage.getItem(k) } catch { return false } };
  let noc = has('eq-noc'), nov = has('eq-nov'), eye = null; const vis = () => mode === 'plan' ? pv === '3d' : mode === 'meubles' && mv === '3d', b = (k, i, n, on, c = '') => `<button class="b ${c}${on ? ' on' : ''}" data-vu="${k}" aria-pressed="${!!on}">${ic(i)}${n}</button>`;
  const cotB = () => b('cot', noc ? 'oeilx' : 'oeil', noc ? 'Montrer les cotes' : 'Masquer les cotes', noc);

  // ----- transparence d'un élément : it.tr, de 0 à 90 % -----
  const tgt = () => mode === 'plan' ? Plan.sel?.k === 'it' && P.room.it.find(q => q.id === Plan.sel.id) || null : Tem.item(), sl = (a, v, t) => `<label class="ck rgx trr">${ic('fantome')}${t}<input type="range" ${a} min="0" max="90" step="5" value="${v || 0}"><output>${v || 0} %</output></label>`;
  const trS = it => sl('data-tr="1"', it.tr, 'Transparence'), pool = () => mode === 'plan' ? P.room.it : F0()?.ob || [], anyTr = () => pool().some(q => q.tr), trAll = L => L.length ? sl('data-tr="all"', L.every(q => q.tr === L[0].tr) ? L[0].tr : 0, 'Transparence de tous') : '', setTr = (it, v) => { if (v > 0) it.tr = v; else delete it.tr }; let trD = false;
  document.addEventListener('input', e => { const t = e.target.dataset?.tr; if (!t) return; const it = tgt(); if (t === '1' && !it) return; if (!trD) { begin(); trD = true } const v = +e.target.value; for (const q of t === '1' ? [it] : pool()) setTr(q, v); e.target.parentElement.querySelector('output').textContent = v + ' %'; V3.ghosts() });
  document.addEventListener('change', e => { if (e.target.dataset?.tr && trD) { trD = false; after() } });

  // ----- meuble bloqué en entier : f.lkf. Les objets repères, les cotes et le nom restent libres -----
  const FREE = ['ob', 'obh', 'obp', 'ap', 'ct', 'cv', 'name', 'notes', 'q', 'lkf'], bare = f => { const o = { ...f }; for (const k of FREE) delete o[k]; return JSON.stringify(o) };
  function guard() {
    const last = H.u.at(-1); if (!last?.includes('"lkf":')) return false; const O = JSON.parse(last), a = O[0].find(a => { if (!a.lkf) return false; const f = P.furn.find(q => q.id === a.id); return !f || f.lkf && bare(a) !== bare(f) }); if (!a) return false;
    [P.furn, P.room, P.rep] = O; H.u.pop(); if (!P.furn.find(f => f.id === cur)) cur = a.id; selA = selA.filter(i => P.furn.some(f => f.parts?.some(p => p.id === i))); Plan.load(P, true); setTimeout(() => toast(`« ${a.name} » est bloqué, rien n’a changé.`, 5000, ['Débloquer', () => lock(P.furn.find(q => q.id === a.id), 0)]), 0); drawAll(); return true;
  }
  function lock(f, v) { if (!f) return; edit(() => { if (v) f.lkf = 1; else delete f.lkf }); toast(v ? 'Meuble bloqué : ses pièces ne bougent plus et ne changent plus. Les cotes et les objets repères restent libres.' : 'Meuble débloqué.', 4500) }
  const lkB = f => f ? b('lkf', f.lkf ? 'verrou' : 'libre', f.lkf ? 'Meuble bloqué' : 'Bloquer le meuble', f.lkf) : '';
  function ban(f) { if (f?.lkf && !Tem.shown()) $('#mpanel').insertAdjacentHTML('afterbegin', `<div class="warn ok"><b>Ce meuble est bloqué</b><p>Vous pouvez le regarder et le coter sans risque de le modifier.</p></div><div class="row">${b('lkf', 'libre', 'Débloquer', 0, 'pri')}</div>`) }

  // ----- loupe des vues à plat d'un meuble : deux doigts, ou la molette -----
  let z = null, pt = new Map(), pi = null, self = false, hu = 0; const key = () => [cur, mv, !!cutOn].join('|'), mR = () => $('#msvg').getBoundingClientRect();
  function flat() { if (!z) return false; if (z.key !== key()) { z = null; return false } const r = mR(); if (r.width < 2) return false; const [x, y, w] = z.vb, cx = x + w / 2, cy = y + z.vb[3] / 2; z.vb = [cx - r.width / z.k / 2, cy - r.height / z.k / 2, r.width / z.k, r.height / z.k]; msvgV = { k: z.k, vb: [...z.vb], S: 3.78 / z.k * 1.25, hot: [] }; return true }
  function setZ2(k0, vb0, ratio, m0, m1) { const r = mR(), base = z?.k0 || k0, k = clamp(k0 * ratio, base, base * 40), x = vb0[0] + m0[0] / k0 - m1[0] / k, y = vb0[1] + m0[1] / k0 - m1[1] / k; z = k < base * 1.03 ? null : { key: key(), k, k0: base, vb: [x, y, r.width / k, r.height / k] }; const f = F0(); if (f) drawE(f, Bcache(f)); zoomB() }
  const flatOn = () => mode === 'meubles' && mv !== '3d' && msvgV && F0(), at = e => { const r = mR(); return [e.clientX - r.left, e.clientY - r.top] };
  addEventListener('pointerdown', e => {
    if (self || !e.target.closest?.('#msvg') || !flatOn()) return; pt.set(e.pointerId, at(e)); if (pt.size < 2) { hu = H.u.length; return } e.stopImmediatePropagation(); e.preventDefault(); if (pi) return;
    self = true; try { $('#msvg').dispatchEvent(new PointerEvent('pointercancel', { pointerId: [...pt.keys()][0], bubbles: true, isPrimary: true })) } finally { self = false } if (H.u.length > hu) { undoM(); drawM() } const [a, q] = [...pt.values()]; pi = { a, b: q, k: msvgV.k, vb: [...msvgV.vb] };
  }, true);
  addEventListener('pointermove', e => { if (!pt.has(e.pointerId)) return; pt.set(e.pointerId, at(e)); if (!pi) return; e.stopImmediatePropagation(); if (pt.size < 2) return; const [a, q] = [...pt.values()], d = (a, b) => Math.max(12, Math.hypot(a[0] - b[0], a[1] - b[1])), m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; setZ2(pi.k, pi.vb, d(a, q) / d(pi.a, pi.b), m(pi.a, pi.b), m(a, q)) }, true);
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (self || !pt.delete(e.pointerId) || !pi) return; e.stopImmediatePropagation(); if (!pt.size) pi = null }, true);
  addEventListener('wheel', e => { if (!e.target.closest?.('#msvg') || !flatOn()) return; e.preventDefault(); setZ2(msvgV.k, [...msvgV.vb], Math.exp(-e.deltaY * .0016), at(e), at(e)) }, { passive: false });
  // bouton pour retrouver la vue entière, montré seulement quand on est loin dedans
  function zoomB() { const on = mode === 'meubles' && !!F0() && (mv === '3d' ? V3.near : !!z) || mode === 'plan' && pv === '3d' && V3.near; let e = $('#vuz'); if (!on) { if (e) e.hidden = true; return } if (!e) { e = document.createElement('button'); e.id = 'vuz'; e.className = 'b'; e.dataset.vu = 'full'; e.innerHTML = ic('cadre') + 'Vue entière' } const h = $(mode === 'plan' ? '#pview' : '#mview'); if (e.parentElement !== h) h.append(e); e.hidden = false }

  // ----- où sont prises les vues 3D : un repère sur le plan 2D -----
  // v = { e : œil [x, hauteur, y], g : regard, f : champ horizontal en degrés, o : réglage de la vue 3D, c : réglage de l'image réaliste }
  const of3 = q => { const d = [0, 1, 2].map(i => q.o.t[i] - q.e[i]), l = Math.hypot(...d) || 1; return { e: q.e.map(Math.round), g: d.map(v => Math.round(v / l * 1e4) / 1e4), f: Math.round(q.f), o: { th: q.o.th, ph: q.o.ph, d: q.o.d, t: q.o.t.map(v => Math.round(v * 10) / 10) } } };
  const ofR = (c, a) => ({ e: c.eye.map(Math.round), g: [Math.sin(c.yaw) * Math.cos(c.pit), Math.sin(c.pit), Math.cos(c.yaw) * Math.cos(c.pit)].map(v => Math.round(v * 1e4) / 1e4), f: Math.round(2 * Math.atan(Math.tan(c.fov * Math.PI / 360) * (a || 1.5)) * 180 / Math.PI), c: { ...c } });
  const list = () => { const L = [...P.rep.caps.filter(c => c.v).map(c => ({ id: c.id, n: c.n, r: c.r, i: c.i, t: c.t, v: c.v })), ...(P.room.vu || [])].sort((a, b) => a.t - b.t); return L.map((q, i) => ({ ...q, no: i + 1 })) }, all = () => { const L = list(), c = eye && eye.p === P.id ? [{ id: 'cur', cur: 1, n: 'Vue 3D en cours', v: of3(eye) }] : []; return [...c, ...L] };
  // l'œil d'une vue de loin est souvent hors du cadre : son repère glisse alors sur la ligne du regard jusqu'au bord visible
  function place(q) {
    const { e, g } = q.v, r = $('#psvg').getBoundingClientRect(), v = Plan._v, m = 30 / v.k, x0 = v.x + m, y0 = v.y + m, x1 = v.x + r.width / v.k - m, y1 = v.y + r.height / v.k - m, [x, y] = [e[0], e[2]]; if (x >= x0 && x <= x1 && y >= y0 && y <= y1 || x1 <= x0 || y1 <= y0) return [x, y];
    let a = 0, b = Infinity; for (const [p, d, l, h] of [[x, g[0], x0, x1], [y, g[2], y0, y1]]) { if (Math.abs(d) < 1e-6) { if (p < l || p > h) b = -1; continue } const s = [(l - p) / d, (h - p) / d].sort((p, q) => p - q); a = Math.max(a, s[0]); b = Math.min(b, s[1]) } return b >= a ? [x + g[0] * a, y + g[2] * a, 1] : [clamp(x, x0, x1), clamp(y, y0, y1), 1];
  }
  const COL = q => q.cur ? '#1f7a46' : q.r ? '#a35c00' : '#1d4f91';
  function marks(k) {
    if (nov) return ''; return all().map(q => { const { g, f } = q.v, [X, Y, far] = place(q), a = Math.atan2(g[2], g[0]), h = clamp(f, 20, 110) * Math.PI / 360, R = 62, fl = Math.hypot(g[0], g[2]) < .12, P_ = t => [Math.cos(t) * R, Math.sin(t) * R], [p, s] = [P_(a - h), P_(a + h)], c = COL(q); return `<g data-vw2="${esc(q.id)}" transform="translate(${X} ${Y}) scale(${1 / k})">${fl ? '' : `<path d="M0 0L${p}A${R} ${R} 0 0 1 ${s}Z" fill="${c}" fill-opacity=".16" stroke="${c}" stroke-width="1.500" stroke-opacity=".7"${far ? ' stroke-dasharray="4 4"' : ''}/>`}<circle r="13" fill="${c}" stroke="#fff" stroke-width="2"/>${q.cur ? '<path d="M-7 -4h8v8h-8zM1 -1l6 -3v8l-6 -3" fill="none" stroke="#fff" stroke-width="1.600" stroke-linejoin="round"/>' : `<text y="4.500" text-anchor="middle" font-family="Barlow,Helvetica,sans-serif" font-weight="700" font-size="13" fill="#fff">${q.no}</text>`}</g>` }).join('');
  }
  const hit = e => { if (nov || mode !== 'plan' || pv !== '2d' || Plan.tool || Cotes.tool || Pip.on || !e.target.closest?.('#psvg')) return null; const r = $('#psvg').getBoundingClientRect(), v = Plan._v, x = (e.clientX - r.left) / v.k + v.x, y = (e.clientY - r.top) / v.k + v.y; let b = null; for (const q of all()) { const [X, Y] = place(q), d = Math.hypot(X - x, Y - y) * v.k; if (d < 20 && (!b || d <= b.d)) b = { d, q } } return b?.q };
  let tp = null, fing = new Set(); addEventListener('pointerdown', e => { if (e.target.closest?.('#psvg')) fing.add(e.pointerId); if (fing.size > 1) { tp = null; return } const q = hit(e); tp = q ? { q, x: e.clientX, y: e.clientY, p: e.pointerId } : null }, true);
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { fing.delete(e.pointerId); const T = tp; if (!T || T.p !== e.pointerId) return; tp = null; if (n === 'pointerup' && Math.hypot(e.clientX - T.x, e.clientY - T.y) < 7) setTimeout(() => open(T.q.id), 0) }, true);
  // réglage de la vue 3D normale à partir d'une image réaliste, et l'inverse
  const toO = v => { if (v.o) return clone(v.o); const g = v.g, d = 1500; return { th: Math.atan2(-g[0], -g[2]), ph: clamp(Math.acos(clamp(-g[1], -1, 1)), .05, 3.09), d, t: v.e.map((q, i) => q + g[i] * d) } }, toC = v => v.c ? clone(v.c) : { eye: [...v.e], yaw: Math.atan2(v.g[0], v.g[2]), pit: Math.asin(clamp(v.g[1], -1, 1)), fov: 46, in: 1 };
  function go3(v) { pv = '3d'; if (mode === 'plan') drawP(); else setMode('plan'); V3.go(toO(v), 'p' + P.id) }
  function open(id) {
    const q = all().find(q => q.id === id); if (!q) return; const im = q.i && P.imgs[q.i], h = Math.round(q.v.e[1]);
    dialog(q.cur ? 'Vue 3D en cours' : `Vue ${q.no}`, `${im ? `<img class="vuim" src="${esc(im.src || '/_blob/' + im.as)}" alt="">` : ''}<p>${q.cur ? 'Voici d’où vous regardez la pièce dans la vue 3D.' : `${esc(q.n || 'Capture')}, ${q.r ? 'image réaliste' : 'vue 3D'} du ${new Date(q.t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}.`} L’œil est à ${fr(h / 1000, 2)} m du sol.${place(q)[2] ? ' Il se trouve hors du cadre affiché, le repère est posé au bord.' : ''}</p><div class="mn big"><button class="b" data-k="v3">${ic('cube')}<span><b>Ouvrir en 3D</b><small>Au même endroit, dans la même direction.</small></span></button><button class="b" data-k="re">${ic('soleil')}<span><b>Image réaliste d’ici</b><small>${q.r ? 'Retrouve ce point de vue.' : 'Calcule une image réaliste au même endroit.'}</small></span></button>${q.cur ? '' : `<button class="b dan" data-k="del">${ic('suppr')}<span><b>Retirer du plan</b><small>L’image reste dans le rapport.</small></span></button>`}</div>`, d => d.addEventListener('click', e => { const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return; d.close(); if (k === 'v3') go3(q.v); if (k === 're') Studio.open(null, toC(q.v)); if (k === 'del') { edit(() => { const c = P.rep.caps.find(c => c.id === id); if (c) delete c.v; if (P.room.vu) { P.room.vu = P.room.vu.filter(c => c.id !== id); if (!P.room.vu.length) delete P.room.vu } }); toast('Repère retiré. La flèche Annuler le remet.') } }));
  }
  const add = (n, v, r) => edit(() => (P.room.vu ||= []).push({ id: uid(), n, t: Date.now(), v, ...(r ? { r: 1 } : {}) })), vueB = () => pv === '2d' ? b('vues', 'vue3', 'Vues 3D', !nov) : '';

  document.addEventListener('click', e => {
    const k = e.target.closest?.('[data-vu]')?.dataset.vu; if (!k) return; const f = F0(); if (k === 'cot') { noc = !noc; store('eq-noc', noc ? '1' : ''); toast(noc ? 'Cotes masquées à l’écran. Les plans à transmettre les gardent.' : 'Cotes affichées.'); drawAll(); if (vis()) V3.req() }
    if (k === 'vues') { nov = !nov; store('eq-nov', nov ? '1' : ''); if (!nov && !all().length) toast('Aucune vue pour le moment. Ouvrez la 3D, ou faites une capture : son emplacement apparaîtra ici.', 5000); drawP() } if (k === 'lkf') lock(f, !f?.lkf); if (k === 'full') { if (vis()) V3.fit(); else { z = null; drawM() } zoomB() } if (k === 'opq') { edit(() => pool().forEach(q => delete q.tr)); toast('Tout est opaque.') }
  });
  return { get noc() { return noc }, get nov() { return nov }, set eye(q) { eye = q && { ...q, p: P.id } }, cotB, vueB, lkB, trS, trAll, anyTr, opq: () => b('opq', 'fantome', 'Tout rendre opaque'), guard, lock, ban, flat, zoomB, marks, open, all, add, of3, ofR };
})();
