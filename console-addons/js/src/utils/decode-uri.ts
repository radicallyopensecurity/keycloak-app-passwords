export const decodeUri = (value: string) => {
  try {
    return decodeURIComponent(value)
  } catch {
    return undefined
  }
}
