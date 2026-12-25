// Ссылка на благодарность: ?k=… . Порядок в списках не менять, новое — только в конец: иначе старые листы откроются другими.
export const LISTS = { style: ['ivory', 'powder', 'wine', 'emerald', 'sky'], side: ['tall', 'wide'] };
export const KEYS = Object.keys(LISTS), LIMIT = { name: 40, from: 40, text: 300 };
const b64 = (a) => btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), Z = Date.UTC(2000, 0, 1), DAY = 864e5;
export const cut = (x, n) => [...String(x || '').normalize('NFC').replace(/[\0\r]/g, '').replace(/\s+/g, ' ')].slice(0, n).join('').trim();
/** Дата «2026-12-25» ↔ номер дня с 2000 года; 0 — без даты. */
export const toNum = (d) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(d || ''), n = m ? (Date.UTC(+m[1], m[2] - 1, +m[3]) - Z) / DAY : 0; return n > 0 && n < 65536 && toDate(n) === d ? n : 0; };
export const toDate = (n) => (n ? new Date(Z + n * DAY).toISOString().slice(0, 10) : '');
/** Байты: версия, оформление, сторона, дата (2 байта), затем через 0: имя, от кого, текст. */
export const encode = (st) => { const n = toNum(st.date); return b64([1, ...KEYS.map((k) => Math.max(0, LISTS[k].indexOf(st[k]))), n >> 8, n & 255, ...new TextEncoder().encode(['name', 'from', 'text'].map((k) => cut(st[k], LIMIT[k])).join('\0'))]); };
export function decode(k) {
  try {
    const a = Uint8Array.from(atob(String(k).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)), st = {}, i = 1 + KEYS.length; if (a[0] !== 1 || a.length < i + 3 || !KEYS.every((q, j) => (st[q] = LISTS[q][a[j + 1]]))) return null;
    const p = new TextDecoder('utf-8', { fatal: true }).decode(a.slice(i + 2)).split('\0'); if (p.length !== 3) return null; const [name, from, text] = p; st.date = toDate(a[i] * 256 + a[i + 1]);
    for (const [q, v] of Object.entries({ name, from, text })) st[q] = cut(v, LIMIT[q]); return st.name && st.text ? st : null;
  } catch { return null; }
}
