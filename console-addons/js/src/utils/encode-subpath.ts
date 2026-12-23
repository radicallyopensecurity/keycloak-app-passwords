export const encodeSubpath = (subpath: string) =>
  subpath.split('/').map(encodeURIComponent).join('/')
