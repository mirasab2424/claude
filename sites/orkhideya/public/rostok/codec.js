// Ссылка на росток: ?k=… . Порядок списков не менять, новое — только в конец: иначе в старых ссылках вырастет не то.
export const PLANTS = ['rose', 'orchid', 'tulip', 'sunflower', 'lily', 'peony', 'camomile'];
export const TONES = ['red', 'blush', 'white', 'lilac', 'sunny'];
export const POTS = ['terracotta', 'white', 'emerald', 'navy', 'wine', 'stone'];
export const SCENES = ['morning', 'day', 'evening', 'snow'];
export const DAYS = [3, 5, 7];
export const LISTS = [['plant', PLANTS], ['tone', TONES], ['pot', POTS], ['scene', SCENES], ['days', DAYS]];
export const LIMIT = { name: 24, from: 30, note: 160 };
/** Готовая записка едет одним знаком, а текст берётся на языке получателя. */
export const READY = '\u0001';
const b64 = (a) => btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), cut = (x, n) => [...String(x || '').normalize('NFC').replace(/\0/g, '')].slice(0, n).join('').trim();
/** day — день, когда цветок распустится: номер дня с 1 января 1970 года по местному календарю. notes — записки по дням. */
export function encode(st) {
  const d = Math.max(0, Math.min(0xffffff, Math.round(st.day))), notes = Array.from({ length: st.days }, (_, i) => (st.notes[i] === READY ? READY : cut(st.notes[i], LIMIT.note)));
  return b64([1, ...LISTS.map(([k, l]) => Math.max(0, l.indexOf(st[k]))), d >> 16, (d >> 8) & 255, d & 255, ...new TextEncoder().encode([cut(st.name, LIMIT.name), cut(st.from, LIMIT.from), ...notes].join('\0'))]);
}
export function decode(k) {
  try {
    const a = Uint8Array.from(atob(String(k).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)), n = LISTS.length; if (a[0] !== 1 || a.length < n + 5) return null; const st = {};
    for (let i = 0; i < n; i++) { const [key, l] = LISTS[i], v = l[a[1 + i]]; if (v === undefined) return null; st[key] = v; }
    st.day = (a[n + 1] << 16) | (a[n + 2] << 8) | a[n + 3]; const [name, from, ...notes] = new TextDecoder('utf-8', { fatal: true }).decode(a.slice(n + 4)).split('\0'); if (!name || notes.length !== st.days) return null;
    return { ...st, name: [...name].slice(0, LIMIT.name).join(''), from: [...from].slice(0, LIMIT.from).join(''), notes: notes.map((x) => [...x].slice(0, LIMIT.note).join('')) };
  } catch { return null; }
}
/** Номер дня по местному календарю и обратно. */
export const dayOf = (d = new Date()) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
export const dateOf = (n) => { const d = new Date(n * 864e5); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); };
/** Какой сегодня день роста: 0 — ещё не посажен, days — цветок распустился. */
export const stage = (st, today = dayOf()) => Math.max(0, Math.min(st.days, st.days - (st.day - today)));
