// Ссылка на приглашение: ?k=… . Порядок списков не менять, новое — только в конец: иначе старые ссылки покажут не то.
export const STYLES = ['powder', 'ivory', 'emerald', 'wine', 'sky'];
export const EVENTS = ['wedding', 'uzatu', 'tusau', 'sundet', 'besik', 'birthday', 'jubilee', 'other'];
export const TUNES = ['canon', 'spring', 'elise', 'birthday', 'none'];
export const LISTS = [['style', STYLES], ['event', EVENTS], ['tune', TUNES]];
/** Слова приглашения по порядку; новые — в конец. */
export const WORDS = ['name', 'text', 'place', 'map', 'plan', 'note', 'phone', 'hosts'];
export const LIMIT = { name: 40, text: 420, place: 90, map: 160, plan: 320, note: 160, phone: 15, hosts: 60, guest: 40 };
/** Готовый текст едет одним знаком и показывается на языке гостя. */
export const READY = '\u0001';
export const MIN = Date.UTC(2020, 0, 1) / 6e4, MAX = Date.UTC(2060, 11, 31, 23, 59) / 6e4;
const cut = (x, n) => [...String(x || '').normalize('NFC').replace(/[\0\r]/g, '')].slice(0, n).join('').trim();
/** Номер для WhatsApp: только цифры, 8 в начале превращается в 7. */
export function digits(x) { const d = String(x || '').replace(/\D/g, ''), n = d.length === 11 && d[0] === '8' ? '7' + d.slice(1) : d.length === 10 && d[0] === '7' ? '7' + d : d; return n.length >= 10 && n.length <= 15 ? n : ''; }
/** Ссылка на карту: только известные карты, чужой адрес из приглашения не откроется. */
export function mapUrl(x) { try { const u = new URL(String(x || '').trim()), h = u.hostname.replace(/^www\./, ''); return u.protocol === 'https:' && (/^((go|m)\.)?2gis\.(kz|com|ru)$/.test(h) || /^(maps\.)?google\.(com|kz|ru)$/.test(h) && (h.startsWith('maps.') || u.pathname.startsWith('/maps')) || h === 'maps.app.goo.gl' || h === 'goo.gl' && u.pathname.startsWith('/maps') || /^(maps\.)?yandex\.(kz|ru|com)$/.test(h) && (h.startsWith('maps.') || u.pathname.startsWith('/maps')) || h === 'maps.apple.com') ? u.href : ''; } catch { return ''; } }
/** local — минуты с 1970 года по местным часам. */
export function encode(st) {
  const t = Math.round(Math.min(MAX, Math.max(MIN, st.local)) - MIN), words = WORDS.map((k) => (k === 'phone' ? digits(st.phone) : k === 'map' ? cut(mapUrl(st.map), LIMIT.map).replace(/^https:\/\//, '') : k === 'text' && st.text === READY ? READY : cut(st[k], LIMIT[k])));
  const a = [1, ...LISTS.map(([k, l]) => Math.max(0, l.indexOf(st[k]))), 0, (t >>> 24) & 255, (t >>> 16) & 255, (t >>> 8) & 255, t & 255, ...new TextEncoder().encode(words.join('\0'))]; let s = ''; for (const x of a) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function decode(k) {
  try {
    const a = Uint8Array.from(atob(String(k).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)), n = LISTS.length; if (a[0] !== 1 || a.length < n + 7) return null; const st = {};
    for (let i = 0; i < n; i++) { const [key, l] = LISTS[i], v = l[a[1 + i]]; if (v === undefined) return null; st[key] = v; }
    st.local = MIN + a[n + 2] * 16777216 + (a[n + 3] << 16) + (a[n + 4] << 8) + a[n + 5]; if (st.local > MAX) return null;
    const p = new TextDecoder('utf-8', { fatal: true }).decode(a.slice(n + 6)).split('\0'); if (p.length < WORDS.length || !p[0]) return null;
    WORDS.forEach((w, i) => { st[w] = [...p[i]].slice(0, LIMIT[w]).join(''); }); st.phone = digits(st.phone); st.map = st.map ? mapUrl('https://' + st.map) : ''; return st;
  } catch { return null; }
}
