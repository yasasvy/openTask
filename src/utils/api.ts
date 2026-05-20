export function simulateApiResult() {
  return new Promise<boolean>((resolve) => {
    window.setTimeout(() => resolve(Math.random() < 0.1), 2000)
  })
}
