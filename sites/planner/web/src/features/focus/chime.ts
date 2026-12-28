import { ref, watch } from 'vue'

/** Звук включают на каждом устройстве отдельно: на работе он может мешать. По умолчанию выключен. */
const KEY = 'planner-focus-sound'
const read = () => { try { return localStorage.getItem(KEY) === '1' } catch { return false } }
export const soundOn = ref(read())
watch(soundOn, (on) => { try { localStorage.setItem(KEY, on ? '1' : '0') } catch { /* хранилище закрыто — запомним до перезагрузки */ } }, { flush: 'sync' })

let audio: AudioContext | undefined
/** Браузер разрешает звук только после касания, поэтому готовим его заранее, на любом нажатии. */
export function unlock() {
  if (!soundOn.value || typeof AudioContext === 'undefined') return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') void audio.resume()
}

/** Две мягкие ноты, меньше двух секунд. */
export function chime() {
  if (!soundOn.value) return
  unlock()
  if (!audio) return
  for (const [hz, delay] of [[523.25, 0], [659.25, 0.28]] as const) {
    const at = audio.currentTime + 0.05 + delay
    const tone = audio.createOscillator()
    const gain = audio.createGain()
    tone.frequency.value = hz
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(0.12, at + 0.03)
    gain.gain.exponentialRampToValueAtTime(0.001, at + 1.4)
    tone.connect(gain).connect(audio.destination)
    tone.start(at)
    tone.stop(at + 1.5)
  }
}
