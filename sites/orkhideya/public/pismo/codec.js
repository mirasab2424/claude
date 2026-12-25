// Ссылка на письмо в бутылке: ?k=… . Порядок в списках не менять, новое — только в конец: иначе старые письма откроются другими.
export const LISTS = { place: ['sunset', 'night', 'morning'], herbs: ['rose', 'meadow', 'lavender'] };
export const KEYS = Object.keys(LISTS), LIMIT = { name: 18, from: 30, text: 400 };
const b64 = (a) => btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const cut = (x, n, lines) => { const s = String(x || '').normalize('NFC').replace(/[\0\r]/g, ''); return [...(lines ? s.replace(/\n{3,}/g, '\n\n') : s.replace(/\n/g, ' '))].slice(0, n).join('').trim(); };
const clean = (o) => ({ name: cut(o.name, LIMIT.name), from: cut(o.from, LIMIT.from), text: cut(o.text, LIMIT.text, true) });
/** Байты: версия, место, цветы, затем через 0: имя, от кого, письмо. */
export const encode = (st) => { const c = clean(st); return b64([1, ...KEYS.map((k) => Math.max(0, LISTS[k].indexOf(st[k]))), ...new TextEncoder().encode([c.name, c.from, c.text].join('\0'))]); };
export function decode(k) {
  try {
    const a = Uint8Array.from(atob(String(k).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)), st = {}; if (a[0] !== 1) return null;
    if (!KEYS.every((q, i) => (st[q] = LISTS[q][a[i + 1]]))) return null;
    const [name, from, text] = new TextDecoder('utf-8', { fatal: true }).decode(a.slice(1 + KEYS.length)).split('\0'), c = clean({ name, from, text }); return c.name && c.text ? { ...st, ...c } : null;
  } catch { return null; }
}
