import { consoleAddons } from "@radicallyopensecurity/keycloak-console-addons/vite-plugin"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [consoleAddons({ resources: "resources", react: "bundled", devPort: 5174 })],
})
