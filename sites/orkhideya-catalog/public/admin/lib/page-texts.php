<?php $base = Site::texts(ROOT); $ids = array_flip(Site::BLOCKS) ?>
  <h1>Блоки и тексты</h1>
  <p>Блоки идут в том же порядке, что и на сайте. Если стереть русский текст и сохранить, вернётся исходный.</p>
  <form method="post" data-guard><?= $hidden('texts') ?>
    <?php foreach (Site::TEXTS as $block => $keys): $id = $ids[$block] ?? ''; $show = !$id || ($bad ? in_array($id, (array) ($_POST['show'] ?? []), true) : !in_array($id, $d['hide'], true)) ?>
    <section class="box"><h2><?= $block ?></h2>
      <?php if ($id): ?><label class="sw" data-on="Блок показан на сайте" data-off="Блок скрыт"><input type="checkbox" name="show[]" value="<?= $id ?>"<?= $show ? ' checked' : '' ?>><span></span><em><?= $show ? 'Блок показан на сайте' : 'Блок скрыт' ?></em></label><?php endif ?>
      <?php $link = ['Каталог' => ['items', 'Букеты, цены и фото меняются в разделе', 'Букеты'], 'Конструктор 3D' => ['builder', 'Цветы, цены и примеры меняются в разделе', '3D-букеты'], 'О магазине' => ['about', 'Рассказ и фото меняются в разделе', 'О магазине'], 'Контакты' => ['contacts', 'Телефон, адрес и часы меняются в разделе', 'Контакты']][$block] ?? null;
      if ($link): ?><p class="hint"><?= $link[1] ?> <a href="?p=<?= $link[0] ?>"><?= $link[2] ?></a>.</p><?php endif;
      $t = fn (string $k, string $l) => $val("{$k}_$l", ($d['texts'][$k] ?? $base[$k])[$l]);
      foreach ($keys as $k => [$label, $hint, $lines]) { field("{$k}_ru", $label, $t($k, 'ru'), $hint, 'maxlength="' . ($lines > 2 ? 1500 : 250) . '"', $lines ?: false); }
      kz(function () use ($keys, $t) { foreach ($keys as $k => [$label, , $lines]) { field("{$k}_kz", $label . ' (казахский)', $t($k, 'kz'), '', 'lang="kk" maxlength="' . ($lines > 2 ? 1500 : 250) . '"', $lines ?: false); } }, false) ?>
    </section>
    <?php endforeach ?>
    <div class="save"><button class="btn">Сохранить блоки и тексты</button></div>
  </form>
