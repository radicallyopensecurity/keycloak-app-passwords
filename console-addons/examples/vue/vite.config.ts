import { consoleAddons } from "@radicallyopensecurity/keycloak-console-addons/vite-plugin"
import vue from "@vitejs/plugin-vue"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [
    vue(),
    consoleAddons({ resources: "resources", react: false, devPort: 5175 }),
  ],
})
