// Сверяет списки админки (public/admin/lib/Dict.php) со словарями сайта (public/assets/catalog.js).
const fs = require('fs'), { execFileSync } = require('child_process'), root = __dirname + '/../public/';
const d = JSON.parse(execFileSync('php', ['-r', 'require $argv[1]; echo json_encode(["cats"=>Dict::CATS,"occasion"=>Dict::OCCASIONS,"color"=>Dict::COLORS,"W"=>Dict::FLOWERS+array_filter(Dict::PACKS,fn($k)=>$k!=="",ARRAY_FILTER_USE_KEY)]);', root + 'admin/lib/Dict.php']));
const src = fs.readFileSync(root + 'assets/catalog.js', 'utf8'), pick = (n) => new Function('return ' + src.match(new RegExp(`const ${n} = (\\{[\\s\\S]*?\\});\\n`))[1])();
const L = pick('L'), W = pick('W'), bad = [];
for (const k of ['cats', 'occasion', 'color']) for (const [key, ru] of Object.entries(d[k])) { if (L.ru[k][key] !== ru) bad.push(`${k}.${key}`); if (!L.kz[k][key]) bad.push(`kz ${k}.${key}`); }
for (const [key, ru] of Object.entries(d.W)) if (W[key]?.[0] !== ru || !W[key][1]) bad.push('W.' + key);
console.log(bad.length ? 'Не совпадает: ' + bad.join(', ') : 'Словари админки и сайта совпадают'); process.exit(bad.length ? 1 : 0);
