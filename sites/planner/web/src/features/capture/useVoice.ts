import { onBeforeUnmount, ref } from 'vue'

/** Голос через сам браузер, без платных сервисов. Где распознавания нет, кнопка не показывается. */
interface Recognition {
  lang: string
  interimResults: boolean
  continuous: boolean
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}
type Ctor = new () => Recognition

const ctor = (): Ctor | undefined => {
  const w = globalThis as unknown as { SpeechRecognition?: Ctor; webkitSpeechRecognition?: Ctor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

const ERRORS: Record<string, string> = {
  'not-allowed': 'Нет доступа к микрофону. Разрешите его в настройках сайта.',
  'service-not-allowed': 'Браузер не разрешил распознавание речи.',
  'no-speech': 'Ничего не услышал. Попробуйте ещё раз.',
  'audio-capture': 'Микрофон не найден.',
  network: 'Для голоса нужен интернет.',
  'language-not-supported': 'Этот браузер не понимает русскую речь.',
}

export function useVoice(onText: (text: string, final: boolean) => void) {
  const Speech = ctor()
  const listening = ref(false)
  const error = ref('')
  let current: Recognition | null = null

  function start() {
    if (!Speech || listening.value) return
    error.value = ''
    const r = new Speech()
    current = r
    r.lang = 'ru-RU'
    r.interimResults = true
    r.continuous = false
    r.onresult = (e) => {
      const parts = Array.from(e.results)
      onText(parts.map((p) => p[0]!.transcript).join('').trim(), parts.every((p) => p.isFinal))
    }
    r.onerror = (e) => { if (e.error !== 'aborted') error.value = ERRORS[e.error] ?? 'Не получилось распознать речь.' }
    r.onend = () => { if (current === r) { listening.value = false; current = null } }
    try {
      r.start()
      listening.value = true
    } catch {
      current = null
      error.value = 'Не получилось включить микрофон.'
    }
  }
  const stop = () => current?.stop()
  onBeforeUnmount(() => { const r = current; current = null; r?.abort() })
  return { supported: !!Speech, listening, error, start, stop }
}
