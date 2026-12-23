import { Text, TextContent, TextVariants } from '@patternfly/react-core'
import { AngleDownIcon, AngleRightIcon } from '@patternfly/react-icons'
import type React from 'react'
import './category-heading.css'
import { testIdPart } from './utils'

type CategoryHeadingProps = {
  name: string
  open?: boolean
  toggle?: () => void
}

export const CategoryHeading: React.FC<CategoryHeadingProps> = ({
  name,
  open,
  toggle,
}) => {
  const testId = `account-dashboard-group-${testIdPart(name)}`

  return (
    <>
      <TextContent>
        <Text
          className="pf-v5-u-mt-lg"
          component={TextVariants.h2}
          data-testid={testId}
        >
          {toggle ? (
            <button
              type="button"
              className="account-dashboard__fold"
              aria-expanded={open}
              data-testid={`${testId}-toggle`}
              onClick={toggle}
            >
              {open ? <AngleDownIcon /> : <AngleRightIcon />} {name}
            </button>
          ) : (
            name
          )}
        </Text>
      </TextContent>

      <hr className="pf-v5-u-mb-lg" />
    </>
  )
}
