// Файл календаря. Время «плавающее», без часового пояса: 19:00 останется 19:00 там, где откроют.
const safe = (s) => String(s).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
/** Строки не длиннее 75 байт, буквы не рвём. */
function fold(line) { const enc = new TextEncoder(), out = []; let row = '', size = 0; for (const c of line) { const n = enc.encode(c).length; if (size + n > 73) { out.push(row); row = ' '; size = 1; } row += c; size += n; } return [...out, row].join('\r\n'); }
export function ics({ date, time, title, place, text, uid, now = new Date() }) {
  const [y, m, d] = date.split('-').map(Number), [h, i] = time.split(':').map(Number), stamp = (x) => x.toISOString().replace(/[-:]|\.\d+Z?/g, '').replace('Z', '');
  const from = Date.UTC(y, m - 1, d, h, i); // UTC только для счёта: в файл идёт без «Z»
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Orkhideya//Ticket//RU', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', `UID:${uid}@orkhideya`, `DTSTAMP:${stamp(now)}Z`, `DTSTART:${stamp(new Date(from))}`, `DTEND:${stamp(new Date(from + 72e5))}`, `SUMMARY:${safe(title)}`, ...(place ? [`LOCATION:${safe(place)}`] : []), ...(text ? [`DESCRIPTION:${safe(text)}`] : []), 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${safe(title)}`, 'TRIGGER:-PT3H', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].map(fold).join('\r\n');
}
