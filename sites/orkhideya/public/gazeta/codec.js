// Ссылка на газету: ?k=… . Порядок в списках не менять, новое — только в конец: иначе старые газеты откроются другими.
export const LISTS = { style: ['cream', 'rose', 'mint', 'sky', 'wine'], topic: ['birthday', 'wedding', 'love', 'mother', 'success'], title: ['today', 'main', 'hello'], pic: ['blush', 'white', 'red', 'sun', 'spring', 'sky', 'wine', 'orchid'] };
export const KEYS = Object.keys(LISTS), MIN = 2, MAX = 4, LIMIT = { name: 24, from: 30, h: 48, b: 240 }, ZERO = Date.UTC(2000, 0, 1), LAST = 65535;
const b64 = (a) => btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const cut = (x, n) => [...String(x || '').normalize('NFC').replace(/[\0\r]/g, '').replace(/\s+/g, ' ')].slice(0, n).join('').trim();
/** Дата «2026-12-25» ↔ число дней от 2000 года. */
export const toDay = (s) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''), t = m && Date.UTC(+m[1], m[2] - 1, +m[3]), d = m ? Math.round((t - ZERO) / 864e5) : -1; return d >= 0 && d <= LAST && fromDay(d) === s ? d : -1; };
export const fromDay = (d) => new Date(ZERO + d * 864e5).toISOString().slice(0, 10);
/** Байты: версия, списки, дата (2), число заметок, маска готовых заметок, затем через 0: имя, от кого, свои заметки (заголовок, текст).
    Готовая заметка хранится одним битом: её текст берётся из texts.js по поводу и месту, поэтому там порядок тоже не менять. */
export function encode(st) {
  const day = Math.max(0, toDay(st.date)), notes = st.notes.slice(0, MAX), mask = notes.reduce((m, x, i) => m | (x ? 0 : 1 << i), 0);
  return b64([1, ...KEYS.map((k) => Math.max(0, LISTS[k].indexOf(st[k]))), day >> 8, day & 255, notes.length, mask, ...new TextEncoder().encode([cut(st.name, LIMIT.name), cut(st.from, LIMIT.from), ...notes.filter(Boolean).flatMap((x) => [cut(x.h, LIMIT.h), cut(x.b, LIMIT.b)])].join('\0'))]);
}
/** notes: null — готовая заметка, { h, b } — своя. */
export function decode(k) {
  try {
    const a = Uint8Array.from(atob(String(k).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)), st = {}; if (a[0] !== 1) return null; if (!KEYS.every((q, i) => (st[q] = LISTS[q][a[i + 1]]))) return null;
    const i = 1 + KEYS.length, n = a[i + 2], mask = a[i + 3]; if (!(n >= MIN && n <= MAX) || mask >> n) return null; const t = new TextDecoder('utf-8', { fatal: true }).decode(a.slice(i + 4)).split('\0'), name = cut(t[0], LIMIT.name); if (!name) return null; let j = 2;
    const notes = Array.from({ length: n }, (_, q) => (mask >> q & 1 ? null : { h: cut(t[j++], LIMIT.h), b: cut(t[j++], LIMIT.b) })); if (t.length !== j || notes.some((x) => x && !x.h && !x.b)) return null; return { ...st, date: fromDay(a[i] << 8 | a[i + 1]), name, from: cut(t[1], LIMIT.from), notes };
  } catch { return null; }
}
