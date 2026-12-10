export function loadLS<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key)
    return v ? (JSON.parse(v) as T) : fallback
  } catch {
    return fallback
  }
}

export function saveLS(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // quota exceeded / storage blocked: state stays in memory for this session
  }
}

// The login token and the page live per tab (sessionStorage): a client tab and an admin tab keep their own
// account, and a reload stays signed in
export const getToken = () => sessionStorage.getItem("token") ?? ""
export const setToken = (token: string) => sessionStorage.setItem("token", token)
// "checkout-draft": what the last person typed in the checkout (their address, their payment proof)
export const clearSession = () => ["token", "orders", "page", "user", "checkout-draft"].forEach((key) => sessionStorage.removeItem(key))

// Duplicating a tab copies its sessionStorage, and with it the account. Each tab holds a lock named after its id
// while it lives: if the id it inherited is still held, the original tab is open and this one is a copy, so it
// starts signed out on the home page
export async function claimTab() {
  const locks = navigator.locks
  if (!locks) return
  const hold = (name: string) =>
    new Promise<boolean>((resolve) =>
      locks.request(name, { ifAvailable: true }, (lock) => {
        resolve(!!lock)
        return lock ? new Promise(() => {}) : undefined
      }),
    )
  const inherited = sessionStorage.getItem("tab")
  if (inherited) {
    // A reload can start before the previous page let go of its lock: a few tries tell it apart from a copy
    for (let i = 0; i < 3; i++) {
      if (await hold(`tab:${inherited}`)) return
      await new Promise((r) => setTimeout(r, 100))
    }
    clearSession()
  }
  const id = crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`
  sessionStorage.setItem("tab", id)
  await hold(`tab:${id}`)
}

// Signing out in one tab signs out every tab of the same account (each tab can hold a different account)
export const SESSION_CHANNEL = "sesion"

export function loadSession<T>(key: string, fallback: T): T {
  try {
    const v = sessionStorage.getItem(key)
    return v ? (JSON.parse(v) as T) : fallback
  } catch {
    return fallback
  }
}
export const saveSession = (key: string, value: unknown) => {
  try {
    sessionStorage.setItem(key, JSON.stringify(value))
  } catch {
    // storage blocked: the next reload waits for the backend instead
  }
}
