<?php $on = function (string $kind, string $k) use ($bad, $d) { return $bad ? in_array($k, (array) ($_POST[$kind] ?? []), true) : !in_array($k, $d['builder']['off'][$kind] ?? [], true); };
$cost = fn (string $kind, string $k) => '<div class="cost"><label for="p_' . $kind . '_' . $k . '">Цена, ₸</label><input id="p_' . $kind . '_' . $k . '" name="p_' . $kind . '_' . $k . '" inputmode="numeric" autocomplete="off" placeholder="не указана" value="' . h($val("p_{$kind}_$k", $d['builder']['price'][$kind][$k] ?? '')) . '"></div>';
$chip = fn (string $kind, string $k, string $name, string $hex) => '<label><input type="checkbox" name="' . $kind . '[]" value="' . $k . '"' . ($on($kind, $k) ? ' checked' : '') . '><span>' . ($hex ? '<i style="background:' . $hex . '"></i>' : '') . h($name) . '</span></label>'; ?>
  <h1>3D-букеты</h1>
  <p>Здесь настраивается блок «Соберите свой букет», где покупатель составляет букет в 3D. <a href="../#builder" target="_blank" rel="noopener">Посмотреть на сайте</a></p>

  <section class="box" id="ideas"><h2>Готовые примеры</h2>
    <p class="hint">Кнопки «Начать с примера». Покупатель нажимает и меняет букет под себя.</p>
    <ul class="rows">
      <li><span><b>Букет, который виден сразу</b><small><?= h(Site::words($d['start'])) ?></small></span><a class="btn ghost" href="?p=idea&amp;id=start">Изменить</a></li>
      <?php foreach ($d['ideas'] as $x): ?><li><span><?= h($x['name']['ru']) ?><small><?= h(Site::words($x['spec'])) ?></small></span><a class="btn ghost" href="?p=idea&amp;id=<?= h($x['id']) ?>">Изменить</a></li><?php endforeach ?>
    </ul>
    <p><a class="btn" href="?p=idea">Добавить пример</a></p></section>

  <form method="post" data-guard><?= $hidden('builder') ?>
    <section class="box"><h2>Цветы, которые можно выбрать</h2>
      <p class="hint">Нажмите на цвет, чтобы убрать его или вернуть. Если снять все цвета, цветок пропадёт из конструктора.</p>
      <p class="hint">Цена за одну штуку. Когда цены стоят, покупатель сразу видит примерную стоимость своего букета. Нет цены хотя бы у одного выбранного цветка — стоимость не показывается.</p>
      <?php foreach (Site::FLOWERS as $k => [$name, $colors]): ?><fieldset class="part"><legend><?= $name ?></legend><div class="chips"><?php foreach ($colors as $c => [$cn, $hex]) { echo $chip('flowers', "$k.$c", $cn, $hex); } ?></div><?= $cost('flowers', $k) ?></fieldset><?php endforeach ?>
    </section>
    <section class="box"><h2>Зелень и упаковка</h2><p class="hint">Цена за букет. Если не указать, в стоимость она не войдёт.</p>
      <?php foreach (Site::GREENS as $k => $name): ?><div class="part"><div class="chips"><?= $chip('greens', $k, $name, '') ?></div><?= $cost('greens', $k) ?></div><?php endforeach ?>
      <hr>
      <?php foreach (Site::WRAPS as $k => [$name, $hex]): ?><div class="part"><div class="chips"><?= $chip('wraps', $k, $k === 'none' ? $name : "Упаковка: " . mb_strtolower($name), $hex) ?></div><?= $k === 'none' ? '' : $cost('wraps', $k) ?></div><?php endforeach ?>
    </section>
    <div class="save"><button class="btn">Сохранить цветы и цены</button></div>
  </form>
  <p class="hint">Нужен цветок, которого нет в списке? Для него рисуется новая 3D-модель, напишите разработчику сайта.</p>
