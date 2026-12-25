// Ссылка на билет: ?k=… . Порядок в списках не менять, новое — только в конец: иначе старые билеты откроются другими.
export const LISTS = { style: ['wine', 'powder', 'ivory', 'emerald', 'sky'], kind: ['dinner', 'cinema', 'walk', 'theatre', 'trip', 'own'] };
export const KEYS = Object.keys(LISTS), TEXTS = ['name', 'from', 'title', 'place', 'wear', 'text'], LIMIT = { name: 18, from: 30, title: 28, place: 60, wear: 60, text: 140 };
const b64 = (a) => btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const cut = (x, n) => [...String(x || '').normalize('NFC').replace(/[\0\r]/g, '').replace(/\s+/g, ' ')].slice(0, n).join('').trim();
/** Дата 'ГГГГ-ММ-ДД' и время 'ЧЧ:ММ' существуют. Годы 2000–2255: год лежит в одном байте. */
export function real(date, time) {
  const d = /^(\d{4})-(\d\d)-(\d\d)$/.exec(date), t = /^(\d\d):(\d\d)$/.exec(time); if (!d || !t) return false;
  const [y, m, q] = d.slice(1).map(Number), x = new Date(Date.UTC(y, m - 1, q)); return y >= 2000 && y <= 2255 && x.getUTCMonth() === m - 1 && x.getUTCDate() === q && +t[1] < 24 && +t[2] < 60;
}
/** Байты: версия, оформление, повод, год-2000, месяц, день, час, минута, затем тексты через 0. */
export const encode = (st) => { const [y, m, d] = st.date.split('-').map(Number), [h, i] = st.time.split(':').map(Number); return b64([1, ...KEYS.map((k) => Math.max(0, LISTS[k].indexOf(st[k]))), y - 2000, m, d, h, i, ...new TextEncoder().encode(TEXTS.map((k) => cut(st[k], LIMIT[k])).join('\0'))]); };
export function decode(k) {
  try {
    const a = Uint8Array.from(atob(String(k).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)); if (a[0] !== 1) return null;
    const st = {}; if (!KEYS.every((q, i) => (st[q] = LISTS[q][a[i + 1]]))) return null; const n = 1 + KEYS.length, two = (x) => String(x).padStart(2, '0');
    st.date = `${2000 + a[n]}-${two(a[n + 1])}-${two(a[n + 2])}`; st.time = `${two(a[n + 3])}:${two(a[n + 4])}`; if (!real(st.date, st.time)) return null;
    const t = new TextDecoder('utf-8', { fatal: true }).decode(a.slice(n + 5)).split('\0'); TEXTS.forEach((q, i) => { st[q] = cut(t[i], LIMIT[q]); }); return st.name && (st.kind !== 'own' || st.title) ? st : null;
  } catch { return null; }
}
