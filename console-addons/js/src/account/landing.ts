import { environment, signedInPages } from './console'

export const openIndexPage = () => {
  const base = new URL(environment.baseUrl).pathname.replace(/\/?$/, '/')
  void signedInPages().then((extra) => {
    const index = extra.find((page) => page.index)

    if (
      index &&
      (location.pathname === base || location.pathname === base.slice(0, -1))
    ) {
      history.replaceState(
        null,
        '',
        `${base}content/${index.id}${location.hash}`,
      )
      window.dispatchEvent(new PopStateEvent('popstate'))
    }
  })
}
