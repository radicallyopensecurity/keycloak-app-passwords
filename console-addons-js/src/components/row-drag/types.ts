import type { DragEvent } from 'react'

export type RowDragProps = {
  className: string
  draggable: boolean
  onDragStart: (event: DragEvent) => void
  onDragEnd: () => void
  onDragOver: (event: DragEvent) => void
  onDragLeave: () => void
  onDrop: (event: DragEvent) => void
}

export type RowDragOptions = {
  onMove: (dragged: number, target: number) => void
  canDrop?: (dragged: number, target: number) => boolean
  dropClassName: string
}
