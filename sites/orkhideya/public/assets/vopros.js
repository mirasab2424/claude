// «Букет за три вопроса»: кому → настроение → размер → два букета, которые открываются в конструкторе. Картинки pics/vopros/*.webp — tools/vopros_shots.cjs.
/** Кому и какие настроения уместны: красные розы преподавателю или коллеге обычно не дарят. */
export const WHO = { love: ['red', 'tender', 'white', 'deep'], mother: ['tender', 'white', 'bright', 'deep'], friend: ['bright', 'tender', 'white', 'deep'], teacher: ['tender', 'white', 'bright'], man: ['deep', 'bright', 'white'] };
export const SIZES = { s: 9, m: 17, l: 31 };
/** Рецепт: доли цветов, зелень, упаковка. */
export const MOODS = {
  tender: [{ f: [['rose', 'pink', 4], ['peony', 'blush', 3], ['eustoma', 'white', 2]], g: ['eucalyptus'], w: 'lilac' }, { f: [['ranunculus', 'peach', 4], ['sprayrose', 'cream', 2], ['tulip', 'white', 3]], g: ['olive'], w: 'kraft' }],
  bright: [{ f: [['gerbera', 'orange', 3], ['sunflower', 'yellow', 3], ['alstroemeria', 'orange', 3]], g: ['fern'], w: 'kraft' }, { f: [['tulip', 'yellow', 4], ['iris', 'blue', 3], ['anemone', 'white', 2]], g: ['gypsophila'], w: 'white' }],
  white: [{ f: [['rose', 'white', 6], ['lily', 'white', 3]], g: ['eucalyptus', 'gypsophila'], w: 'green' }, { f: [['orchid', 'white', 4], ['eustoma', 'white', 3], ['camomile', 'white', 2]], g: ['ruscus'], w: 'white' }],
  red: [{ f: [['rose', 'red', 9]], g: [], w: 'black' }, { f: [['rose', 'burgundy', 4], ['peony', 'crimson', 3], ['ranunculus', 'burgundy', 2]], g: ['hypericum', 'eucalyptus'], w: 'kraft' }],
  deep: [{ f: [['dahlia', 'burgundy', 4], ['protea', 'pink', 2], ['delphinium', 'violet', 3]], g: ['eucalyptus'], w: 'black' }, { f: [['calla', 'plum', 3], ['iris', 'violet', 3], ['hydrangea', 'lilac', 3]], g: ['fern'], w: 'lilac' }],
};
/** Букет из size цветов: доли округляем так, чтобы сошлось ровно (и вышло нечётное число). */
export function spec(mood, i, size) {
  const r = MOODS[mood][i], all = r.f.reduce((a, x) => a + x[2], 0), n = SIZES[size], raw = r.f.map((x) => x[2] / all * n), c = raw.map(Math.floor); let left = n - c.reduce((a, b) => a + b, 0); [...raw.keys()].sort((a, b) => (raw[b] % 1) - (raw[a] % 1) || a - b).forEach((k) => { if (left > 0) { c[k]++; left--; } });
  return { flowers: r.f.map(([type, color], k) => ({ type, color, count: c[k] })), greens: r.g, wrap: r.w, gifts: [] };
}
export const hash = (s) => `#b=${[s.flowers.map((f) => `${f.type}.${f.color}.${f.count}`).join('~'), s.greens.join('~'), s.wrap].join('!')}`;
const UI = {
  ru: { who: 'Кому', love: 'Любимому человеку', mother: 'Маме', friend: 'Подруге', teacher: 'Учителю или коллеге', man: 'Мужчине', mood: 'Настроение', tender: 'Нежное', bright: 'Яркое', white: 'Белое', red: 'Красное', deep: 'Насыщенное', size: 'Размер', s: 'Небольшой', m: 'Средний', l: 'Большой', n: (x) => `${x} цветов`, n1: (x) => `${x} цветок`, open: 'Открыть в конструкторе' },
  kz: { who: 'Кімге', love: 'Сүйіктіме', mother: 'Анама', friend: 'Құрбыма', teacher: 'Ұстазға немесе әріптеске', man: 'Ер адамға', mood: 'Көңіл күйі', tender: 'Нәзік', bright: 'Жарқын', white: 'Ақ', red: 'Қызыл', deep: 'Қанық', size: 'Көлемі', s: 'Шағын', m: 'Орташа', l: 'Үлкен', n: (x) => `${x} гүл`, n1: (x) => `${x} гүл`, open: 'Конструкторда ашу' },
};
const NAMES = {
  ru: { rose: 'розы', peony: 'пионы', eustoma: 'эустома', ranunculus: 'ранункулюсы', sprayrose: 'кустовые розы', tulip: 'тюльпаны', gerbera: 'герберы', sunflower: 'подсолнухи', alstroemeria: 'альстромерии', iris: 'ирисы', anemone: 'анемоны', lily: 'лилии', orchid: 'орхидеи', camomile: 'ромашки', dahlia: 'георгины', protea: 'протеи', delphinium: 'дельфиниум', calla: 'каллы', hydrangea: 'гортензии' },
  kz: { rose: 'раушан', peony: 'пион', eustoma: 'эустома', ranunculus: 'ранункулюс', sprayrose: 'бұта раушан', tulip: 'қызғалдақ', gerbera: 'гербера', sunflower: 'күнбағыс', alstroemeria: 'альстромерия', iris: 'ирис', anemone: 'анемон', lily: 'лалагүл', orchid: 'орхидея', camomile: 'түймедақ', dahlia: 'георгин', protea: 'протея', delphinium: 'дельфиниум', calla: 'калла', hydrangea: 'гортензия' },
};
export { UI, NAMES };
if (typeof document !== 'undefined') {
  const root = document.querySelector('#ask'), st = { who: 'love', mood: 'red', size: 'm' }, el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const draw = () => {
    const lang = document.documentElement.lang === 'kk' ? 'kz' : 'ru', t = UI[lang], had = document.activeElement?.closest?.('#ask fieldset')?.dataset.k; if (!WHO[st.who].includes(st.mood)) st.mood = WHO[st.who][0];
    const row = (k, list, text) => { const f = el('fieldset', {}, el('legend', { textContent: t[k] }), el('div', { className: 'chips' }, ...list.map((v) => { const b = el('button', { type: 'button', textContent: text(v), onclick: () => { st[k] = v; draw(); } }); b.setAttribute('aria-pressed', String(st[k] === v)); return b; }))); f.dataset.k = k; return f; };
    root.querySelector('.asks').replaceChildren(row('who', Object.keys(WHO), (v) => t[v]), row('mood', WHO[st.who], (v) => t[v]), row('size', Object.keys(SIZES), (v) => `${t[v]}, ${SIZES[v]}`));
    root.querySelector('.two').replaceChildren(...[0, 1].map((i) => { const s = spec(st.mood, i, st.size), n = SIZES[st.size], list = s.flowers.map((f) => NAMES[lang][f.type]).join(', '), what = list[0].toUpperCase() + list.slice(1); return el('a', { href: hash(s) }, el('img', { src: `pics/vopros/${st.mood}-${i + 1}-${st.size}.webp?v=1`, alt: '', width: 640, height: 640, loading: 'lazy' }), el('b', { textContent: what }), el('span', { textContent: (n % 10 === 1 && n % 100 !== 11 ? t.n1 : t.n)(n) }), el('u', { textContent: t.open })); }));
    if (had) root.querySelector(`[data-k=${had}] [aria-pressed=true]`)?.focus({ preventScroll: true });
  };
  /* тот же букет второй раз: адрес не меняется, поэтому прокручиваем сами */
  root.querySelector('.two').addEventListener('click', (e) => { const a = e.target.closest('a'); if (a) { if (location.hash === a.getAttribute('href')) e.preventDefault(); setTimeout(() => document.querySelector('#builder').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }), 30); } });
  draw(); document.addEventListener('lang', draw);
}
