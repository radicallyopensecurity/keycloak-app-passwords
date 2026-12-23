import type { Mount } from "@radicallyopensecurity/keycloak-console-addons"
import { createApp, h, shallowReactive } from "vue"
import VuePage from "./VuePage.vue"

export const mount: Mount = (element, props) => {
  const state = shallowReactive({ page: props })
  const app = createApp({ render: () => h(VuePage, { page: state.page }) })
  app.mount(element)
  return {
    update: next => {
      state.page = next
    },
    unmount: () => app.unmount(),
  }
}
