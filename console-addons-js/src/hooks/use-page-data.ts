import { useCallback, useEffect, useState } from 'react'
import type { ConsolePageProps } from '../types'

export type PageData<T> = {
  data: T | undefined
  error: Error | undefined
  status: number | undefined
  loading: boolean
  reload: () => void
  setData: (data: T) => void
}

export const usePageData = <T>(
  fetch: ConsolePageProps['fetch'],
  path: string | undefined,
): PageData<T> => {
  const [data, setData] = useState<T>()
  const [error, setError] = useState<Error>()
  const [status, setStatus] = useState<number>()
  const [loading, setLoading] = useState(path !== undefined)
  const [round, setRound] = useState(0)

  useEffect(() => {
    if (path === undefined) {
      setLoading(false)
      return
    }

    let current = true

    setLoading(true)
    setError(undefined)
    setStatus(undefined)

    fetch(path)
      .then(async (response) => {
        if (current) {
          setStatus(response.status)
        }
        if (!response.ok) {
          throw new Error(`${response.status} ${response.statusText}`.trim())
        }
        return (await response.json()) as T
      })
      .then((value) => current && setData(value))
      .catch(
        (reason: unknown) =>
          current &&
          setError(
            reason instanceof Error ? reason : new Error(String(reason)),
          ),
      )
      .finally(() => current && setLoading(false))

    return () => {
      current = false
    }
  }, [fetch, path, round])

  const reload = useCallback(() => setRound((value) => value + 1), [])
  return { data, error, status, loading, reload, setData }
}
