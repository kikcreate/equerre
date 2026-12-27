// Gestes des personnes : chaque geste est une fonction du temps qui donne une posture, sans mémoire de l'image d'avant.
// Repère de la personne : pieds au sol, bassin en x = z = 0, regard vers +z. Longueurs en fraction de la taille, angles en radians.
// Posture : hy hauteur du bassin ; as 0 debout à 1 assis ; lean buste vers l'avant ; tw buste tourné ; ty, tp tête tournée, baissée ; px, pz bassin décalé ;
// pi chevilles, fp bascule des pieds, ge direction des genoux ; ma poignets, co direction des coudes, no dos des mains ; rx corps entier basculé, ly hauteur du bassin quand le corps est basculé ; br bouche ouverte
const Vg = (() => {
  const { sin, cos, abs, PI, max, min, floor } = Math, V = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], nrm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l) }, st = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }, L = (a, b, k) => a + (b - a) * k;
  const mix = (a, b, k) => typeof a === 'number' ? L(a, b, k) : Array.isArray(a) ? a.map((v, i) => mix(v, b[i], k)) : Object.fromEntries(Object.keys(a).map(q => [q, q === 'ob' ? k < .5 ? a.ob : b.ob : mix(a[q] ?? 0, b[q] ?? 0, k)]));
  const two = f => [f(-1), f(1)], cyc = (t, p) => (t % p + p) % p;
  // ----- postures de base -----
  const debout = (t, c) => { const g = c.g || 0, w = sin(t * .5 + g) * .009; return { hy: .526 + sin(t * 1.5 + g) * .0012, as: 0, lean: .015 + sin(t * 1.5 + g) * .006, tw: sin(t * .5 + g) * .03, ty: sin(t * .37 + g * 2) * .22 * (c.calme ? .2 : 1), tp: .03, px: w, pz: 0, pi: two(s => [s * .058, .05, s * .006]), fp: [0, 0], ge: two(s => [s * .12, 0, 1]), ma: two(s => [s * .15 + w, .457, .022]), co: two(s => [s * .35, 0, -1]), no: two(s => [s, 0, -.25]), rx: 0, ly: 0, br: 0, ob: '' } };
  const assis = (t, c) => { const g = c.g || 0, hy = c.s / c.t + .07, y = max(.05, hy - .26), m = c.mou ? 1 : 0; return { ...debout(t, c), hy, as: 1, lean: -.05 - .14 * m + sin(t * 1.4 + g) * .006, tw: 0, px: 0, pi: two(s => [s * (.07 + .012 * m), y, .235 + .02 * m + (y > .06 ? -.03 : 0) + s * .012]), ge: two(s => [s * .06, .55, 1]), ma: two(s => [s * .088, hy + .078, .17 - .02 * m]), co: two(s => [s * .8, -.3, -.7]), no: two(s => [s * .15, 1, 0]) } };
  const base = (t, c) => c.s ? assis(t, c) : debout(t, c);
  // une foulée complète pour 0,66 fois la taille : le pied posé ne glisse pas
  const FOU = .66, AV = .165, ST = .6 * FOU;
  function pied(u) {
    u = cyc(u, 1); if (u < .6) { const k = u / .6, h = st(.62, 1, k); return [.05 + .062 * h, AV - ST * k + .02 * h, .95 * h - .26 * (1 - st(0, .14, k))] }
    const k = (u - .6) / .4, e = k * k * (3 - 2 * k); return [.112 * (1 - e) + .05 * e + .03 * sin(PI * k), AV - ST + .02 + (ST - .02) * e, .95 * (1 - st(0, .55, k)) - .26 * st(.55, 1, k)];
  }
  const marche = (d, c) => { const u = d / (FOU * c.t), p = two(s => pied(u + (s > 0 ? .5 : 0))), q = cos(u * 2 * PI); return { ...debout(0, c), hy: .512 + .008 * cos((u - .32) * 4 * PI), lean: .05, tw: q * .1, ty: 0, tp: .04, px: -.01 * sin(u * 2 * PI + .5), pi: two(s => { const [y, z] = p[s < 0 ? 0 : 1]; return [s * .045, y, z] }), fp: p.map(q => q[2]), ge: two(s => [s * .05, 0, 1]), ma: two(s => [s * .15, .468 + .012 * s * q, .03 + s * q * .125]), co: two(s => [s * .25, 0, -1]) } };
  // piétine sur place pour se tourner
  const pivote = (t, c) => { const b = debout(0, c), u = t * 2.1; return { ...b, pi: b.pi.map((p, i) => { const k = max(0, sin((u + i * .5) * 2 * PI)); return [p[0], p[1] + .03 * k, p[2]] }), fp: two(s => .35 * max(0, sin((u + (s > 0 ? .5 : 0)) * 2 * PI))) } };
  // ----- gestes -----
  const bouche = p => { const a = p.lean; return [.02, p.hy + .335 * cos(a), .335 * sin(a) + .13] };
  const G = {
    attendre: base, tele: (t, c) => { const p = base(t, c), k = st(0, 1, sin(t * .21 + (c.g || 0)) * 3); if (!c.s) return p; p.ma[1] = mix(p.ma[1], [.17, p.hy + .1, .12], k); p.lean -= .05; p.pi[0][2] += .03 * k; return { ...p, ty: c.ty || 0, tp: c.tp || 0 } },
    cuisiner(t, c) {
      const p = debout(t, { ...c, calme: 1 }), y = c.h / c.t + .055, u = cyc(t + (c.g || 0), 11), a = t * 4.2, k = st(6, 6.6, u) * (1 - st(10.2, 11, u)), rem = [.075 + .035 * cos(a), y + .05, .225 + .028 * sin(a)], cou = [.05 - .02 * cyc(t, 1.6), y + .012 + .035 * abs(sin(t * 7)), .215];
      return { ...p, lean: .1, tp: .36, ty: .1 * sin(t * .4), ma: [mix([-.105, y + .02, .215], [-.05, y + .008, .22], k), mix(rem, cou, k)], co: two(s => [s, -.5, -.5]), no: two(s => [s * .5, 1, 0]), ob: k > .5 ? 'couteau' : 'cuillere' };
    },
    laver(t, c) { const p = debout(t, { ...c, calme: 1 }), y = c.h / c.t + .02, a = t * 5; return { ...p, lean: .16, tp: .4, ty: 0, ma: [[-.06, y, .225], [.05 + .025 * cos(a), y + .02, .225 + .025 * sin(a)]], co: two(s => [s, -.4, -.5]), no: two(s => [s * .6, 1, 0]) } },
    ordi(t, c) {
      const p = base(t, { ...c, mou: 0 }), y = c.h / c.t + .038, u = cyc(t + (c.g || 0), 9), k = st(6, 6.5, u) * (1 - st(8.4, 9, u)), f = i => .006 * max(0, sin(t * 13 + i * 2.2)) * (1 - k);
      return { ...p, lean: .06, tp: .13 + .06 * sin(t * .6), ty: .05 * sin(t * .5), ma: [[-.06 + .012 * sin(t * 2.3), y + f(0), .215], mix([.06 + .012 * sin(t * 1.9), y + f(1), .215], [.15 + .012 * sin(t * 3), y, .2 + .012 * cos(t * 2.4)], k)], co: two(s => [s * .7, -.6, -.6]), no: two(s => [s * .1, 1, 0]) };
    },
    manger(t, c) {
      const p = base(t, { ...c, mou: 0 }), y = c.h / c.t + .06, u = cyc(t + (c.g || 0), 3.6), k = st(.7, 1.5, u) * (1 - st(2, 2.8, u)); p.lean = .12 - .02 * k; const b = bouche(p); return { ...p, tp: .34 - .28 * k, ty: 0, br: st(.75, 1, k) * .8, ma: [[-.09, y - .015, .205], mix([.055, y, .205], [b[0] + .045, b[1] - .035, b[2] + .05], k)], co: two(s => [s * .9, -.5, -.4]), no: [[-.2, 1, 0], mix([.6, .8, 0], [1, .1, .2], k)], ob: 'fourchette' };
    },
    boire(t, c) { const p = base(t, c), u = cyc(t + (c.g || 0), 6), k = st(.6, 1.5, u) * (1 - st(2.7, 3.6, u)), b = bouche(p); return { ...p, tp: .05 - .2 * k, ma: [p.ma[0], mix([.1, p.hy + .125, .19], [b[0] + .055, b[1] - .045, b[2] + .035], k)], co: [p.co[0], [1, -.7, -.2]], no: [p.no[0], [1, 0, .15]], ob: k > .7 ? 'tasse2' : 'tasse' } },
    lire(t, c) { const p = base(t, c), u = cyc(t + (c.g || 0), 8), k = st(6.6, 7, u) * (1 - st(7.4, 8, u)), y = p.hy + .155, a = [.075, y, .2]; return { ...p, lean: p.lean + .03, tp: .4, ty: .05 * sin(t * 1.7), ma: [[-.075, y, .2], mix(a, [-.02, y + .035, .19], k)], co: two(s => [s * .9, -.7, -.2]), no: two(s => [s * .8, -.6, .2]), ob: 'livre' } },
    tel(t, c) { const p = base(t, c), n = sin(t * .9) > 0 ? 1 : 0; return { ...p, tp: .06, ty: .12 * sin(t * .5), br: n * .7 * abs(sin(t * 8)), ma: [mix(p.ma[0], [-.12, p.hy + .11 + .02 * sin(t * 2.6), .16], n * .8), [.088, p.hy + .335, .05]], co: [p.co[0], [.9, -1, .35]], no: [p.no[0], [1, .1, -.3]], ob: 'tel' } },
    discuter(t, c) {
      const p = base(t, c), u = cyc(t, 9), moi = !c.b, k = moi ? st(0, .5, u) * (1 - st(4, 4.5, u)) : st(4.5, 5, u) * (1 - st(8.5, 9, u)), w = i => sin(t * (2.1 + i * .5) + i * 1.7 + (c.g || 0)), h = p.hy; const rep = c.s ? p.ma : two(s => [s * .075, h - .06, .115]);
      return { ...p, tp: .04 + (1 - k) * .07 * max(0, sin(t * 2.4)) * (sin(t * .7) > .3 ? 1 : 0), ty: (c.ty || 0) + .05 * sin(t * .8), tw: .04 * w(0) * k, br: k * (.25 + .75 * abs(sin(t * 9) * sin(t * 2.3))), ma: two(s => mix(rep[s < 0 ? 0 : 1], [s * (.1 + .035 * w(s + 1)), h + .115 + .045 * w(s + 2), .16 + .03 * w(s + 3)], k * (s > 0 ? 1 : .8))), co: two(s => [s * .8, -.8, -.4]), no: two(s => mix([s, .3, 0], [s * .5, -.5, -.2], k)) };
    },
    saluer(t, c) { const p = base(t, c), k = st(0, .45, t) * (1 - st((c.d || 2.6) - .5, c.d || 2.6, t)); return { ...p, tp: -.03, ty: c.ty || 0, br: k * .5, ma: [p.ma[0], mix(p.ma[1], [.17 + .035 * sin(t * 9), p.hy + .5, .07], k)], co: [p.co[0], mix(p.co[1], [1, -.5, 0], k)], no: [p.no[0], mix(p.no[1], [0, .1, -1], k)] } },
    attraper(t, c) { const p = debout(t, { ...c, calme: 1 }), y = clamp((c.h || 1900) / c.t - .06, .75, 1.14), k = st(0, .7, t) * (1 - .12 * max(0, sin(t * 1.3))); return { ...p, tp: -.35 * k, ma: [p.ma[0], mix(p.ma[1], [.1, y, .14], k)], co: [p.co[0], [.8, -.2, .3]], no: [p.no[0], [.8, .3, -.5]] } },
    atteindre(t, c) { const p = debout(t, { ...c, calme: 1 }), y = clamp((c.h || 1000) / c.t, .12, 1.1), b = clamp((.52 - y) / .4, 0, 1), k = st(0, .45, t) * (1 - st(1, 1.5, t)); return { ...p, hy: L(p.hy, .33, b * k), lean: L(p.lean, .1 + .55 * b, k), tp: .15 * k, pi: b ? two(s => [s * .07, .05, .02 + .03 * s]) : p.pi, ma: [p.ma[0], mix(p.ma[1], [.07, y, .25], k)], co: [p.co[0], [.8, -.7, -.2]], no: [p.no[0], [.6, .6, 0]] } },
    accroupi: (t, c) => ({ ...debout(t, c), hy: .205, as: 1, lean: .16, tp: .2, px: 0, pi: two(s => [s * .078, .058, .055 + .02 * s]), fp: [.18, .18], ge: two(s => [s * .32, .6, 1]), ma: two(s => [s * (.09 + .012 * sin(t * 2 + s)), .3 + .02 * sin(t * 2.6 + s), .24]), co: two(s => [s * .9, -.6, -.4]), no: two(s => [s * .3, 1, 0]) }),
    danser(t, c) { const p = debout(t, c), b = t * 2 * PI * .95, w = sin(b / 2), r = floor(cyc(t, 15.2) / 7.6); return { ...p, hy: .505 - .014 * abs(sin(b / 2)), px: .035 * w, lean: .04, tw: .22 * sin(b / 2 + .6), ty: .12 * w, tp: .05 * sin(b), pi: two(s => [s * .085, .05 + .025 * max(0, s * w), .012 * s]), fp: two(s => .4 * max(0, s * w)), ma: r ? two(s => [s * (.13 + .03 * sin(b)), .92 + .05 * sin(b / 2 + s), .1]) : two(s => [s * (.17 + .02 * cos(b)), .62 + .05 * s * w, .13 + .05 * sin(b / 2 + s)]), co: two(s => [s, -.7, -.2]), no: two(s => [s * .8, .4, -.2]) } },
    // allongé sur le dos : la tête est du côté du dossier
    allonge: (t, c) => { const p = debout(0, c); return { ...p, lean: sin(t * 1.2) * .006, ty: .12, tp: .12, px: 0, tw: 0, rx: -PI / 2, ly: c.s / c.t + .066, pi: two(s => [s * .05, .055, -.012]), fp: [.55, .5], ma: [[-.155, .5, .03], [.05, .6, .088]], co: [[-1, 0, .1], [1, 0, -.1]], no: [[0, 0, 1], [.1, 0, 1]] } },
    transat: (t, c) => { const hy = c.s / c.t + .068; return { ...debout(0, c), hy, as: 1, lean: -.72 + sin(t * 1.2) * .006, tp: .12, ty: .1 * sin(t * .2), px: 0, tw: 0, pi: two(s => [s * .055, hy - .012, .462]), fp: [-1.1, -1.15], ge: two(s => [s * .1, 1, .1]), ma: two(s => [s * .06, hy + .125, .02]), co: two(s => [s, -.4, .1]), no: two(s => [0, .9, .4]) } },
    nager(t, c) { const a = t * 3.1, p = debout(0, c), hy = p.hy, S = hy + .24; return { ...p, lean: -.12, tw: .22 * sin(a), ty: 0, tp: -.62, px: 0, rx: 1.5, ly: c.s / c.t, pi: two(s => [s * .045, .06, -.02 + .045 * s * sin(t * 9)]), fp: [.9, .9], ge: two(s => [s * .1, 0, 1]), ma: two(s => { const q = a + (s > 0 ? PI : 0), z = sin(q); return [s * (.12 + .05 * max(0, -z)), S + .29 * cos(q), z > 0 ? .27 * z : .17 * z] }), co: two(s => [s, .1, -.2]), no: two(s => [s * .2, 0, -1]) } }
  };
  // ----- articulations -----
  function ik(A, C, l1, l2, pole) { let w = V(C, A, -1), d = Math.hypot(...w) || .001; const m = (l1 + l2) * .9985, lo = abs(l1 - l2) + .02; if (d > m || d < lo) { const k = (d > m ? m : lo) / d; w = w.map(v => v * k); d *= k; C = V(A, w) } const u = w.map(v => v / d), a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(max(0, l1 * l1 - a * a)), v = nrm(V(pole, u, -dot(pole, u))); return [V(V(A, u, a), v, h), C] }
  // buste qui se plie à la taille et tourne aux épaules
  const plie = (v, p) => { const a = p.lean * st(-.04, .14, v[1]), b = p.tw * st(-.02, .22, v[1]); let [x, y, z] = v; if (b) [x, z] = [x * cos(b) + z * sin(b), z * cos(b) - x * sin(b)]; return a ? [x, y * cos(a) - z * sin(a), y * sin(a) + z * cos(a)] : [x, y, z] };
  function corps(o, p) {
    const m = Corps.mes(o), O = [p.px, p.hy, p.pz], ot = p.tw, J = [-1, 1].map((s, i) => {
      const hip = [p.px + s * .046, p.hy - .005, p.pz], [K, A] = ik(hip, p.pi[i], .2405, .2355, p.ge[i]), S = V(O, plie([s * .098 * m.wd, m.sh, -.002], p)), [E, W] = ik(S, p.ma[i], .177, .158, p.co[i]), T = nrm(V(W, S, -1)); return { hip, K, A, S, E, W, sd: abs(T[0]) > .72 ? [0, 0, 1] : [1, 0, 0], N0: p.no[i], fp: p.fp[i] }
    }); return { J, O, cou: [0, m.hc[1] - .058 * m.HS, .004] };
  }
  return { G, debout, assis, base, marche, pivote, mix, corps, plie, st, FOU };
})();
