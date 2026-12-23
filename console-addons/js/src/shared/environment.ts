export const readEnvironment = <T>(): T =>
  JSON.parse(document.getElementById('environment')!.textContent!)
