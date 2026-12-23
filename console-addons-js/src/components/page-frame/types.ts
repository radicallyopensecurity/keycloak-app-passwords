import type { PropsWithChildren, ReactNode } from 'react'

export type PageFrameProps = PropsWithChildren<{
  title: ReactNode
  description?: ReactNode
  before?: ReactNode
  loading?: boolean
  error?: ReactNode
  isFilled?: boolean
  'data-testid'?: string
}>

export type PageFrameContentProps = Pick<
  PageFrameProps,
  'loading' | 'error' | 'children' | 'data-testid'
>
