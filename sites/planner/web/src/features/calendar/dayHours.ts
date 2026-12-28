import { computed } from 'vue'
import { useStore } from '@/core/store'
import type { DaySettings, TimeRange } from './logic/freeTime'

/** Ключ в таблице settings: часы общие для сайта, телефона и часов. */
export const DAY_HOURS_KEY = 'day_hours'

/** Предположение, пока пользователь не указал свои часы. */
export const DEFAULT_DAY_HOURS: DaySettings = {
  awake: { start: '07:00', end: '23:00' },
  work: [null, null, null, null, null, null, null],
  routine_min: 180,
}

const isRange = (value: unknown): value is TimeRange => {
  const { start, end } = (value ?? {}) as Partial<TimeRange>
  return [start, end].every(time => typeof time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(time)) && start! < end!
}

/** Запись могла прийти с другого устройства или старой версии: испорченные части заменяем запасными. */
export function readDayHours(value: unknown): DaySettings {
  const raw = (value ?? {}) as Partial<DaySettings>
  return {
    awake: isRange(raw.awake) ? raw.awake : DEFAULT_DAY_HOURS.awake,
    work: DEFAULT_DAY_HOURS.work.map((_, i) => (isRange(raw.work?.[i]) ? raw.work[i]! : null)),
    routine_min: typeof raw.routine_min === 'number' && raw.routine_min >= 0 ? raw.routine_min : DEFAULT_DAY_HOURS.routine_min,
  }
}

/** Часы бодрствования и работы: hours — всегда готовое значение, isSet — указал ли их человек. */
export function useDayHours() {
  const store = useStore()
  const raw = computed(() => store.setting<unknown>(DAY_HOURS_KEY, null))
  return {
    hours: computed(() => readDayHours(raw.value)),
    isSet: computed(() => raw.value !== null),
    save: (hours: DaySettings) => store.setSetting(DAY_HOURS_KEY, hours),
  }
}
