import {
  Alert,
  Button,
  DescriptionList,
  DescriptionListDescription,
  DescriptionListGroup,
  DescriptionListTerm,
} from "@patternfly/react-core"
import {
  usePageData,
  type ConsolePageProps,
} from "@radicallyopensecurity/keycloak-console-addons"
import {
  PageFrame,
  Subpaths,
} from "@radicallyopensecurity/keycloak-console-addons/components"

type UserInfo = { preferred_username: string }

export function Details({
  console: consoleName,
  environment,
  fetch,
  subpath,
  navigate,
}: ConsolePageProps) {
  const { data, error } = usePageData<UserInfo>(
    fetch,
    `/realms/${encodeURIComponent(environment.realm)}/protocol/openid-connect/userinfo`,
  )

  return (
    <>
      {error && (
        <Alert
          className="pf-v5-u-mb-md"
          variant="danger"
          isInline
          title={error.message}
        />
      )}
      <DescriptionList data-testid="react-shared">
        <DescriptionListGroup>
          <DescriptionListTerm>Console</DescriptionListTerm>
          <DescriptionListDescription data-testid="react-shared-console">
            {consoleName}
          </DescriptionListDescription>
        </DescriptionListGroup>
        <DescriptionListGroup>
          <DescriptionListTerm>User</DescriptionListTerm>
          <DescriptionListDescription data-testid="react-shared-user">
            {data?.preferred_username}
          </DescriptionListDescription>
        </DescriptionListGroup>
        <DescriptionListGroup>
          <DescriptionListTerm>Subpath</DescriptionListTerm>
          <DescriptionListDescription data-testid="react-shared-subpath">
            <Subpaths
              subpath={subpath}
              routes={{ "": () => "(root)", "detail/:id": ({ id }) => `detail/${id}` }}
            />
          </DescriptionListDescription>
        </DescriptionListGroup>
      </DescriptionList>
      <Button
        className="pf-v5-u-mt-md"
        data-testid="react-shared-next"
        variant="secondary"
        onClick={() => navigate("detail/42")}
      >
        Next
      </Button>
    </>
  )
}

export default function ReactShared(props: ConsolePageProps) {
  return (
    <PageFrame title={props.t("exampleReactSharedTitle")}>
      <Details {...props} />
    </PageFrame>
  )
}
