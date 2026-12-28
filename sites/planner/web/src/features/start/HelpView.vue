<script setup lang="ts">
import { AppButton, areaVars, IMPORTANCE, TaskCheck, useUi } from '@/ui'
import { useStart } from './useStart'

const { openCapture } = useUi()
const { open } = useStart()
const MEANING = { must: 'без этого нельзя', need: 'полезно и важно', want: 'для удовольствия' }
</script>

<template>
  <div class="help">
    <h1>Как всё устроено</h1>
    <ol class="main">
      <li><b>Запишите дело.</b> Нажмите плюс и напишите, как сказали бы вслух: «завтра в 18:30 зал на час».</li>
      <li><b>Смотрите на «Сегодня».</b> Там видно, что делать сейчас и что дальше.</li>
      <li><b>Отметьте сделанное.</b> Нажмите кружок слева от дела, а потом поставьте оценку, если хотите.</li>
    </ol>
    <p>Этого хватит, чтобы пользоваться. Остальное пригодится по ходу дела.</p>
    <div class="buttons">
      <AppButton kind="primary" @click="openCapture()">Записать дело</AppButton>
      <AppButton @click="open = true">Настроить часы, типы и цель</AppButton>
    </div>

    <section>
      <details>
        <summary>Что значат кружки и цвета</summary>
        <ul class="rings">
          <li v-for="i in IMPORTANCE" :key="i.value" :style="areaVars('blue')"><TaskCheck :importance="i.value" static /><span><b>{{ i.label }}</b>, {{ MEANING[i.value] }}</span></li>
        </ul>
        <p>Толщина кружка показывает важность, цвет показывает тип: спорт, знание, навык. Типы и цвета меняются в <RouterLink to="/settings">настройках</RouterLink>.</p>
      </details>
      <details>
        <summary>Как добавлять быстрее</summary>
        <p>Дата, время, длительность и повтор распознаются прямо в тексте: «каждый вторник в 19 английский на 45 минут». Если что-то понято неверно, нажмите на метку под строкой, и она исчезнет.</p>
        <p>Много дел сразу вставляются через «Списком», по одному в строке. На компьютере новое дело открывает клавиша N.</p>
      </details>
      <details>
        <summary>Цели на год, месяц и неделю</summary>
        <p>Большая цель делится на меньшие: год на месяцы, месяц на недели, неделя на дела. Добавить цель можно в <RouterLink to="/calendar">календаре</RouterLink>, в видах «Неделя», «Месяц» и «Год». Плюс рядом с целью на «Сегодня» добавляет к ней шаг.</p>
      </details>
      <details>
        <summary>Чем заметки отличаются от комментариев</summary>
        <p>Заметки помогают сделать дело, их можно дописывать во время работы. Комментарии пишутся после: что получилось и какой вывод. По ним собираются «Итоги».</p>
      </details>
      <details>
        <summary>Как перенести дело</summary>
        <p>В календаре перетащите его на другой день или час. На телефоне сначала подержите на нём палец. Дела с прошлых дней стоят на «Сегодня» первыми, их можно забрать все сразу.</p>
      </details>
      <details>
        <summary>Сколько времени ушло на дело</summary>
        <p>Откройте дело и нажмите треугольник внизу: пойдёт отсчёт. Когда отметите дело сделанным, время запишется, а «Итоги» сравнят его с планом. Без отсчёта время остаётся неизвестным, план за факт не выдаётся.</p>
      </details>
      <details>
        <summary>Карта</summary>
        <p>Укажите место в карточке задачи, и после отметки «сделано» она появится на <RouterLink to="/map">карте</RouterLink>. Кнопка «Я здесь» отмечает место без задачи.</p>
      </details>
      <details>
        <summary>Итоги</summary>
        <p><RouterLink to="/reviews">Итоги</RouterLink> считаются сами за день, неделю, месяц и год. Когда период заканчивается, там можно перенести несделанное и записать вывод.</p>
      </details>
      <details>
        <summary>Работает ли без интернета</summary>
        <p>Да. Записи сохраняются на устройстве и уходят на сервер, когда появится связь. Без сети не загрузятся только новые участки карты. Что ещё не отправлено, видно в <RouterLink to="/settings">настройках</RouterLink>.</p>
      </details>
    </section>
  </div>
</template>

<style scoped>
.help { max-width: 640px; margin: 0 auto; padding: var(--s5) var(--s4) var(--s7); display: grid; gap: var(--s4); }
.main { display: grid; gap: var(--s3); margin: 0; padding-left: 1.4em; font-size: var(--text-l); list-style: decimal; }
.main li::marker { font-weight: 700; }
.buttons { display: flex; flex-wrap: wrap; gap: var(--s2); }
section { margin-top: var(--s4); }
details { border-top: 1px solid var(--line); }
details:last-child { border-bottom: 1px solid var(--line); }
summary { justify-content: space-between; padding: 14px 4px 14px 0; cursor: pointer; font-weight: 600; font-size: var(--text-l); }
details p { padding-bottom: var(--s4); max-width: 60ch; color: var(--ink-2); }
.rings { display: grid; gap: var(--s3); padding: 0 0 var(--s4); margin: 0; list-style: none; }
.rings li { display: flex; align-items: center; gap: var(--s3); }
</style>
