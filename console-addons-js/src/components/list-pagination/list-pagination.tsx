import { Pagination } from '@patternfly/react-core'
import type React from 'react'
import type { ListPaginationProps } from './types'

export const ListPagination: React.FC<ListPaginationProps> = ({
  page,
  perPage,
  count,
  hasMore,
  onPage,
  onPerPage,
  'data-testid': testId = 'pagination',
}) => (
  <Pagination
    data-testid={testId}
    isCompact
    page={page}
    perPage={perPage}
    itemCount={(page - 1) * perPage + count + (hasMore ? 1 : 0)}
    toggleTemplate={({ firstIndex, lastIndex }) => (
      <b>
        {firstIndex} - {lastIndex}
      </b>
    )}
    onSetPage={(_event, next) => onPage(next)}
    onPerPageSelect={(_event, next) => {
      onPerPage(next)
      onPage(1)
    }}
  />
)
