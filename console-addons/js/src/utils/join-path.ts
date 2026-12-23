const SEPARATOR = '/'

export const joinPath = (...paths: string[]) => {
  return paths
    .map((path, index) => {
      if (index > 0 && path.startsWith(SEPARATOR)) {
        path = path.slice(1)
      }
      if (index < paths.length - 1 && path.endsWith(SEPARATOR)) {
        path = path.slice(0, -1)
      }
      return path
    })
    .join(SEPARATOR)
}
