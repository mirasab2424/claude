// Ссылка на «Мелодию имени»: ?k=… . Порядок в списках и в ALPHABET не менять, новое — только в конец: иначе старые подарки зазвучат иначе.
export const STYLES = ['cream', 'wine', 'sky', 'sage'], VOICES = ['piano', 'harp', 'box'], TEMPOS = ['slow', 'calm', 'light'], LIMIT = { name: 16, from: 30, text: 160 };
const ALPHABET = 'аәбвгғдеёжзийкқлмнңоөпрстуұүфхһцчшщъыіьэюяabcdefghijklmnopqrstuvwxyz', VOWELS = 'аәеёиоөуұүыіэюяaeiouy';
export const cut = (x, n) => [...String(x || '').normalize('NFC').replace(/[\0\r]/g, '').replace(/\n/g, ' ')].slice(0, n).join('').trim();
/** Имя без того, что нельзя сыграть: остаются буквы русского, казахского и английского алфавитов, пробел и дефис. */
export const nameOf = (x) => cut([...String(x || '').normalize('NFC')].filter((q) => ALPHABET.includes(q.toLowerCase()) || q === ' ' || q === '-').join('').replace(/\s+/g, ' ').replace(/^[\s-]+/, ''), LIMIT.name);
/** Буквы имени: step — ступень пентатоники 0…7, long — гласная, она звучит вдвое дольше; null — пауза между словами. */
export const notesOf = (name) => [...nameOf(name)].map((ch) => { const q = ch.toLowerCase(), i = ALPHABET.indexOf(q); return q === ' ' || q === '-' || i < 0 ? null : { ch: ch.toUpperCase(), step: (i * 3 + 2) % 8, long: VOWELS.includes(q) }; });
/** Байты: версия, лист, инструмент, темп, затем через 0: имя, от кого, слова. */
export function encode(st) {
  const a = [1, Math.max(0, STYLES.indexOf(st.style)), Math.max(0, VOICES.indexOf(st.voice)), Math.max(0, TEMPOS.indexOf(st.tempo)), ...new TextEncoder().encode([nameOf(st.name), cut(st.from, LIMIT.from), cut(st.text, LIMIT.text)].join('\0'))];
  return btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function decode(k) {
  try {
    const a = Uint8Array.from(atob(String(k).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)); if (a[0] !== 1 || !STYLES[a[1]] || !VOICES[a[2]] || !TEMPOS[a[3]]) return null;
    const [name, from = '', text = ''] = new TextDecoder('utf-8', { fatal: true }).decode(a.slice(4)).split('\0'); return notesOf(name).some(Boolean) ? { style: STYLES[a[1]], voice: VOICES[a[2]], tempo: TEMPOS[a[3]], name: nameOf(name), from: cut(from, LIMIT.from), text: cut(text, LIMIT.text) } : null;
  } catch { return null; }
}
