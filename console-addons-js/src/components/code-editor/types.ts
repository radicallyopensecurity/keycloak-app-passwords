export type CodeEditorProps = {
  id?: string
  'aria-label'?: string
  value: string
  onChange: (value: string) => void
  language?: string
  height?: number
  readOnly?: boolean
}
