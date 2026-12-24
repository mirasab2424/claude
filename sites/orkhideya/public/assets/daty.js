// «Не забыть дату»: событие в календарь телефона, повторяется каждый год, напоминает за два дня и утром в сам день. Ничего не отправляет: файл собирается в браузере.
const two = (n) => String(n).padStart(2, '0');
export const DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
/** Ближайший такой день, считая сегодня. 29 февраля в обычный год отмечаем 28-го. */
export function next(day, month, now = new Date()) {
  const make = (y) => { const d = new Date(y, month - 1, day); return d.getMonth() === month - 1 ? d : new Date(y, month, 0); }, today = new Date(now.getFullYear(), now.getMonth(), now.getDate()), d = make(now.getFullYear()); return d < today ? make(now.getFullYear() + 1) : d;
}
export const rule = (day, month) => (month === 2 && day === 29 ? 'RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1' : 'RRULE:FREQ=YEARLY');
const stamp = (d) => `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}`, after = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
const safe = (s) => String(s).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
/** Строки календаря не длиннее 75 байт, буквы не рвём. */
export function fold(line) { const enc = new TextEncoder(), out = []; let row = '', size = 0; for (const c of line) { const n = enc.encode(c).length; if (size + n > 73) { out.push(row); row = ' '; size = 1; } row += c; size += n; } return [...out, row].join('\r\n'); }
export function ics({ title, text, url, day, month, now = new Date() }) {
  const d = next(day, month, now), alarm = (t) => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${safe(title)}`, `TRIGGER:${t}`, 'END:VALARM'];
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Orkhideya//Dates//RU', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', `UID:${stamp(d)}-${now.getTime().toString(36)}@orkhideya`, `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART;VALUE=DATE:${stamp(d)}`, `DTEND;VALUE=DATE:${stamp(after(d))}`, rule(day, month), `SUMMARY:${safe(title)}`, `DESCRIPTION:${safe(text)}`, `URL:${url}`, 'TRANSP:TRANSPARENT', ...alarm('-P1DT15H'), ...alarm('PT9H'), 'END:VEVENT', 'END:VCALENDAR', ''].map(fold).join('\r\n');
}
export function google({ title, text, day, month, now = new Date() }) { const d = next(day, month, now); return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: title, dates: `${stamp(d)}/${stamp(after(d))}`, details: text, recur: rule(day, month) }); }
