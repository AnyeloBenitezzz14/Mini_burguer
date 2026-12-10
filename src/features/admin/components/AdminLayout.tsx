import AdminProfilePage from "@/features/admin/pages/AdminProfilePage"
import { saveProfile } from "@/features/profile/services/profile.service"
import { Ico } from "@/shared/components/icons"
import { fmt } from "@/shared/utils/format"
import { isAdminRole } from "@/features/admin/utils/rows"
import { C } from "@/shared/styles/theme"
import type { User } from "@/shared/types"
import { loadLS, saveLS } from "@/shared/utils/storage"
import type { AdminPanelState } from "@/features/admin/types"
import type { ReactNode } from "react"

export default function AdminLayout(adminState: AdminPanelState): ReactNode {
  const {
    AnulModal,
    CRUDModal,
    Dashboard,
    DelModal,
    GenericTable,
    PaymentRejectionModal,
    ProductionPncModal,
    QuickClientModal,
    SidebarContent,
    dark,
    dropRef,
    markAllNotificationsRead,
    markNotificationRead,
    notifications,
    notificationsOpen,
    notificationsRef,
    onSwitchToClient,
    onLogout,
    profileOpen,
    readNotifications,
    errorToast,
    setErrorToast,
    notifyError,
    saveToast,
    newOrderToast,
    setNewOrderToast,
    openView,
    modal,
    rows,
    section,
    sectionLabel,
    visibleMenu,
    setNotificationsOpen,
    setProfileOpen,
    setSection,
    setShowAdminProfile,
    setSidebarCollapsed,
    setSidebarHovered,
    setSidebarOpen,
    setTheme,
    setUndoAnul,
    showAdminProfile,
    sidebarCollapsed,
    sidebarManuallyCollapsed,
    sidebarOpen,
    t,
    toggleStatus,
    undoAnul,
    unreadNotifications,
    user,
  } = adminState
  const headerButtonBg = dark ? "#30271C" : "#F1E5CF"
  const headerButtonActiveBg = dark ? "#443524" : "#EAD8B6"
  const canExpandOnHover = user?.roles ? user.roles.some(isAdminRole) : user?.role === "admin"

  return (
    <div
      className="admin-panel flex h-screen overflow-hidden"
      data-theme={dark ? "dark" : "light"}
      data-section={section}
      // Theme colours for the panel-wide CSS rules (search box, row actions)
      style={{
        background: t.bg,
        fontFamily: "DM Sans, sans-serif",
        ["--admin-input" as string]: t.input,
        ["--admin-input-b" as string]: t.inputB,
        ["--admin-text" as string]: t.text,
        ["--admin-muted" as string]: t.muted,
        ["--admin-hover" as string]: t.hover,
      }}
    >
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden"
          style={{ background: "rgba(0,0,0,0.55)" }}
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <aside
        onPointerEnter={(event) => {
          if (canExpandOnHover && event.pointerType === "mouse" && window.matchMedia("(min-width: 1024px)").matches) {
            setSidebarHovered(true)
          }
        }}
        onPointerLeave={() => setSidebarHovered(false)}
        className={`fixed inset-y-0 left-0 z-50 flex w-[208px] shrink-0 flex-col overflow-hidden transition-[transform,width,box-shadow] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] lg:static ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        } ${sidebarCollapsed ? "lg:w-[72px]" : ""}`}
        style={{
          background: dark ? t.sidebarBg : `linear-gradient(180deg, ${t.sidebarBg} 0%, #fff 18%, #fff 79%, ${t.sidebarBg} 100%)`,
          borderRight: `1px solid ${t.sidebarBd}`,
        }}
      >
        {/* Called, not mounted: as <SidebarContent /> it was a new component on every render and the menu
            remounted (its submenu animation replayed) whenever anything in the panel changed */}
        {SidebarContent()}
      </aside>
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <header
          className="admin-header flex h-[var(--admin-header-height)] shrink-0 items-center gap-3 px-4"
          style={{ background: t.hdrBg, borderBottom: `1px solid ${t.hdrBd}` }}
        >
          {/* Phones: slides the menu in; desktop: shows or hides the menu's labels */}
          <button
            onClick={() =>
              window.innerWidth >= 1024 ? setSidebarCollapsed(!sidebarManuallyCollapsed) : setSidebarOpen(!sidebarOpen)
            }
            aria-label={sidebarManuallyCollapsed && !sidebarOpen ? "Abrir el menú" : "Cerrar el menú"}
            title={sidebarManuallyCollapsed && !sidebarOpen ? "Abrir el menú" : "Cerrar el menú"}
            className="p-2 rounded-xl cursor-pointer"
            style={{ color: t.muted, background: t.input }}
          >
            {Ico.menu}
          </button>
          <div className="min-w-0">
            {visibleMenu.find((group) => group.children.some((child) => child.key === section)) && (
              <div className="truncate text-[11px] font-medium leading-tight" style={{ color: t.muted }}>
                {visibleMenu.find((group) => group.children.some((child) => child.key === section))?.label}
              </div>
            )}
            <h1 key={section} className="admin-title-enter truncate text-lg font-semibold leading-tight" style={{ color: t.text }}>
              {sectionLabel}
            </h1>
          </div>
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            {/* Admin notifications */}
            <div className="relative" ref={notificationsRef}>
              <button
                type="button"
                title="Notificaciones"
                aria-label={`Notificaciones, ${unreadNotifications} sin leer`}
                aria-expanded={notificationsOpen}
                aria-haspopup="dialog"
                aria-controls={notificationsOpen ? "admin-notifications" : undefined}
                onClick={() => {
                  setNotificationsOpen((open) => !open)
                  setProfileOpen(false)
                }}
                className="admin-header-icon relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl"
                style={{
                  background: notificationsOpen ? headerButtonActiveBg : undefined,
                  color: notificationsOpen ? "var(--admin-heading-gold)" : t.muted,
                }}
              >
                <span className={`flex ${unreadNotifications > 0 ? "admin-bell-ring" : ""}`}>{Ico.bell}</span>
                {unreadNotifications > 0 && (
                  <span
                    key={unreadNotifications}
                    className="admin-badge-pop absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold leading-none tabular-nums"
                    // The ring in the header's colour separates it from the bell
                    style={{ background: C.red, color: "#fff", boxShadow: `0 0 0 2px ${t.hdrBg}` }}
                  >
                    {unreadNotifications > 99 ? "99+" : unreadNotifications}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div
                  id="admin-notifications"
                  role="dialog"
                  aria-labelledby="admin-notifications-title"
                  className="admin-pop fixed inset-x-3 top-[calc(var(--admin-header-height)+0.5rem)] z-[60] flex max-h-[min(27rem,calc(100dvh-var(--admin-header-height)-1.25rem))] min-w-0 flex-col overflow-hidden rounded-2xl border p-2.5 shadow-xl sm:inset-x-auto sm:right-4 sm:w-[24rem] lg:absolute lg:right-0 lg:top-11"
                  style={{ background: t.card, borderColor: t.border }}
                >
                  <div className="flex shrink-0 flex-wrap items-center gap-2 border-b px-0.5 pb-2" style={{ borderColor: t.border }}>
                    <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-lg bg-[color-mix(in_srgb,var(--brand-gold)_20%,transparent)] text-[var(--admin-heading-gold)] [&>svg]:size-4">
                      {Ico.bell}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h2 id="admin-notifications-title" className="admin-notifications-title text-lg leading-none font-bold">
                        Notificaciones
                      </h2>
                      <p aria-live="polite" className="mt-0.5 flex items-center gap-1.5 text-[0.75rem]" style={{ color: t.muted }}>
                        {unreadNotifications > 0 && <span aria-hidden="true" className="size-2 rounded-full" style={{ background: C.red }} />}
                        {unreadNotifications ? `${unreadNotifications} sin leer` : "Estás al día"}
                      </p>
                    </div>
                    {notifications.length > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        disabled={!unreadNotifications}
                        className="flex min-h-8 shrink-0 cursor-pointer items-center gap-1 px-2 py-1 text-[0.75rem] font-semibold disabled:cursor-default disabled:opacity-50"
                        style={{ color: "var(--admin-heading-gold)", background: "color-mix(in srgb, var(--brand-gold) 17%, transparent)" }}
                      >
                        <span aria-hidden="true">{Ico.check}</span>
                        Marcar todas como leídas
                      </button>
                    )}
                  </div>

                  <div className="min-h-0 overflow-y-auto overscroll-contain py-2">
                    {notifications.length ? (
                      <ul className="grid gap-1.5">
                        {notifications.map((notification) => {
                          const isRead = readNotifications.has(notification.id)
                          const color = notification.type === "danger"
                            ? (dark ? "#F18577" : "#BD3027")
                            : notification.type === "warn"
                              ? "var(--admin-heading-gold)"
                              : (dark ? "#83CDFA" : "#17648B")
                          const moduleIcon = notification.target === "pedidos" ? Ico.orders : Ico.package

                          return (
                            <li key={notification.id} className="min-w-0">
                              <button
                                type="button"
                                onClick={() => {
                                  markNotificationRead(notification.id)
                                  setSection(notification.target)
                                  setNotificationsOpen(false)
                                }}
                                className="admin-card-button admin-notification-item flex w-full min-w-0 cursor-pointer items-start gap-2 border px-2.5 py-2 text-left focus-visible:outline-offset-[-2px]"
                                style={{
                                  background: isRead ? t.card : `color-mix(in srgb, ${color} 5%, ${t.card})`,
                                  borderColor: isRead ? t.border : `color-mix(in srgb, ${color} 20%, ${t.card})`,
                                  boxShadow: isRead ? undefined : `inset 3px 0 ${color}`,
                                }}
                              >
                                <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-lg [&>svg]:size-[18px]" style={{ color, background: `color-mix(in srgb, ${color} 13%, transparent)` }}>
                                  {notification.type === "info" ? Ico.info : Ico.alert}
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span className="flex min-w-0 items-start gap-2">
                                    <span className="min-w-0 flex-1 text-sm leading-tight font-bold [overflow-wrap:anywhere]" style={{ color: t.text }}>
                                      {notification.title}
                                    </span>
                                    {!isRead && (
                                      <>
                                        <span className="sr-only">Sin leer</span>
                                        <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: C.red }} />
                                      </>
                                    )}
                                  </span>
                                  <span className="mt-0.5 block font-[Outfit] text-[0.8125rem] leading-snug font-normal [overflow-wrap:anywhere]" style={{ color: t.muted }}>
                                    {notification.message}
                                  </span>
                                  <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[0.75rem]" style={{ color: t.muted }}>
                                    <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--admin-heading-gold)]">
                                      <span aria-hidden="true" className="[&>svg]:size-3.5">{moduleIcon}</span>
                                      {notification.module}
                                    </span>
                                    {notification.time && (
                                      <span className="inline-flex items-center gap-1.5 border-l pl-2" style={{ borderColor: t.border }}>
                                        <span aria-hidden="true" className="[&>svg]:size-3.5">{Ico.clock}</span>
                                        {notification.time}
                                      </span>
                                    )}
                                  </span>
                                </span>
                              </button>
                            </li>
                          )
                        })}
                      </ul>
                    ) : (
                      <p className="px-3 py-6 text-center text-sm" style={{ color: t.muted }}>No tienes notificaciones por ahora.</p>
                    )}
                  </div>

                  <div className="shrink-0 border-t pt-2" style={{ borderColor: t.border }}>
                    <button
                      type="button"
                      onClick={() => {
                        setSection("dashboard")
                        setNotificationsOpen(false)
                        setTimeout(() => {
                          document.getElementById("admin-alerts-section")?.scrollIntoView({ behavior: "smooth", block: "start" })
                        }, 100)
                      }}
                      className="flex min-h-9 w-full cursor-pointer items-center justify-center gap-2 px-2.5 py-1.5 text-center text-sm font-bold transition-opacity hover:opacity-85"
                      style={{ background: "var(--brand-gold-gradient)", color: "var(--brand-gold-ink)" }}
                    >
                      <span aria-hidden="true">{Ico.dashboard}</span>
                      Ver todas en el Dashboard
                      <span aria-hidden="true">{Ico.arrowRight}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
            <button
              onClick={() =>
                setTheme((th) => (th === "light" ? "dark" : "light"))
              }
              aria-label={dark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
              title={dark ? "Modo claro" : "Modo oscuro"}
              className="admin-header-icon flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl"
              style={{ color: t.muted }}
            >
              <span key={dark ? "sun" : "moon"} className="admin-theme-spin flex">
                {dark ? Ico.sun : Ico.moon}
              </span>
            </button>
            <span aria-hidden="true" className="mx-1 hidden h-6 w-px sm:block" style={{ background: t.border }} />
            <button
              onClick={onSwitchToClient}
              title="Abrir la tienda como la ven los clientes"
              className="admin-store-button hidden h-9 cursor-pointer items-center gap-2 rounded-full px-3.5 text-sm font-semibold transition-opacity hover:opacity-80 sm:flex"
            >
              {Ico.storefront} Ver tienda
            </button>
            <div className="relative" ref={dropRef}>
              <button
                onClick={() => {
                  setProfileOpen((open) => !open)
                  setNotificationsOpen(false)
                }}
                aria-label="Mi cuenta"
                aria-expanded={profileOpen}
                className="admin-header-icon flex h-9 cursor-pointer items-center gap-2 rounded-xl py-1 pl-1 pr-1 md:pr-2.5"
                style={{ background: profileOpen ? `${C.mustard}1A` : undefined }}
              >
                <span
                  className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-[13px] font-bold"
                  style={{ background: "var(--brand-gold-gradient)", color: "var(--brand-gold-ink)" }}
                >
                  {(user?.name?.charAt(0) ?? "A").toUpperCase()}
                </span>
                <span className="hidden min-w-0 max-w-[160px] text-left leading-tight md:block">
                  <span className="block truncate text-[13px] font-semibold" style={{ color: t.text }}>
                    {user?.name?.split(" ")[0] ?? "Administrador"}
                  </span>
                  <span className="block truncate text-[11px] font-medium" style={{ color: t.muted }}>
                    {user?.email ?? ""}
                  </span>
                </span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="hidden transition-transform md:block" style={{ color: t.muted, transform: profileOpen ? "rotate(180deg)" : "none" }}>
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>
              {profileOpen && (
                <div
                  className="admin-pop absolute right-0 top-11 w-52 rounded-xl overflow-hidden z-50"
                  style={{
                    background: t.card,
                    boxShadow: "0 8px 32px rgba(0,0,0,0.15)",
                    border: `1px solid ${t.border}`,
                  }}
                >
                  <div
                    className="px-4 py-3"
                    style={{ borderBottom: `1px solid ${t.border}` }}
                  >
                    <div
                      className="font-semibold text-xs"
                      style={{ color: t.text }}
                    >
                      {user?.name ?? "Administrador"}
                    </div>
                    <div className="text-xs" style={{ color: t.muted }}>
                      {user?.email ?? "admin@parche.co"}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setProfileOpen(false)
                      setShowAdminProfile(true)
                    }}
                    className="w-full flex items-center gap-2 text-left px-4 py-2.5 text-xs cursor-pointer"
                    style={{ color: C.mustard }}
                  >
                    {Ico.user}
                    <span>Mi perfil</span>
                  </button>
                  <button
                    onClick={() => {
                      setProfileOpen(false)
                      onLogout()
                    }}
                    className="w-full flex items-center gap-2 text-left px-4 py-2.5 text-xs cursor-pointer"
                    style={{ color: C.red }}
                  >
                    {Ico.logout}
                    <span>Cerrar sesión</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="min-w-0 flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-6">
          {/* Keyed by section so each module fades in when it is opened */}
          <div key={section} className={section === "dashboard" ? "admin-section-enter" : undefined}>
            {section === "dashboard" && Dashboard()}
            {/* A new / edited pedido is a page in its module (back arrow returns to the list) */}
            {/* Only in its own module: going to another one shows that module's table, and coming back the draft is still there */}
            {section !== "dashboard" && ((modal.section === section && CRUDModal(true)) || <GenericTable />)}
          </div>
        </main>
      </div>
      {undoAnul && (
        <div
          role="status"
          className="admin-toast-enter fixed bottom-5 left-1/2 z-[90] flex -translate-x-1/2 items-center gap-4 rounded-xl px-4 py-3 text-sm shadow-lg"
          style={{ background: "#2a2116", color: "#FAF3E0" }}
        >
          <span>Se anuló «{undoAnul.name}».</span>
          <button
            type="button"
            onClick={() => {
              toggleStatus(undoAnul.sec, undoAnul.idx, undoAnul.statusIndex)
              setUndoAnul(null)
            }}
            className="cursor-pointer font-bold underline"
            style={{ color: C.mustard }}
          >
            Deshacer
          </button>
        </div>
      )}
      {errorToast && (
        <div
          key={errorToast.id}
          role="alert"
          className="admin-toast-enter fixed bottom-20 left-1/2 z-[100] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-start gap-3 rounded-xl px-4 py-3 text-sm shadow-lg"
          style={{ background: "#3a1712", color: "#FBE9E5", border: `1px solid ${C.red}` }}
        >
          <span className="mt-0.5 flex-shrink-0" style={{ color: "#F28B7A" }}>{Ico.alert}</span>
          <span className="min-w-0 flex-1 break-words">{errorToast.message}</span>
          <button
            type="button"
            onClick={() => setErrorToast(null)}
            aria-label="Cerrar aviso"
            className="flex-shrink-0 cursor-pointer opacity-70 hover:opacity-100"
          >
            {Ico.x}
          </button>
        </div>
      )}
      {newOrderToast && (
        <div
          role="status"
          aria-live="polite"
          className="admin-toast-enter fixed right-4 top-16 z-[95] flex w-[calc(100%-2rem)] max-w-sm items-center gap-3 rounded-2xl px-4 py-3 shadow-lg"
          style={{ background: t.card, border: `1px solid ${C.mustard}66` }}
        >
          <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl" style={{ background: `${C.mustard}1f`, color: C.mustard }}>
            {Ico.orders}
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold" style={{ color: t.text }}>Pedido nuevo {newOrderToast.id}</div>
            <div className="truncate text-xs" style={{ color: t.muted }}>
              {newOrderToast.nombre || newOrderToast.cliente} · {fmt(newOrderToast.total)}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setSection("pedidos")
              const idx = (rows.pedidos || []).findIndex((row) => String(row[0]) === newOrderToast.id)
              if (idx >= 0) openView("pedidos", idx)
              setNewOrderToast(null)
            }}
            className="cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold"
            style={{ background: "var(--brand-gold-gradient)", color: "var(--brand-gold-ink)" }}
          >
            Ver
          </button>
          <button
            type="button"
            onClick={() => setNewOrderToast(null)}
            aria-label="Cerrar aviso"
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg"
            style={{ color: t.muted }}
          >
            {Ico.x}
          </button>
        </div>
      )}
      {saveToast && !undoAnul && (
        <div
          role="status"
          className="admin-toast-enter fixed bottom-5 left-1/2 z-[90] flex -translate-x-1/2 items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold shadow-lg"
          style={{ background: "#2a2116", color: "#FAF3E0" }}
        >
          <span style={{ color: C.mustard }}>{Ico.check}</span>
          {saveToast}
        </div>
      )}
      {CRUDModal()}
      {ProductionPncModal()}
      {/* Called, not mounted as <X />: these views are recreated on every render, and as components React would
          remount them on each keystroke (the text box would lose what you're typing) */}
      {QuickClientModal()}
      {AnulModal()}
      {PaymentRejectionModal()}
      {DelModal()}
      {showAdminProfile && user && (
        <AdminProfilePage
          user={user}
          onClose={() => setShowAdminProfile(false)}
          onUpdateUser={(u) => {
            // What was just typed wins over the copy in this browser (it keeps the photo)
            const saved = loadLS<User | null>(`profile:${u.email.toLowerCase()}`, null)
            const updatedUser = saved ? { ...saved, ...u, role: u.role } : u
            saveLS(`profile:${u.email.toLowerCase()}`, updatedUser)
            window.dispatchEvent(new CustomEvent("admin-user-updated", { detail: updatedUser }))
            // And in the backend, so Usuarios / Clientes show it
            saveProfile(updatedUser).catch((err) => notifyError(`No se pudieron guardar tus datos: ${(err as Error).message}`))
          }}
        />
      )}
    </div>
  )
}
