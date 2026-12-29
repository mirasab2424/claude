import { reactive, readonly } from 'vue'

const state = reactive({ open: false, help: false })

/** Поиск и команды открываются с любого экрана. */
export function useSearch() {
  return {
    searchState: readonly(state),
    openSearch(help = false) {
      state.open = true
      state.help = help
    },
    closeSearch() {
      state.open = false
    },
  }
}
