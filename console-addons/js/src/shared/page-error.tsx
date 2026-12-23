import type React from 'react'

type PageErrorProps = { error: unknown }

export const PageError: React.FC<PageErrorProps> = ({ error }) => (
  <section className="pf-v5-c-page__main-section">
    <div className="pf-v5-c-alert pf-m-danger pf-m-inline" role="alert">
      <p className="pf-v5-c-alert__title">This page could not load</p>
      <div className="pf-v5-c-alert__description">
        {error instanceof Error ? error.message : String(error)}
      </div>
    </div>
  </section>
)
