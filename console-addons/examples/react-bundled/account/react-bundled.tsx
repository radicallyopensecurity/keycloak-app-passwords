import type { ConsolePageProps } from "@radicallyopensecurity/keycloak-console-addons"
import { mountReact } from "@radicallyopensecurity/keycloak-console-addons/mount"
import { useEffect, useState, version } from "react"
import { createRoot } from "react-dom/client"

function ReactBundled({
  console: consoleName,
  environment,
  fetch,
  t,
  subpath,
  navigate,
}: ConsolePageProps) {
  const [user, setUser] = useState("")

  useEffect(() => {
    fetch(`/realms/${encodeURIComponent(environment.realm)}/protocol/openid-connect/userinfo`)
      .then(response => response.json())
      .then(info => setUser(info.preferred_username))
  }, [fetch])

  return (
    <section data-testid="react-bundled">
      <h1>{t("exampleReactBundledTitle")}</h1>
      <p data-testid="react-bundled-version">{version}</p>
      <p data-testid="react-bundled-console">{consoleName}</p>
      <p data-testid="react-bundled-user">{user}</p>
      <p data-testid="react-bundled-subpath">{subpath || "(root)"}</p>
      <button
        data-testid="react-bundled-next"
        type="button"
        onClick={() => navigate("detail/42")}
      >
        Next
      </button>
    </section>
  )
}

export const mount = mountReact(ReactBundled, createRoot)
