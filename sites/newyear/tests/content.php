<?php
// Тексты — для всей семьи: ищем пошлое, жестокое и алкоголь во всех вопросах и заданиях. Заодно дубли и варианты.
$bad = '/секс|эрот|интим|голы[ейхм]\b|бель[её]\b|трус(ы|ов|ах)\b|лифчик|любовни|поцел|раздев|стрипт|знакомств|красотк|дьявол|ч[её]рт[аеу]?\b|унитаз|какает|труп|кровав|убий|мертвец|кальмар|престолов|пьян|водк|\bпив[оа]\b|шампанск|алкогол|бокал|сигарет|наркот|казино|азартн|💊|🔫|🩸|😈|🍺|🍷|🍾|🥂|🚬|💋/iu';
$files = [...glob(dirname(__DIR__) . '/app/content/*.php'), ...array_map(fn ($f) => dirname(__DIR__) . "/public/js/$f.js", ['words', 'games', 'solo', 'family', 'santa', 'app'])];
$err = [];
foreach ($files as $f) {
    if (preg_match_all($bad, file_get_contents($f), $m)) {
        $err[] = basename($f) . ': ' . implode(', ', array_unique($m[0]));
    }
    if (str_ends_with($f, '.php')) {
        $all = require $f;
        if (basename($f) === 'topics.php') { // темы лежат группами
            preg_match('/const THEMES = \{(.*?)\};/', file_get_contents(dirname(__DIR__) . '/public/js/games.js'), $js);
            preg_match_all("/(\w+|''): '/", $js[1], $keys);
            if (array_diff(array_keys($all), $keys[1]) || count($keys[1]) !== count($all) + 1) {
                $err[] = 'темы в topics.php и THEMES не совпадают';
            }
            foreach ($all as $k => $set) {
                if (count($set) < 20) {
                    $err[] = "$k: нужно минимум 20 вопросов";
                }
            }
            $all = array_merge(...array_values($all));
        }
        $q = array_map(fn ($i) => is_array($i) ? ($i['q'] ?? $i['p'] ?? json_encode($i)) : $i, $all);
        if (count($q) !== count(array_unique($q))) {
            $err[] = basename($f) . ': повтор — ' . implode(', ', array_diff_assoc($q, array_unique($q)));
        }
        foreach ($all as $i) {
            if (is_array($i) && isset($i['q'], $i['o']) && count(array_unique($i['o'])) !== 4) {
                $err[] = basename($f) . ': нужно 4 разных варианта — ' . $i['q'];
            }
        }
    }
}
if ($err) {
    echo implode("\n", $err), "\n";
    exit(1);
}
echo "ok content\n";
