// Сверяет списки админки (public/admin/lib/Dict.php) со словарями сайта (public/assets/catalog.js).
const fs = require('fs'), { execFileSync } = require('child_process'), root = __dirname + '/../public/';
const d = JSON.parse(execFileSync('php', ['-r', 'require $argv[1]; echo json_encode(["cats"=>Dict::CATS,"occasion"=>Dict::OCCASIONS,"color"=>Dict::COLORS,"W"=>Dict::FLOWERS+array_filter(Dict::PACKS,fn($k)=>$k!=="",ARRAY_FILTER_USE_KEY)]);', root + 'admin/lib/Dict.php']));
const src = fs.readFileSync(root + 'assets/catalog.js', 'utf8'), pick = (n) => new Function('return ' + src.match(new RegExp(`const ${n} = (\\{[\\s\\S]*?\\});\\n`))[1])();
const L = pick('L'), W = pick('W'), bad = [];
for (const k of ['cats', 'occasion', 'color']) for (const [key, ru] of Object.entries(d[k])) { if (L.ru[k][key] !== ru) bad.push(`${k}.${key}`); if (!L.kz[k][key]) bad.push(`kz ${k}.${key}`); }
for (const [key, ru] of Object.entries(d.W)) if (W[key]?.[0] !== ru || !W[key][1]) bad.push('W.' + key);
// конструктор: виды, цвета и подписи — как в app.js; тексты блоков находятся на обоих языках
const s3 = JSON.parse(execFileSync('php', ['-r', 'require $argv[1]; echo json_encode([Site::FLOWERS,Site::GREENS,Site::WRAPS,Site::texts($argv[2])]);', root + 'admin/lib/Site.php', root]));
const app = fs.readFileSync(root + 'assets/app.js', 'utf8'), from = (n) => new Function('return ' + app.match(new RegExp(`const ${n} = ([\\[{][\\s\\S]*?[\\]}]);`))[1])();
const N = from('N'), C = from('COLORS'), G = from('GREENS'), P = from('WRAPS'), same = (a, b, n) => { if (JSON.stringify(a) !== JSON.stringify(b)) bad.push(n); };
same(Object.keys(s3[0]), Object.keys(C), 'виды цветов'); same(Object.keys(s3[1]), G, 'зелень'); same(Object.keys(s3[2]), Object.keys(P), 'упаковка');
for (const [k, [name, colors]] of Object.entries(s3[0])) { same(name, N[k]?.[0], k); same(Object.fromEntries(Object.entries(colors).map(([c, v]) => [c, v[1]])), C[k], 'цвета ' + k); for (const [c, v] of Object.entries(colors)) same(v[0], N[c]?.[0], c); }
for (const [k, v] of Object.entries(s3[1])) same(v, N[k]?.[0], k); for (const [k, v] of Object.entries(s3[2])) same(v[0], N['w-' + k]?.[0], 'w-' + k);
for (const [k, v] of Object.entries(s3[3])) if (!v.ru || !v.kz) bad.push('текст ' + k);
console.log(bad.length ? 'Не совпадает: ' + bad.join(', ') : 'Словари админки и сайта совпадают'); process.exit(bad.length ? 1 : 0);
