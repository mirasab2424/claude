// Ссылка на «Семейное дерево»: ?k=… . Порядок STYLES и GENS не менять, новое — только в конец: иначе старые деревья откроются другими.
export const STYLES = ['cream', 'powder', 'emerald', 'wine'], GENS = ['elders', 'parents', 'kids', 'grand'], MIN = 2, MAX = 16, LIMIT = { title: 30, from: 30, text: 180, name: 18 };
export const cut = (x, n) => [...String(x || '').normalize('NFC').replace(/[\0\r]/g, '').replace(/\s+/g, ' ').trim()].slice(0, n).join('').trim();
/** «Роза, Серик; Айша» → ['Роза', 'Серик', 'Айша'] */
export const names = (s) => String(s || '').split(/[,;\n]/).map((x) => cut(x, LIMIT.name)).filter(Boolean);
/** Не больше MAX имён на всё дерево: лишние отпадают с конца. */
export const clean = (gens) => { let left = MAX; return GENS.map((_, i) => { const a = (gens?.[i] || []).map((x) => cut(x, LIMIT.name)).filter(Boolean).slice(0, left); left -= a.length; return a; }); };
export const count = (gens) => gens.reduce((n, a) => n + a.length, 0);
/** Байты: версия, оформление, сдвиг цветов, число имён в четырёх поколениях, затем через 0: название, от кого, слова, имена. */
export function encode(st) {
  const g = clean(st.gens), a = [1, Math.max(0, STYLES.indexOf(st.style)), (st.shift || 0) & 15, ...g.map((x) => x.length), ...new TextEncoder().encode([cut(st.title, LIMIT.title), cut(st.from, LIMIT.from), cut(st.text, LIMIT.text), ...g.flat()].join('\0'))];
  return btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function decode(k) {
  try {
    const a = Uint8Array.from(atob(String(k).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)), n = [...a.slice(3, 7)], all = n.reduce((x, y) => x + y, 0); if (a[0] !== 1 || !STYLES[a[1]] || a[2] > 15 || n.length < 4 || all < MIN || all > MAX) return null;
    const [title, from, text, ...rest] = new TextDecoder('utf-8', { fatal: true }).decode(a.slice(7)).split('\0'); if (rest.length !== all) return null;
    const gens = clean(n.map((q) => rest.splice(0, q))); return count(gens) === all && cut(title, LIMIT.title) ? { style: STYLES[a[1]], shift: a[2], title: cut(title, LIMIT.title), from: cut(from, LIMIT.from), text: cut(text, LIMIT.text), gens } : null;
  } catch { return null; }
}
