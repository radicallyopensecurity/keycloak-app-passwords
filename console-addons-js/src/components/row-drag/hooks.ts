import { useState, type DragEvent } from 'react'
import type { RowDragOptions, RowDragProps } from './types'

export const useRowDrag = ({
  onMove,
  canDrop = () => true,
  dropClassName,
}: RowDragOptions) => {
  const [dragged, setDragged] = useState<number>()
  const [over, setOver] = useState<number>()

  const drop = (target: number) => {
    setOver(undefined)

    if (dragged === undefined || dragged === target) {
      return
    }

    onMove(dragged, target)
    setDragged(undefined)
  }

  return (index: number): RowDragProps => ({
    className:
      over === index
        ? `pf-v5-c-table__tr ${dropClassName}`
        : 'pf-v5-c-table__tr',

    draggable: true,

    onDragStart: (event: DragEvent) => {
      event.dataTransfer.effectAllowed = 'move'
      setDragged(index)
    },

    onDragEnd: () => {
      setDragged(undefined)
      setOver(undefined)
    },

    onDragOver: (event: DragEvent) => {
      if (dragged === undefined || !canDrop(dragged, index)) {
        return
      }

      event.preventDefault()
      setOver(index)
    },

    onDragLeave: () =>
      setOver((current) => (current === index ? undefined : current)),

    onDrop: (event: DragEvent) => {
      event.preventDefault()
      drop(index)
    },
  })
}
