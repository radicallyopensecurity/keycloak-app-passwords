import { Form, PageSection, Spinner } from '@patternfly/react-core'
import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { label } from '../../i18n'
import { SettingsFooter } from '../settings-footer/settings-footer'
import type { JsonEditorTabProps } from './types'

const CodeEditor = lazy(() =>
  import('../code-editor/code-editor').then((module) => ({
    default: module.CodeEditor,
  })),
)

const BELOW_EDITOR = 88
const MIN_HEIGHT = 240

const pretty = (value: unknown) =>
  value === undefined ? '' : JSON.stringify(value, null, 2)

export const JsonEditorTab = <T,>({
  t,
  value,
  onSave,
  onInvalid,
  'aria-label': ariaLabel,
  saveLabel,
  revertLabel,
  code: draft,
  onCodeChange,
  readOnly = false,
  'data-testid': testId = 'json-editor',
}: JsonEditorTabProps<T>) => {
  const [ownDraft, setOwnDraft] = useState<string>()
  useEffect(() => setOwnDraft(undefined), [value])

  const setDraft = onCodeChange ?? setOwnDraft
  const code = (onCodeChange ? draft : ownDraft) ?? pretty(value)

  const ref = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState(MIN_HEIGHT)

  useLayoutEffect(() => {
    const fit = () => {
      const top = ref.current?.getBoundingClientRect().top ?? 0
      setHeight(Math.max(MIN_HEIGHT, window.innerHeight - top - BELOW_EDITOR))
    }

    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])

  const save = () => {
    let parsed: T

    try {
      parsed = JSON.parse(code)
    } catch (error) {
      onInvalid(error instanceof Error ? error.message : String(error))
      return
    }

    onSave(parsed)
  }

  return (
    <PageSection variant="light">
      <div ref={ref} data-testid={`${testId}-editor`}>
        <Suspense fallback={<Spinner />}>
          <CodeEditor
            aria-label={ariaLabel ?? label(t, 'jsonEditor', 'JSON editor')}
            language="json"
            value={code}
            onChange={setDraft}
            height={height}
            readOnly={readOnly}
          />
        </Suspense>
      </div>

      {!readOnly && (
        <Form isHorizontal onSubmit={(event) => event.preventDefault()}>
          <SettingsFooter
            t={t}
            onSave={save}
            onRevert={() => setDraft(undefined)}
            saveLabel={saveLabel}
            revertLabel={revertLabel}
            data-testid={testId}
          />
        </Form>
      )}
    </PageSection>
  )
}
