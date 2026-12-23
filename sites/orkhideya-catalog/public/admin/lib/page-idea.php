<?php $start = ($idea['id'] ?? '') === 'start'; $n = count($d['ideas']) + ($idea ? 0 : 1); $place = (int) $val('place', $idea && !$start ? $at + 1 : $n) ?>
  <p><a href="?p=builder#ideas">Назад к 3D-букетам</a></p>
  <h1><?= h($titles['idea']) ?></h1>
  <?php if ($start): ?><p>Этот букет покупатель видит в конструкторе, пока ничего не выбрал.</p><?php endif ?>
  <form method="post" class="edit" data-guard><?= $hidden('idea', $idea['id'] ?? '') ?>
    <?php if (!$start): ?><section class="box">
      <?php field('name_ru', 'Название на кнопке', $val('name_ru', $idea['name']['ru'] ?? ''), 'Коротко, например «Учителю» или «25 красных роз».', 'maxlength="60" required') ?>
      <div class="f"><label for="place">Место в списке</label><select id="place" name="place" class="short"><?php for ($i = 1; $i <= $n; $i++): ?><option value="<?= $i ?>"<?= $i === $place ? ' selected' : '' ?>><?= $i ?></option><?php endfor ?></select></div>
      <?php kz(fn () => field('name_kz', 'Название на казахском', $val('name_kz', $idea['name']['kz'] ?? ''), '', 'maxlength="60" lang="kk"'), false) ?>
    </section><?php endif ?>
    <section class="box"><h2>Букет</h2><?php bouquet($val('spec', Site::code($idea['spec'] ?? null))) ?></section>
    <div class="save"><button class="btn"><?= $idea ? 'Сохранить' : 'Добавить пример' ?></button></div>
  </form>
  <?php if ($idea && !$start): ?><form method="post" class="danger" data-ask="Удалить пример «<?= h($idea['name']['ru']) ?>»?"><?= $hidden('idea_delete', $idea['id']) ?><button class="link">Удалить пример</button></form><?php endif ?>
