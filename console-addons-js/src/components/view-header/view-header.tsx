import {
  Level,
  LevelItem,
  PageSection,
  Switch,
  Text,
  TextContent,
  Title,
} from '@patternfly/react-core'
import { ExternalLinkAltIcon } from '@patternfly/react-icons'
import type React from 'react'
import { label } from '../../i18n'
import type { ViewHeaderProps } from './types'

const isHttps = (url: string) => {
  try {
    return new URL(url).protocol === 'https:'
  } catch {
    return false
  }
}

export const ViewHeader: React.FC<ViewHeaderProps> = ({
  t,
  title,
  description,
  helpUrl,
  enabled,
  'data-testid': testId = 'view-header',
}) => {
  const help = helpUrl && isHttps(helpUrl) ? helpUrl : undefined

  return (
    <PageSection variant="light" className="pf-v5-u-pb-md" data-testid={testId}>
      <Level hasGutter>
        <LevelItem>
          <Title headingLevel="h1" data-testid={`${testId}-title`}>
            {title}
          </Title>
        </LevelItem>

        {enabled && (
          <LevelItem>
            <Switch
              id={enabled.id ?? 'console-addons-enabled'}
              data-testid={`${testId}-enabled`}
              label={label(t, 'enabled', 'Enabled')}
              labelOff={label(t, 'disabled', 'Disabled')}
              isChecked={enabled.isChecked}
              isDisabled={enabled.isDisabled}
              onChange={(_event, on) => enabled.onChange(on)}
            />
          </LevelItem>
        )}
      </Level>

      {(description || help) && (
        <TextContent className="pf-v5-u-mt-sm">
          <Text>
            {description}

            {help && (
              <>
                {' '}
                <a href={help} target="_blank" rel="noreferrer">
                  {label(t, 'learnMore', 'Learn more')} <ExternalLinkAltIcon />
                </a>
              </>
            )}
          </Text>
        </TextContent>
      )}
    </PageSection>
  )
}
