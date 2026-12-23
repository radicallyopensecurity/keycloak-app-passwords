export const CLIENT_MISSING = 'client-missing'

export const CREATE_CLIENT_QUERY = 'createClient=true'

export const withCreateClient = (path: string) =>
  `${path}${path.includes('?') ? '&' : '?'}${CREATE_CLIENT_QUERY}`

export const isClientMissing = async (response: Response) => {
  if (response.status !== 409) {
    return false
  }
  const body = await response
    .clone()
    .json()
    .catch(() => ({}))
  return body.error === CLIENT_MISSING
}
