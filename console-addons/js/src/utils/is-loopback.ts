const LOOPBACK = /^(localhost|127\.\d+\.\d+\.\d+|\[::1\])$/

export const isLoopback = (url: string) => {
  try {
    return LOOPBACK.test(new URL(url, location.href).hostname)
  } catch {
    return false
  }
}
