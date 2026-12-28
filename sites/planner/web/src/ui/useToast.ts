import { ref } from 'vue'

export interface Toast { id: number; text: string; undo?: () => unknown }

const current = ref<Toast | null>(null)
let timer: ReturnType<typeof setTimeout> | undefined
let seq = 0

/** Одно короткое сообщение внизу. С undo вместо вопросов «вы уверены?». */
export function useToast() {
  const dismiss = () => {
    clearTimeout(timer)
    current.value = null
  }
  return {
    toast: current,
    dismiss,
    show(text: string, undo?: () => unknown) {
      clearTimeout(timer)
      current.value = { id: ++seq, text, undo }
      timer = setTimeout(dismiss, undo ? 6000 : 3000)
    },
    undo() {
      const action = current.value?.undo
      dismiss()
      void action?.()
    },
  }
}
