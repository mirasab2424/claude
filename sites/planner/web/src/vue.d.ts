import 'vue-router'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    /** Доступен без входа. */
    open?: boolean
  }
}
