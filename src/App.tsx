import { Suspense, lazy, useEffect, useRef, useState } from "react"
import { appAlert } from "@/shared/components/AppDialog"
const AdminPanel = lazy(() => import("@/features/admin/pages/AdminPanel"))
const ChooseOwnPasswordPage = lazy(() => import("@/features/auth/pages/ChooseOwnPasswordPage"))
const ForgotPage = lazy(() => import("@/features/auth/pages/ForgotPage"))
const LoginPage = lazy(() => import("@/features/auth/pages/LoginPage"))
const RegisterPage = lazy(() => import("@/features/auth/pages/RegisterPage"))
const ResetPage = lazy(() => import("@/features/auth/pages/ResetPage"))
import { saveRegisteredClient, toUser } from "@/features/auth/services/auth.service"
const CheckoutPage = lazy(() => import("@/features/checkout/pages/CheckoutPage"))
const ClientApp = lazy(() => import("@/features/client/pages/ClientApp"))
const LandingPage = lazy(() => import("@/features/landing/pages/LandingPage"))
const LicensesPage = lazy(() => import("@/features/landing/pages/LicensesPage"))
const GuestMenuPage = lazy(() => import("@/features/menu/pages/GuestMenuPage"))
import { addCartItem, cleanCart } from "@/features/checkout/utils/cart"
import { cartOrderItems, hideUnverifiedMenu, loadMenu, refreshCartProducts } from "@/features/menu/services/menu.service"
import { loadOrders, orderFromDb, refreshOrders, saveOrders } from "@/features/orders/services/orders.service"
import { orderDbId } from "@/features/orders/utils/orders"
const ProfilePage = lazy(() => import("@/features/profile/pages/ProfilePage"))
import { saveProfile } from "@/features/profile/services/profile.service"
import AccountMenu from "@/shared/components/AccountMenu"
import { api, listenEvents } from "@/shared/services/api"
import { C } from "@/shared/styles/theme"
import type { ReturnSelection, AuthData, CartItem, DbRecord, Order, Page, User } from "@/shared/types"
import { clearSession, getToken, loadLS, loadSession, saveLS, saveSession, SESSION_CHANNEL } from "@/shared/utils/storage"

