export type Notice = { id: string; text: string; restricted?: boolean }

export type Config = {
  version: number
  enabled: boolean
  greeting: string
  notices: Notice[]
}

export type NoticeRole = {
  id: string
  role: string | null
  groups: number
  users: number
}

export type Roles = { write: boolean; readRole: string; notices: NoticeRole[] }
