export type ListPaginationProps = {
  page: number
  perPage: number
  count: number
  hasMore: boolean
  onPage: (page: number) => void
  onPerPage: (perPage: number) => void
  'data-testid'?: string
}
