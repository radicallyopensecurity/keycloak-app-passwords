export type AppPassword = {
  name: string
  created: string | null
  label: string | null
}

export type Generated = { name: string; password: string; created: string }

export type Confirm = { name: string; action: 'regenerate' | 'delete' }
