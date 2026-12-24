// Проверка «Не забыть дату»: ближайший день, 29 февраля, вид файла календаря.
import assert from 'node:assert'; import { next, rule, ics, google, fold } from '../public/assets/daty.js';
const at = (s) => new Date(`${s}T15:00:00`), is = (d, s) => assert.equal(`${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`, s);
is(next(25, 12, at('2026-12-25')), '2026-12-25'); is(next(24, 12, at('2026-12-25')), '2027-12-24'); is(next(29, 2, at('2027-01-10')), '2027-2-28'); is(next(29, 2, at('2028-01-10')), '2028-2-29'); is(next(31, 12, at('2026-01-01')), '2026-12-31'); is(next(28, 2, at('2027-03-01')), '2028-2-28');
assert(rule(29, 2).includes('BYMONTHDAY=-1')); assert.equal(rule(28, 2), 'RRULE:FREQ=YEARLY');
const url = 'https://x.kz/tort/?n=' + encodeURIComponent('Әлия-Гүлсім Қызы'), f = ics({ title: 'День рождения: Әлия; мама, папа', text: 'Подарок с именем за минуту: ' + url, url, day: 31, month: 12, now: at('2026-12-25') }), rows = f.split('\r\n');
assert(rows.every((r) => new TextEncoder().encode(r).length <= 75)); const flat = f.replace(/\r\n /g, ''); assert(flat.includes('DTSTART;VALUE=DATE:20261231') && flat.includes('DTEND;VALUE=DATE:20270101') && flat.includes('SUMMARY:День рождения: Әлия\\; мама\\, папа') && flat.includes(`URL:${url}`)); assert.equal(flat.match(/BEGIN:VALARM/g).length, 2); assert(!/[^\r]\n/.test(f)); assert.equal(fold('a'.repeat(200)).replace(/\r\n /g, ''), 'a'.repeat(200));
assert(new URL(google({ title: 'a&b', text: url, day: 1, month: 1, now: at('2026-12-25') })).searchParams.get('dates') === '20270101/20270102'); console.log('ok');