// ── App Root ───────────────────────────────────────────────────────────────────
// Pages a reload can reopen without an account («reset» needs the email typed before, so it isn't one)
const GUEST_PAGES: Page[] = ["checkout", "guest-menu", "login", "register", "forgot", "licenses"]
// The only page with its own address: /licencias opens it directly, also on a reload (vercel.json sends every path to the app)
const LICENSES_PATH = "/licencias"
const AUTH_PAGES: (Page | undefined)[] = ["login", "register", "forgot", "reset"]
const ACCOUNT_PAGES: Page[] = ["app", "admin", "profile" as Page]
function AppRoutes() {
  // A reload opens this tab's account at once (saved in the tab); the backend confirms it right after
  const [user, setUser] = useState<User | null>(() => (getToken() ? loadSession<User | null>("user", null) : null))
  // A reload stays on the same page (a guest too, on the pages it can reach without an account)
  const [page, setPage] = useState<Page>(() => {
    if (window.location.pathname === LICENSES_PATH) return "licenses"
    const last = sessionStorage.getItem("page") as Page | null
    // Its address decides: «/» after visiting /licencias is the home page
    if (last === "licenses") return "landing"
    if (user) return last || "app"
    return last && (GUEST_PAGES as string[]).includes(last) ? last : "landing"
  })
  // The cart is kept in the browser: one per account ("cart:<email>") and one for guests ("cart").
  // A reload with a session reads the account's (reading the guest one here wiped the account's cart)
  const [cart, setCart] = useState<CartItem[]>(() => cleanCart(loadLS(user ? `cart:${user.email.toLowerCase()}` : "cart", [])))
  const [forgotEmail, setForgotEmail] = useState("")
  const [, setOrdersVersion] = useState(0)
  const [clientView, setClientView] = useState<"menu" | "orders">("menu")

  const cartKey = user ? `cart:${user.email.toLowerCase()}` : "cart"
  useEffect(() => saveLS(cartKey, cart), [cart, cartKey])

  // Menu comes from the backend's catalog, which leaves out every product with an ingredient that isn't enough.
  // Without it nothing unverified is shown; it reloads when the tab comes back and every 2 minutes while visible,
  // so a product whose ingredient runs out disappears without reloading the page.
  // shortcut: polling every 2 min; push it over SSE (like the panel) if it must be instant
  const [, setMenuVersion] = useState(0)
  useEffect(() => {
    const refreshProducts = () => {
      loadMenu()
        .then(() => {
          setMenuVersion((v) => v + 1)
          setCart(refreshCartProducts)
          window.dispatchEvent(new Event("products-refreshed"))
        })
        .catch((err) => {
          console.warn("No se pudo cargar el menú del backend:", err)
          hideUnverifiedMenu()
          setMenuVersion((v) => v + 1)
        })
    }
    refreshProducts()
    const whenVisible = () => {
      if (document.visibilityState === "visible") refreshProducts()
    }
    const timer = window.setInterval(whenVisible, 2 * 60 * 1000)
    window.addEventListener("products-updated", refreshProducts)
    document.addEventListener("visibilitychange", whenVisible)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener("products-updated", refreshProducts)
      document.removeEventListener("visibilitychange", whenVisible)
    }
  }, [])

  // Listen for admin user updates from the AdminProfilePage
  useEffect(() => {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent
      const updatedUser = customEvent.detail as User
      setUser(updatedUser)
    }
    window.addEventListener("admin-user-updated", handler)
    return () => window.removeEventListener("admin-user-updated", handler)
  }, [])

  // Orders come from the backend; the panel opens once they're loaded
  const [ordersLoadedFor, setOrdersLoadedFor] = useState("")
  useEffect(() => {
    if (!user || user.mustChangePassword) return
    let active = true
    let loading = false
    const refresh = () => {
      if (loading || document.visibilityState === "hidden") return
      loading = true
      refreshOrders(user.role)
        .catch((err) => console.warn("No se pudieron cargar los pedidos del backend:", err))
        .finally(() => {
          loading = false
          if (!active) return
          setOrdersLoadedFor(user.email)
          setOrdersVersion((version) => version + 1)
        })
    }
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") refresh()
    }
    refresh()
    // Staff hear at once when a client places an order or edits their profile
    const live = new AbortController()
    if (user.role === "admin")
      listenEvents("/panel/eventos", (module) => {
        if (module === "pedidos") refresh()
        window.dispatchEvent(new CustomEvent("panel-change", { detail: module }))
        if (module === "clientes") window.dispatchEvent(new Event("profile-updated"))
      }, live.signal)
    // Clients hear at once when the admin changes one of their orders
    else listenEvents("/pedidos/mios/eventos", refresh, live.signal)
    // Changes arrive at once over the events above; this is only a safety net if the stream drops (it was every 15 s:
    // each tab re-read every order from the database 4 times a minute)
    const interval = window.setInterval(refresh, 60000)
    window.addEventListener("focus", refresh)
    document.addEventListener("visibilitychange", onVisibilityChange)
    return () => {
      active = false
      live.abort()
      window.clearInterval(interval)
      window.removeEventListener("focus", refresh)
      document.removeEventListener("visibilitychange", onVisibilityChange)
    }
  }, [user?.email, user?.role, user?.mustChangePassword])

  // Re-read on every render so status changes made in the admin panel show up
  const orders = user
    ? loadOrders().filter((o) => o.email === user.email)
    : []

  // Profile (phone, cédula, addresses) is saved per email, so it survives logout
  const saveUserLocally = (u: User) => {
    saveLS(`profile:${u.email.toLowerCase()}`, u)
    saveRegisteredClient(u)
    setUser(u)
  }
  // Leaves out empty optional fields and tells the admin panel to re-read Usuarios / Clientes
  const persistUserProfile = saveProfile
  const updateUser = (u: User) => {
    saveUserLocally(u)
    // Name, document, phone and addresses live in the backend (the photo stays in this browser)
    if (getToken())
      persistUserProfile(u).catch((err) => appAlert(`No se pudieron guardar tus datos: ${(err as Error).message}`, "No se guardó"))
  }
  // `next`: where to go; without it (the session check on load) the user stays where they are
  const login = (u: User, next?: Page) => {
    const saved = loadLS<User | null>(`profile:${u.email.toLowerCase()}`, null)
    // What the backend has wins; the browser copy only fills the gaps (e.g. the photo)
    const fromBackend = Object.fromEntries(Object.entries(u).filter(([, v]) => v !== undefined)) as User
    const authenticatedUser = saved ? { ...saved, ...fromBackend, password: undefined } : u
    // What was added as a guest joins the account's saved cart; the guest cart is emptied
    const accountCart = cleanCart(loadLS(`cart:${u.email.toLowerCase()}`, []))
    setCart(user ? accountCart : cart.reduce(addCartItem, accountCart))
    if (!user) localStorage.removeItem("cart")
    if (authenticatedUser.mustChangePassword) setUser(authenticatedUser)
    // Only kept in this browser: logging in must not write the profile back (the backend copy is the newest)
    else saveUserLocally(authenticatedUser)
    if (next === undefined) return
    setClientView("menu")
    setPage(next)
  }
  // The tab's last page (or /licencias when that's the address), read once before any effect saves the current one,
  // and the page this load opened on
  const [lastPage] = useState(() => (window.location.pathname === LICENSES_PATH ? "licenses" : sessionStorage.getItem("page") || "app") as Page)
  const [bootPage] = useState(page)
  // Checks the saved token with the backend: refreshes the account, or signs out if the session expired
  useEffect(() => {
    if (!getToken()) return
    api<Omit<AuthData, "token">>("/auth/me")
      .then((data) => {
        login(toUser({ ...data, token: getToken() } as AuthData))
        // Back to the tab's last page only if the person hasn't moved meanwhile (a slow answer mustn't pull
        // them out of the cart or the checkout)
        setPage((current) => (current === bootPage ? lastPage : current))
      })
      // Only a rejected token (expired, deleted user) signs out; no connection or a server error keeps the session
      .catch((err: Error & { status?: number }) => { if (err.status === 401 || err.status === 403) logout() })
  }, [])
  // Each page is a step in the browser's history, so «atrás» returns to the previous page instead of leaving the site.
  // Entering the account replaces the sign-in step: «atrás» doesn't reopen the login
  useEffect(() => {
    sessionStorage.setItem("page", page)
    const from = window.history.state?.page as Page | undefined
    if (from === page) return // came here with «atrás» / «adelante»
    const url = page === "licenses" ? LICENSES_PATH : `/${window.location.pathname === LICENSES_PATH ? "" : window.location.search}${window.location.hash}`
    const replace = !from || (AUTH_PAGES.includes(from) && !AUTH_PAGES.includes(page))
    window.history[replace ? "replaceState" : "pushState"]({ page }, "", url)
  }, [page])
  // Account pages need the session: going back to one after signing out lands on the home page
  const userRef = useRef(user)
  userRef.current = user
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const target = (e.state?.page as Page | undefined) ?? (window.location.pathname === LICENSES_PATH ? "licenses" : "landing")
      setPage(ACCOUNT_PAGES.includes(target) && !userRef.current ? "landing" : target)
    }
    window.addEventListener("popstate", onPop)
    return () => window.removeEventListener("popstate", onPop)
  }, [])
  useEffect(() => {
    if (user) saveSession("user", { ...user, password: undefined })
  }, [user])
  const logout = () => {
    clearSession()
    setOrdersLoadedFor("")
    // The account's cart stays saved under its own key; the next person starts empty
    setCart([])
    setUser(null)
    setPage("landing")
  }
  // The «Cerrar sesión» button: also signs out the other open tabs of this account
  const signOut = () => {
    if (user && "BroadcastChannel" in window) {
      const channel = new BroadcastChannel(SESSION_CHANNEL)
      channel.postMessage(user.email.toLowerCase())
      channel.close()
    }
    logout()
  }
  useEffect(() => {
    if (!user || !("BroadcastChannel" in window)) return
    const channel = new BroadcastChannel(SESSION_CHANNEL)
    channel.onmessage = (e) => {
      if (e.data !== user.email.toLowerCase()) return
      logout()
      appAlert("Cerraste sesión en otra pestaña.", "Sesión cerrada")
    }
    return () => channel.close()
  }, [user?.email])
  // 30 minutes without mouse, keyboard, touch or scroll: the session closes and the login opens
  useEffect(() => {
    if (!user) return
    let timer = 0
    const reset = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        logout()
        setPage("login")
        appAlert("Tu sesión se cerró por inactividad. Inicia sesión de nuevo.", "Sesión cerrada")
      }, 30 * 60 * 1000)
    }
    const events = ["mousemove", "mousedown", "keydown", "touchstart", "scroll"]
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }))
    reset()
    return () => {
      window.clearTimeout(timer)
      events.forEach((e) => window.removeEventListener(e, reset))
    }
  }, [user])
  const updateOrders = (fn: (o: Order[]) => Order[]) => {
    saveOrders(fn(loadOrders()))
    setOrdersVersion((v) => v + 1)
  }
  // The backend puts a rejected payment back to "Pendiente de verificación"
  // Resolves to the error message (the detail shows it next to the form), or "" when saved
  const setVoucher = (id: string, voucher: string, valor: number, dudoso = false) =>
    api<DbRecord>(`/pedidos/${orderDbId(id)}/comprobante`, "PATCH", { comprobante: voucher, valor, dudoso })
      .then((p) => {
        updateOrders((os) => os.map((o) => (o.id === id ? orderFromDb(p) : o)))
        return ""
      })
      .catch((err) => (err as Error).message)
  const removeVoucher = (id: string, index: number) =>
    api<DbRecord>(`/pedidos/${orderDbId(id)}/comprobantes/${index}`, "DELETE")
      .then((p) => {
        updateOrders((os) => os.map((o) => (o.id === id ? orderFromDb(p) : o)))
        return ""
      })
      .catch((err) => (err as Error).message)
  const requestReturn = (id: string, motivo: string, productos: ReturnSelection[], reemplazo?: string) =>
    api<DbRecord>(`/pedidos/${orderDbId(id)}/devolucion`, "POST", { motivo, productos, reemplazo })
      .then((p) => {
        updateOrders((os) => os.map((o) => (o.id === id ? orderFromDb(p) : o)))
        return ""
      })
      .catch((err) => (err as Error).message)
  const goCheckout = () => {
    setPage("checkout")
  }
  const goGuestMenu = () => {
    setPage("guest-menu")
  }
  // From another page's top bar to a section of the home page (it scrolls there when it opens)
  const goHomeSection = (href: string) => {
    window.history.replaceState(null, "", href)
    setPage("landing")
  }

  // Nothing else is shown until the provisional password from the sign-up e-mail is replaced
  if (user?.mustChangePassword)
    return (
      <ChooseOwnPasswordPage
        user={user}
        onDone={() => {
          const updated = { ...user, mustChangePassword: false }
          setUser(updated)
          saveLS(`profile:${updated.email.toLowerCase()}`, updated)
        }}
        onLogout={signOut}
      />
    )
  if (page === "login")
    return (
      <LoginPage
        onLogin={(u) => login(u, u.role === "admin" ? "admin" : "app")}
        onRegister={() => setPage("register")}
        onForgot={() => setPage("forgot")}
        onBack={() => setPage("landing")}
      />
    )
  if (page === "register")
    return (
      <RegisterPage
        onVerify={(u) => {
          saveLS(`profile:${u.email}`, u)
          saveRegisteredClient(u)
          setPage("login")
        }}
        onLoginLink={() => setPage("login")}
        onBack={() => setPage("landing")}
      />
    )
  if (page === "forgot")
    return (
      <ForgotPage
        onReset={(e) => {
          setForgotEmail(e)
          setPage("reset")
        }}
        onBack={() => setPage("landing")}
        onLogin={() => setPage("login")}
      />
    )
  if (page === "reset")
    return (
      <ResetPage
        email={forgotEmail}
        onDone={() => setPage("login")}
        onBack={() => setPage("landing")}
        onLogin={() => setPage("login")}
      />
    )
  if (page === "guest-menu")
    return (
      <GuestMenuPage
        cart={cart}
        setCart={setCart}
        onNav={goHomeSection}
        onLogin={() => setPage("login")}
        onCheckout={goCheckout}
      />
    )
  if (page === "checkout")
    return (
      <CheckoutPage
        cart={cart}
        setCart={setCart}
        user={user}
        onLogin={(u) => login(u, "checkout")}
        onForgot={() => setPage("forgot")}
        onBack={() => setPage(user ? "app" : "landing")}
        onPlaceOrder={async (info, shouldSaveAddress) => {
          if (!user) return
          if (shouldSaveAddress) {
            const normalizedAddress = info.direccion.trim()
            const updatedUser = {
              ...user,
              addresses: [
                normalizedAddress,
                ...(user.addresses || []).filter(
                  (address) => address.trim().toLowerCase() !== normalizedAddress.toLowerCase(),
                ),
              ],
            }
            if (getToken()) await persistUserProfile(updatedUser)
            saveUserLocally(updatedUser)
          }
          // The backend prices the order with the menu in the database and sets its status
          const created = await api<DbRecord>("/pedidos", "POST", {
            nombre: info.nombre,
            telefono: info.telefono,
            tipo_entrega: info.tipoEntrega,
            direccion: info.direccion,
            id_barrio: info.barrioId,
            ubicacion: info.ubicacion,
            nombre_barrio: info.barrio,
            notas: info.notas,
            pago: info.pago,
            comprobante: info.voucher,
            ...(info.voucher ? { comprobante_dudoso: !!info.voucherDoubtful } : {}),
            ...(info.mixedTransfer ? { pago_mixto: { transferencia: info.mixedTransfer } } : {}),
            items: cartOrderItems(cart),
          })
          updateOrders((os) => [orderFromDb(created), ...os])
          setCart([])
          return Number(created.total)
        }}
        onComplete={() => {
          setClientView("orders")
          setPage("app")
        }}
      />
    )
  if (page === "app" && user)
    return (
      <ClientApp
        user={user}
        onLogout={signOut}
        onAdmin={() => setPage("admin")}
        onCheckout={goCheckout}
        onProfile={() => setPage("profile" as Page)}
        onNav={goHomeSection}
        cart={cart}
        setCart={setCart}
        orders={orders}
        onVoucher={setVoucher}
        onRemoveVoucher={removeVoucher}
        onReturn={requestReturn}
        initialView={clientView}
      />
    )
  if (page === "profile" as Page && user)
    return (
      <ProfilePage
        user={user}
        onBack={() => setPage("app")}
        onLogout={signOut}
        onUpdateUser={updateUser}
        onOrders={() => {
          setClientView("orders")
          setPage("app")
        }}
      />
    )
  if (page === "admin" && user?.role === "admin" && ordersLoadedFor !== user.email)
    return (
      <div className="min-h-screen flex items-center justify-center text-sm" style={{ color: C.mustard }}>
        Cargando pedidos…
      </div>
    )
  if (page === "admin" && user?.role === "admin")
    return (
      <AdminPanel
        onSwitchToClient={() => setPage(user ? "app" : "landing")}
        onLogout={signOut}
        user={user}
      />
    )
  const accountMenu =
    user && !user.mustChangePassword ? (
      <AccountMenu
        user={user}
        dark={false}
        onProfile={() => setPage("profile" as Page)}
        onOrders={() => {
          setClientView("orders")
          setPage("app")
        }}
        onAdmin={() => setPage("admin")}
        onLogout={signOut}
      />
    ) : undefined
  // A client with an open session goes straight back to their menu
  const openLogin = () => setPage(user ? "app" : "login")
  const openMenu = user
    ? () => {
        setClientView("menu")
        setPage("app")
      }
    : goGuestMenu
  if (page === "licenses")
    return (
      <LicensesPage
        account={accountMenu}
        cartCount={cart.reduce((n, item) => n + item.qty, 0)}
        onCheckout={goCheckout}
        onLogin={openLogin}
        onOrder={openMenu}
        onNav={goHomeSection}
        onHome={() => setPage("landing")}
      />
    )
  return (
    <LandingPage
      account={accountMenu}
      onLogin={openLogin}
      onGuestMenu={openMenu}
      onCheckout={goCheckout}
      onLicenses={() => setPage("licenses")}
      cart={cart}
      setCart={setCart}
    />
  )
}

// Each page is its own file: the landing doesn't download the admin panel, and the reverse
export default function App() {
  return (
    <Suspense fallback={null}>
      <AppRoutes />
    </Suspense>
  )
}
