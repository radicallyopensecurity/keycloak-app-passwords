import { PageSection, Spinner, Tab, TabTitleText } from "@patternfly/react-core"
import {
  label,
  usePageData,
  type ConsolePageProps,
} from "@radicallyopensecurity/keycloak-console-addons"
import {
  AlertsProvider,
  JsonEditorTab,
  RoutableTabs,
  DeleteModal,
  useAlerts,
  ViewHeader,
} from "@radicallyopensecurity/keycloak-console-addons/components"
import { useState } from "react"
import { Details } from "../account/react-shared"

const ATTRIBUTE = "example-react-shared.config"

type Config = { enabled?: boolean; [field: string]: unknown }

type Realm = { attributes?: Record<string, string> }

const parse = (value?: string): Config => {
  try {
    const config = JSON.parse(value ?? "")
    return config && typeof config === "object" && !Array.isArray(config) ? config : {}
  } catch {
    return {}
  }
}

function Settings(props: ConsolePageProps) {
  const { fetch, t, subpath, navigate } = props
  const { addAlert, addError } = useAlerts()
  const { data, error, loading, setData } = usePageData<Realm>(fetch, "")
  const config = parse(data?.attributes?.[ATTRIBUTE])

  const save = async (next: Config) => {
    const attributes = { ...data?.attributes, [ATTRIBUTE]: JSON.stringify(next) }
    const response = await fetch("", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ attributes }),
    })
    if (!response.ok) {
      addError(t("exampleReactSharedSaveError"), `HTTP ${response.status}`)
      return
    }
    setData({ ...data, attributes })
    addAlert(t("exampleReactSharedSaved"))
  }

  const [confirmingOff, setConfirmingOff] = useState(false)

  return (
    <>
      <ViewHeader
        data-testid="react-shared-header"
        t={t}
        title={t("exampleReactSharedTitle")}
        description={t("exampleReactSharedDescription")}
        helpUrl="https://github.com/radicallyopensecurity/keycloak-extensions/tree/main/console-addons#building-extensions"
        enabled={{
          isChecked: config.enabled !== false,
          isDisabled: loading || !!error,
          onChange: on => (on ? void save({ ...config, enabled: true }) : setConfirmingOff(true)),
        }}
      />
      <DeleteModal
        t={t}
        isOpen={confirmingOff}
        title={t("exampleReactSharedOffTitle")}
        description={t("exampleReactSharedOffMessage")}
        confirmLabel={label(t, "disable", "Disable")}
        onConfirm={() => {
          setConfirmingOff(false)
          void save({ ...config, enabled: false })
        }}
        onClose={() => setConfirmingOff(false)}
      />
      <RoutableTabs
        subpath={subpath}
        navigate={navigate}
        aria-label={t("exampleReactSharedTitle")}
      >
        <Tab
          eventKey="details"
          data-testid="react-shared-tab-details"
          title={<TabTitleText>{t("exampleReactSharedDetails")}</TabTitleText>}
        >
          <PageSection variant="light">
            <Details {...props} />
          </PageSection>
        </Tab>
        <Tab
          eventKey="json-editor"
          data-testid="react-shared-tab-json-editor"
          title={<TabTitleText>{label(t, "jsonEditor", "JSON editor")}</TabTitleText>}
        >
          {loading ? (
            <Spinner />
          ) : (
            <JsonEditorTab
              data-testid="react-shared-json"
              t={t}
              value={config}
              onSave={next => void save(next)}
              onInvalid={message => addError(t("exampleReactSharedInvalid"), message)}
            />
          )}
        </Tab>
      </RoutableTabs>
    </>
  )
}

export default function ReactSharedAdmin(props: ConsolePageProps) {
  return (
    <AlertsProvider>
      <Settings {...props} />
    </AlertsProvider>
  )
}
