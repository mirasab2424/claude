// Кнопка «Сказать спасибо» в конце подарка: открывает WhatsApp с готовым ответом, получатель сам выбирает, кому его отправить.
const T = { ru: ['Сказать спасибо', 'Спасибо за подарок! Мне очень приятно.'], kz: ['Рақмет айту', 'Сыйлыққа рақмет! Маған өте жағымды болды.'] };
export function thanks(lang, cls = 'link') {
  const [text, note] = T[lang] || T.ru; return Object.assign(document.createElement('button'), { type: 'button', className: cls, textContent: text, onclick: () => { const a = Object.assign(document.createElement('a'), { href: 'https://wa.me/?text=' + encodeURIComponent(note), target: '_blank', rel: 'noopener' }); document.body.append(a); a.click(); a.remove(); } });
}
