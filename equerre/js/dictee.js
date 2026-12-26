// Dictée : la voix devient du texte, dans un champ ou dans une note attachée au meuble ou au plan
// En ligne : service « dictation » de la page. Sur Android : reconnaissance vocale de l'appareil (Natif.dicter). Aucun son n'est gardé.
IC.micro = 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6';
const Di = (() => {
  let on = null, non = false; const nat = () => typeof window.Natif?.dicter === 'function', ok = () => nat() || !!CAP.dictation && !non, up = () => document.body.classList.toggle('dic', ok());
  const glue = (a, b) => { a = a.replace(/\s+$/, m => m.includes('\n') ? m : ''); b = b.trim(); if (!b) return a; const s = !a || /[.!?\n]$/.test(a.trimEnd()) || !a.trim(); return a + (a && !a.endsWith('\n') ? ' ' : '') + (s ? b[0].toUpperCase() + b.slice(1) : b) };
  // h : { text(t, provisoire), end(raison) } ; doit être appelé directement par le toucher
  function start(h) {
    if (on) stop(); if (!ok()) { toast('La dictée n’est pas disponible ici. Essayez le micro de votre clavier.', 5000); return false }
    if (nat()) { on = { h, nat: 1 }; try { Natif.dicter() } catch { on = null; return false } return true }
    const d = CAP.dictation, off = [], me = on = { h, off, stop: () => d.stop() }, end = r => { if (on !== me) return; on = null; off.forEach(f => { try { f?.() } catch { } }); h.end(r) }; let run = false;
    try { off.push(d.onPartial(({ text }) => on === me && h.text(text, true)), d.onFinal(({ text }) => on === me && h.text(text, false)), d.onState(({ state, reason }) => { if (on !== me) return; if (state === 'listening') { run = true; h.live?.() } else if (state === 'idle' && run) setTimeout(() => end(reason), 60) })) } catch { }
    Promise.resolve().then(() => 0); let p; try { p = d.start() } catch (e) { p = Promise.reject(e) } Promise.resolve(p).then(() => { run = true }, e => { if (e?.code === 'not_granted') { non = true; up() } if (e?.code !== 'dismissed') toast(e?.code === 'not_granted' ? 'Micro refusé. Vous pouvez taper le texte, ou utiliser le micro de votre clavier.' : 'La dictée n’a pas démarré. Réessayez, ou utilisez le micro de votre clavier.', 6000); end('error') }); return true;
  }
  async function stop() { const m = on; if (!m) return; if (m.nat) return; try { await m.stop() } catch { } setTimeout(() => { if (on === m) { on = null; m.off.forEach(f => { try { f?.() } catch { } }); m.h.end('stopped') } }, 400) }
  // réponse de la reconnaissance vocale d'Android ; vide si la personne a renoncé
  window.dictee = t => { const m = on; if (!m?.nat) return; on = null; if (t) m.h.text(String(t), false); m.h.end(t ? 'stopped' : 'dismissed') };
  // note dictée : texte visible et corrigeable avant de l'enregistrer
  function note(title, hint, cb) {
    let base = '', live = false; const T = () => $('#dit'), st = () => { const b = $('#dib'); if (!b) return; b.innerHTML = ic('micro') + (live ? 'Arrêter' : base ? 'Continuer à dicter' : 'Dicter'); b.classList.toggle('rec', live); $('#dis').textContent = live ? 'J’écoute…' : hint }, h = { live() { live = true; st() }, text(t, p) { const e = T(); if (!e) return stop(); const v = glue(base, t); e.value = v; if (!p) base = v }, end() { live = false; if (T()) base = T().value; st() } };
    let neuf = true; const go = () => { if (live) return stop(); base = neuf ? '' : T()?.value ?? ''; neuf = false; if (start(h)) { live = !nat(); st() } }; const o = go();
    dialog(title, `<p id="dis" class="hint"></p><label class="f">Texte de la note<textarea id="dit" rows="5" maxlength="2000"></textarea></label><footer><button type="button" class="b" id="dib"></button><button class="b pri" id="div">Enregistrer</button></footer>`, d => { st(); T().oninput = () => { if (!live) base = T().value }; $('#dib', d).onclick = go; $('#div', d).onclick = async () => { if (live) await stop(); setTimeout(() => { const v = (T()?.value || '').trim(); d.close(); if (v) cb(v) }, live ? 450 : 0) }; d.addEventListener('close', () => { if (on) stop() }) });
  }
  function click(k) {
    if (k === 'furn') { const f = F0(); if (f) note(`Note sur « ${f.name} »`, 'Dites ce qu’il faut retenir. Le texte ira dans les notes du meuble et sur son plan.', v => { edit(() => f.notes = [(f.notes || '').trim(), v].filter(Boolean).join('\n')); toast('Note ajoutée au meuble.', 4000, ['Voir', () => { openD.gen = true; selA = []; selE = null; drawM(); setTimeout(() => $('[id="f.notes"]')?.scrollIntoView({ block: 'center' }), 30) }]) }) }
    if (k === 'plan') { if (P.room.lk) return toast('Le plan est bloqué. Débloquez-le pour ajouter une note.', 5000); note('Note sur le plan', 'Dites ce qu’il faut retenir, puis touchez l’endroit concerné.', v => Ty.add(v)) }
  }
  document.addEventListener('click', e => { const k = e.target.closest?.('[data-mic]')?.dataset.mic; if (k) click(k) });
  // micro flottant à côté du champ de texte en cours, dans Équerre comme dans les applis reliées
  function watch(doc) {
    const W = doc.defaultView; let el = null, b = null, live = false; const text = e => e?.matches?.('textarea, input') && !e.readOnly && (e.tagName === 'TEXTAREA' && e.id !== 'dit' || (!e.type || e.type === 'text') && !/decimal|numeric|tel/.test(e.inputMode || '') && (e.id === 'askv' || e.id === 'r.cap' || e.dataset.dic !== undefined));
    const place = () => { if (!b || !el?.isConnected) return hide(); const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > W.innerHeight) { b.style.visibility = 'hidden'; return } b.style.visibility = ''; b.style.left = r.right - 46 + 'px'; b.style.top = (el.tagName === 'TEXTAREA' ? r.bottom - 46 : r.top + r.height / 2 - 20) + 'px' }, hide = () => { if (live) return; b?.remove(); b = null; el = null };
    doc.addEventListener('focusin', e => { if (!ok() || !text(e.target)) return; if (live) return; hide(); el = e.target; b = doc.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Dicter'); b.dataset.dimic = '1'; b.style.cssText = 'position:fixed;z-index:2147483000;width:40px;height:40px;border-radius:20px;border:0;background:#1d4f91;color:#fff;display:grid;place-items:center;padding:0;box-shadow:0 1px 5px #0005'; b.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="${IC.micro}"/></svg>`; b.addEventListener('pointerdown', x => x.preventDefault()); b.addEventListener('mousedown', x => x.preventDefault()); b.onclick = tap; (el.closest('dialog') || doc.body).append(b); place() });
    doc.addEventListener('focusout', () => setTimeout(() => { if (doc.activeElement !== el) hide() }, 200)); doc.addEventListener('scroll', place, true); W.addEventListener('resize', place);
    function tap(x) {
      x.preventDefault(); x.stopPropagation(); if (live) return stop(); const id = el.id, me = el, at = () => me.isConnected ? me : id && doc.getElementById(id) || me; let base = me.value; const paint = () => { if (b) b.style.background = live ? '#c4301c' : '#1d4f91' };
      const r = start({ live() { live = true; paint() }, text(t, p) { const e = at(), v = glue(base, t); e.value = e.maxLength > 0 ? v.slice(0, e.maxLength) : v; if (!p) base = e.value; e.dispatchEvent(new W.Event('input', { bubbles: true })); place() }, end() { live = false; paint(); const e = at(); e.dispatchEvent(new W.Event('change', { bubbles: true })); if (!me.isConnected) hide() } }); if (r) { live = true; paint() }
    }
  }
  watch(document); addEventListener('DOMContentLoaded', up); if (document.body) up();
  return { start, stop, note, watch, up, ok, glue };
})();
window.Di = Di;
