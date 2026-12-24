// «Мои подарки»: ссылки, которые человек отправил, скопировал или напечатал. Список лежит только в его браузере.
const KEY = 'moi-podarki', MAX = 40;
export function all() { try { const a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a.filter((x) => x && typeof x.u === 'string' && typeof x.s === 'string') : []; } catch { return []; } }
const write = (a) => { try { localStorage.setItem(KEY, JSON.stringify(a.slice(0, MAX))); } catch {} };
/** Запомнить подарок и вернуть его ссылку. Тот же подарок, поправленный в течение часа, заменяет прежний. */
export function keep(section, name, url) {
  const now = Date.now(), n = String(name || '').trim().slice(0, 40); write([{ s: section, n, u: url, t: now }, ...all().filter((x) => x.u !== url && !(x.s === section && x.n === n && now - x.t < 36e5))]); return url;
}
export function drop(url) { write(all().filter((x) => x.u !== url)); }
