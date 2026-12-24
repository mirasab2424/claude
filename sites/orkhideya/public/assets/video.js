/* Ролик для сторис: запись холста со звуком прямо в браузере. Общий модуль для shar/ и imya/. */
const TYPES = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'];
/** Пустая строка — браузер записывать не умеет, кнопку показывать не нужно. */
export const mime = (window.MediaRecorder && HTMLCanvasElement.prototype.captureStream && TYPES.find((t) => MediaRecorder.isTypeSupported(t))) || '';
export const ext = mime.includes('mp4') ? 'mp4' : 'webm';
/** Пишет seconds секунд. draw(ctx, секунда, шаг) рисует кадр, voice — звуковая дорожка или null, start() зовётся, когда запись пошла. */
export async function record({ w, h, seconds, draw, voice = null, start = () => {} }) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, 0, 0);
  const stream = c.captureStream(30); if (voice) stream.addTrack(voice);
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 7e6 }), parts = []; rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); }; const end = new Promise((ok, no) => { rec.onstop = ok; rec.onerror = no; });
  try {
    rec.start(500); start(); const t0 = performance.now(); let last = t0;
    await new Promise((ok, no) => {
      const hide = () => { if (document.hidden) no(new Error('страницу свернули')); }; document.addEventListener('visibilitychange', hide);
      const step = (now) => { try { const t = Math.max(0, now - t0) / 1000; draw(g, t, Math.min(0.6, Math.max(0, (now - last) / 1000))); last = now; if (t < seconds) requestAnimationFrame(step); else { document.removeEventListener('visibilitychange', hide); ok(); } } catch (e) { no(e); } };
      hide(); requestAnimationFrame(step);
    });
  } finally { if (rec.state !== 'inactive') rec.stop(); }
  await end; for (const t of stream.getTracks()) t.stop(); const b = new Blob(parts, { type: mime }); if (b.size < 20000) throw new Error('пустое видео'); return b;
}
/** Файл человеку: на телефоне — меню «Поделиться», на компьютере — загрузка. box — строка состояния, take — подпись запасной кнопки. */
export async function give(b, name, { box, take, done }) {
  const f = new File([b], name, { type: b.type.split(';')[0] });
  if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer:coarse)').matches) {
    box.textContent = ''; try { await navigator.share({ files: [f] }); } catch (e) {
      if (e.name !== 'AbortError') { // пока готовили файл, браузер забыл о нажатии: просим нажать ещё раз
        const a = Object.assign(document.createElement('button'), { type: 'button', className: 'btn', textContent: take, onclick: () => navigator.share({ files: [f] }).then(() => { box.textContent = ''; }, () => {}) }); box.replaceChildren(a);
      }
    } return;
  }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(b), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); box.textContent = done;
}
