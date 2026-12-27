// Fichier vidéo : images encodées une par une par l'appareil, puis rangées dans un MP4 lisible partout
const Mp4 = (() => {
  const u8 = (...a) => new Uint8Array(a), u16 = v => u8(v >> 8 & 255, v & 255), u32 = v => u8(v >>> 24, v >> 16 & 255, v >> 8 & 255, v & 255), S = s => new TextEncoder().encode(s), Z = n => new Uint8Array(n);
  const cat = L => { const o = new Uint8Array(L.reduce((n, a) => n + a.length, 0)); let i = 0; for (const a of L) { o.set(a, i); i += a.length } return o }, box = (t, ...L) => { const c = cat(L); return cat([u32(c.length + 8), S(t), c]) }, full = (t, v, f, ...L) => box(t, u32(v << 24 | f), ...L), MX = cat([0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].map(u32));
  const bytes = b => b instanceof ArrayBuffer ? new Uint8Array(b) : new Uint8Array(b.buffer, b.byteOffset, b.byteLength);
  // o : { w, h, fps, codec, desc : configuration du décodeur, col : couleurs, S : [{ d : octets, k : image clé }] }
  function mux(o) {
    const TS = 90000, dt = Math.round(TS / o.fps), n = o.S.length, D = n * dt, avc = /^avc1/.test(o.codec), ms = Math.round(n / o.fps * 1000); let conf;
    if (avc) conf = box('avcC', bytes(o.desc)); else { const [, p, l, d] = o.codec.split('.').map(v => parseInt(v, 10)); conf = full('vpcC', 1, 0, u8(p, l, d << 4 | 1 << 1, 1, 1, 1), u16(0)) }
    const P = { bt709: 1, bt470bg: 5, smpte170m: 6 }, T = { bt709: 1, smpte170m: 6, 'iec61966-2-1': 13 }, M = { rgb: 0, bt709: 1, bt470bg: 5, smpte170m: 6 }, c = o.col, col = c && P[c.primaries] && M[c.matrix] ? [box('colr', S('nclx'), u16(P[c.primaries]), u16(T[c.transfer] || 1), u16(M[c.matrix]), u8(c.fullRange ? 128 : 0))] : [];
    const ent = box(avc ? 'avc1' : 'vp09', Z(6), u16(1), Z(16), u16(o.w), u16(o.h), u32(0x480000), u32(0x480000), Z(4), u16(1), Z(32), u16(24), u16(0xffff), conf, ...col), K = o.S.flatMap((s, i) => s.k ? [i + 1] : []);
    const ftyp = box('ftyp', S('isom'), u32(512), S('isomiso2' + (avc ? 'avc1' : 'vp09') + 'mp41')), moov = at => box('moov', full('mvhd', 0, 0, Z(8), u32(1000), u32(ms), u32(0x10000), u16(256), Z(10), MX, Z(24), u32(2)), box('trak', full('tkhd', 0, 3, Z(8), u32(1), Z(4), u32(ms), Z(8), u16(0), u16(0), u16(0), Z(2), MX, u32(o.w << 16), u32(o.h << 16)), box('mdia', full('mdhd', 0, 0, Z(8), u32(TS), u32(D), u16(0x55c4), u16(0)), full('hdlr', 0, 0, Z(4), S('vide'), Z(12), S('Equerre'), Z(1)), box('minf', full('vmhd', 0, 1, Z(8)), box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))), box('stbl', full('stsd', 0, 0, u32(1), ent), full('stts', 0, 0, u32(1), u32(n), u32(dt)), full('stss', 0, 0, u32(K.length), ...K.map(u32)), full('stsc', 0, 0, u32(1), u32(1), u32(n), u32(1)), full('stsz', 0, 0, u32(0), u32(n), ...o.S.map(s => u32(s.d.length))), full('stco', 0, 0, u32(1), u32(at)))))));
    const at = ftyp.length + moov(0).length + 8, sz = o.S.reduce((a, s) => a + s.d.length, 0); return new Blob([ftyp, moov(at), u32(sz + 8), S('mdat'), ...o.S.map(s => s.d)], { type: 'video/mp4' });
  }
  async function codec(w, h, fps, br) {
    if (!window.VideoEncoder || !window.VideoFrame) return null; const big = w * h > 1300000; for (const c of [...(big ? ['avc1.640028', 'avc1.4d0028', 'avc1.420028'] : ['avc1.64001f', 'avc1.4d001f', 'avc1.42001f']), big ? 'vp09.00.40.08' : 'vp09.00.31.08']) for (const hw of ['prefer-hardware', 'no-preference']) { const q = { codec: c, width: w, height: h, framerate: fps, bitrate: br, hardwareAcceleration: hw, latencyMode: 'quality', ...(/^avc/.test(c) ? { avc: { format: 'avc' } } : {}) }; try { if ((await VideoEncoder.isConfigSupported(q)).supported) return q } catch { } } return null;
  }
  // cv : toile de la vidéo ; img(i) la dessine ; on(fraction) : avancement ; stop() : vrai pour arrêter
  async function film(cv, N, fps, img, on, stop) {
    const w = cv.width, h = cv.height, br = Math.round(w * h * fps * .19), q = await codec(w, h, fps, br); if (!q) return direct(cv, N, fps, img, on, stop, br);
    const S = []; let desc = null, col = null, err = null; const enc = new VideoEncoder({ output(c, m) { const d = new Uint8Array(c.byteLength); c.copyTo(d); S.push({ d, k: c.type === 'key' }); const f = m?.decoderConfig; if (f?.description && !desc) desc = bytes(f.description).slice(); if (f?.colorSpace) col ||= f.colorSpace }, error: e => err = e }); enc.configure(q);
    try {
      for (let i = 0; i < N; i++) { if (stop()) return null; img(i); const f = new VideoFrame(cv, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) }); enc.encode(f, { keyFrame: i % (fps * 2) === 0 }); f.close(); on((i + 1) / N); do await new Promise(r => setTimeout(r)); while (!err && enc.encodeQueueSize > 6); if (err) throw err }
      await enc.flush(); if (err) throw err; if (/^avc/.test(q.codec) && !desc) throw Error('codec'); return { blob: mux({ w, h, fps, codec: q.codec, desc, col, S }), ext: 'mp4', codec: q.codec };
    } finally { try { enc.close() } catch { } }
  }
  // appareil sans encodeur image par image : enregistrement en temps réel
  async function direct(cv, N, fps, img, on, stop, br) {
    const ty = window.MediaRecorder && ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)); if (!ty || !cv.captureStream) throw Error('video'); const st = cv.captureStream(fps), r = new MediaRecorder(st, { mimeType: ty, videoBitsPerSecond: br }), C = []; r.ondataavailable = e => e.data.size && C.push(e.data); const end = new Promise(k => r.onstop = k); img(0); r.start(500); const t0 = performance.now(); let i = 0, ko = false;
    while (i < N) { if (stop()) { ko = true; break } img(i); on((i + 1) / N); await new Promise(k => setTimeout(k, 1000 / fps / 2)); const n = Math.floor((performance.now() - t0) / 1000 * fps); if (n <= i) await new Promise(k => setTimeout(k, 1000 / fps / 2)); i = Math.max(i + 1, n) } r.stop(); await end; st.getTracks().forEach(t => t.stop()); return ko ? null : { blob: new Blob(C, { type: ty.split(';')[0] }), ext: /mp4/.test(ty) ? 'mp4' : 'webm', codec: ty };
  }
  return { mux, codec, film };
})();
