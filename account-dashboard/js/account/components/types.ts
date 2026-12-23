export type Tile = {
  id: string
  name: string
  url: string
  description?: string
  icon?: string
  category?: string
}

export type Settings = {
  showIcon?: boolean
  showName?: boolean
  showDescription?: boolean
  collapsibleCategories?: boolean
}
