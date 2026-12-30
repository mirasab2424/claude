<script setup lang="ts">
import { AppButton, areaVars, IMPORTANCE, TaskCheck, useUi } from '@/ui'
import { useStart } from './useStart'
import { useTour } from './useTour'

const { openCapture } = useUi()
const { open } = useStart()
const tour = useTour()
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
      <AppButton v-if="tour.available" kind="primary" @click="tour.start()">Попробовать на учебных делах</AppButton>
      <AppButton @click="openCapture()">Записать дело</AppButton>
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
        <p>Правки запоминаются. Поменяли тип, длительность или место, и в следующий раз похожее дело получит их само. Места и цели узнаются по названию: «тренировка в Олимпе».</p>
        <p>Много дел сразу вставляются через «Списком», по одному в строке. На компьютере новое дело открывает клавиша N, а поиск по всему — Ctrl K.</p>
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
        <summary>Собрать день и перенести дела</summary>
        <p>«Собрать день» на «Сегодня» предлагает, что и когда сделать в свободное время. Если вы отстали, та же кнопка перестроит остаток дня. Ничего не меняется, пока вы не примете план.</p>
        <p>Перенести дело самому можно в календаре: перетащите его на другой день или час. На телефоне сначала подержите на нём палец.</p>
      </details>
      <details>
        <summary>Сколько времени ушло на дело</summary>
        <p>Нажмите «Начать» на «Сегодня» или треугольник в карточке, и пойдёт отсчёт. После отметки «Сделано» время запишется, а «Итоги» сравнят его с планом.</p>
      </details>
      <details>
        <summary>Привычки и идеи</summary>
        <p>В <RouterLink to="/wishes">«Привычках и идеях»</RouterLink> выберите, что делать несколько раз в неделю, и записывайте то, что хочется попробовать. Идеи не попадают в дела, пока вы не выберете одну на неделю. У каждой видно, когда до неё дойдёт очередь; любую можно поставить первой или начать сразу. На телефоне этот экран открывает росток вверху «Сегодня».</p>
      </details>
      <details>
        <summary>Карта и итоги</summary>
        <p>Укажите место в карточке задачи, и после отметки «Сделано» она появится на <RouterLink to="/map">карте</RouterLink>. «Я здесь» отмечает место без задачи.</p>
        <p><RouterLink to="/reviews">Итоги</RouterLink> считаются сами. Когда период заканчивается, там можно перенести несделанное и записать вывод.</p>
      </details>
      <details>
        <summary>Без интернета, копия и другие календари</summary>
        <p>Без интернета всё работает: записи сохраняются на устройстве и уходят на сервер, когда появится связь. Не загрузятся только новые участки карты.</p>
        <p>В <RouterLink to="/settings">настройках</RouterLink> можно скачать копию всех данных и перенести события из Google или Samsung Календаря.</p>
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
