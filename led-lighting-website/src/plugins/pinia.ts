import { createPinia } from 'pinia'

export default defineNuxtPlugin((nuxtApp) => {
  // Public and admin pages both choose colors per surface. The legacy theme
  // store would override the document after hydration on dark-mode devices.
  nuxtApp.vueApp.use(createPinia())
})
