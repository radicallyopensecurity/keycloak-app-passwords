export const encodePath = (
  strings: TemplateStringsArray,
  ...values: unknown[]
) =>
  strings.reduce((path, part, index) => {
    if (index === 0) {
      return part
    }

    const value = String(values[index - 1])
    if (value === '' || value === '.' || value === '..') {
      throw new Error(
        `console-addons: ${JSON.stringify(value)} is no path segment`,
      )
    }

    return `${path}${encodeURIComponent(value)}${part}`
  }, '')
