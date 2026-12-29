#!/bin/sh
# Все скрипты страницы делят одну область имён: два одинаковых const в разных файлах ломают сайт, а node --check этого не видит.
cd "$(dirname "$0")/../public/js" && cat qrcode.js art.js fx.js draw.js words.js solo.js games.js family.js santa.js app.js > /tmp/ny-all.js && node --check /tmp/ny-all.js && echo 'ok globals'
