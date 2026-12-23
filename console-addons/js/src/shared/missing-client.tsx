import type React from 'react'

type MissingClientProps = { realm: string; clientId: string }

export const MissingClient: React.FC<MissingClientProps> = ({
  realm,
  clientId,
}) => (
  <section className="pf-v5-c-page__main-section">
    <div
      className="pf-v5-c-alert pf-m-danger pf-m-inline"
      role="alert"
      data-testid="console-addons-missing-client"
    >
      <p
        className="pf-v5-c-alert__title"
        data-testid="console-addons-missing-client-title"
      >
        This page cannot sign in
      </p>
      <div
        className="pf-v5-c-alert__description"
        data-testid="console-addons-missing-client-description"
      >
        Pages added by extensions need a public client named {clientId} in the
        realm {realm}. Keycloak creates it again when it restarts.
      </div>
    </div>
  </section>
)
