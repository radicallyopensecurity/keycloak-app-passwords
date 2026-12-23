import CodeEditorComponent from '@uiw/react-textarea-code-editor'
import type React from 'react'
import type { CodeEditorProps } from './types'

export const CodeEditor: React.FC<CodeEditorProps> = ({
  onChange,
  height = 128,
  ...rest
}) => {
  return (
    <div style={{ height: `${height}px`, overflow: 'auto' }}>
      <CodeEditorComponent
        padding={15}
        minHeight={height}
        style={{
          fontFamily:
            'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace',
          fontSize: '16px',
        }}
        onChange={(event) => onChange(event.target.value)}
        {...rest}
      />
    </div>
  )
}
