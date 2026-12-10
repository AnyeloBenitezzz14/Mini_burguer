import logoImg from "@/imports/logo.png"
import { Ico } from "@/shared/components/icons"
import { C } from "@/shared/styles/theme"
import type { AdminSection } from "@/shared/types"
import type { AdminPanelState } from "@/features/admin/types"
import type { ReactNode } from "react"

export default function SidebarContent(adminState: AdminPanelState): ReactNode {
  const {
    dark,
    hideOnMini,
    onLogout,
    onSwitchToClient,
    open,
    preserveSidebarScroll,
    section,
    setSection,
    setSidebarCollapsed,
    setSidebarOpen,
    sidebarCollapsed,
    sidebarScrollTop,
    t,
    toggleGrp,
    newOrders,
    animatedGroup,
    setAnimatedGroup,
    user,
    visibleMenu,
  } = adminState
const accent = dark ? C.amber : C.mustard

return (
  <>
    <div
      className="flex h-[var(--admin-header-height)] shrink-0 items-center justify-between gap-2 px-3"
      style={{ borderBottom: dark ? `1px solid ${t.sidebarBd}` : undefined }}
    >
      <button
        type="button"
        onClick={onSwitchToClient}
        aria-label="El Parche Mini Burguer, volver al menú principal"
        className="flex min-w-0 cursor-pointer items-center gap-2 text-left lg:gap-3"
      >
        <img
          src={logoImg}
          alt=""
          width={1622}
          height={970}
          className={`block h-auto w-12 max-w-full shrink-0 object-contain transition-[width] duration-300 motion-reduce:transition-none ${sidebarCollapsed ? "lg:w-10" : "lg:w-[4.25rem]"}`}
        />
        <div className={`border-l py-0.5 pl-2 lg:pl-3 ${hideOnMini}`} style={{ borderColor: t.sidebarBd }}>
          <div
            className="text-[0.875rem] leading-none font-black tracking-[0.035em] lg:text-[1.125rem]"
            style={{ fontFamily: "League Spartan, sans-serif", color: t.sidebarTx }}
          >
            EL PARCHE
          </div>
          <div className="mt-1 w-fit rounded-full bg-[var(--brand-gold)] px-1.5 py-0.5 text-[0.625rem] leading-none font-bold tracking-[0.12em] text-[var(--brand-gold-ink)] lg:px-2.5 lg:text-[0.7rem]">
            MINI BURGUER
          </div>
        </div>
      </button>
      <button
        type="button"
        aria-label="Cerrar el menú"
        onClick={() => setSidebarOpen(false)}
        className="flex size-7 shrink-0 items-center justify-center rounded-lg cursor-pointer lg:hidden"
        style={{ color: t.sidebarMu, background: t.sidebarBd }}
      >
        {Ico.x}
      </button>
    </div>
    <nav
      ref={preserveSidebarScroll}
      onScroll={(event) => {
        sidebarScrollTop.current = event.currentTarget.scrollTop
      }}
      className="flex-1 overflow-y-auto py-3 px-2"
      style={{ scrollbarWidth: "none" }}
    >
      {visibleMenu.map((g) => {
        const leaf = g.children.length === 0
        const active = leaf && section === g.key
        const anyChild = g.children.some((c) => c.key === section)
        return (
          <div key={g.key} className="mb-0.5">
            <button
              onClick={() => {
                const expandSidebar = sidebarCollapsed && window.innerWidth >= 1024
                if (expandSidebar) setSidebarCollapsed(false)

                if (leaf) {
                  setSection(g.key as AdminSection)
                  setSidebarOpen(false)
                } else if (!expandSidebar || !open.includes(g.key)) {
                  toggleGrp(g.key)
                }
              }}
              title={sidebarCollapsed ? g.label : undefined}
              aria-label={g.label}
              aria-current={active ? "page" : undefined}
              className="admin-nav-item w-full flex items-center gap-2.5 px-[19px] py-2 rounded-lg cursor-pointer"
              style={{
                background: active ? (dark ? `${C.amber}18` : "#F7EDD5") : undefined,
                boxShadow: !dark && active ? `inset 3px 0 ${accent}` : undefined,
              }}
            >
              <span
                className="relative flex w-[18px] flex-shrink-0 justify-center"
                style={{ color: active || anyChild ? accent : t.sidebarMu }}
              >
                {g.icon}
                {/* Closed menu: a dot on Ventas when there are new orders */}
                {g.children.some((c) => c.key === "pedidos") && newOrders.length > 0 && (
                  <span aria-hidden="true" className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full" style={{ background: C.red, boxShadow: `0 0 0 2px ${t.sidebarBg}` }} />
                )}
              </span>
              <span
                className={`flex-1 truncate text-left text-xs font-medium ${hideOnMini}`}
                style={{ color: active ? accent : t.sidebarTx, fontWeight: active ? 600 : undefined }}
              >
                {g.label}
              </span>
              {!leaf && (
                <span
                  className={hideOnMini}
                  style={{
                    color: t.sidebarMu,
                    transform: open.includes(g.key)
                      ? "rotate(180deg)"
                      : "none",
                    transition: "transform 0.2s, opacity 220ms ease 90ms",
                    display: "inline-flex",
                  }}
                >
                  {Ico.chevDown}
                </span>
              )}
            </button>
            {!leaf && open.includes(g.key) && (
              <div className={`admin-subnav ${hideOnMini}`}>
              <div
                className={`${animatedGroup === g.key ? "admin-subnav-open" : ""} ml-5 mt-0.5 flex min-h-0 flex-col gap-0.5 overflow-hidden`}
                onAnimationEnd={(event) => {
                  if (event.target === event.currentTarget.lastElementChild) setAnimatedGroup(null)
                }}
                style={{ borderLeft: `1.5px solid ${t.sidebarBd}` }}
              >
                {g.children.map((item) => (
                  <button
                    key={item.key}
                    onClick={() => {
                      setSection(item.key as AdminSection)
                      setSidebarOpen(false)
                    }}
                    className="admin-subnav-item w-full text-left pr-3 py-1.5 rounded-lg cursor-pointer"
                    style={{
                      paddingLeft: "18.5px",
                      background: section === item.key ? (dark ? `${C.amber}14` : "#F7EDD5") : undefined,
                      boxShadow: !dark && section === item.key ? `inset 3px 0 ${accent}` : undefined,
                    }}
                  >
                    <span
                      className="text-xs font-medium"
                      style={{
                        color: section === item.key ? accent : t.sidebarTx,
                        fontWeight: section === item.key ? 600 : undefined,
                      }}
                    >
                      {item.label}
                    </span>
                    {item.key === "pedidos" && newOrders.length > 0 && (
                      <span
                        className="admin-badge-pop ml-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold"
                        style={{ background: C.red, color: "#fff" }}
                        aria-label={`${newOrders.length} pedidos nuevos`}
                      >
                        {newOrders.length}
                      </span>
                    )}
                  </button>
                ))}
              </div>
              </div>
            )}
          </div>
        )
      })}
    </nav>
    <div
      className="px-3 py-3"
      style={{ borderTop: dark ? `1px solid ${t.sidebarBd}` : undefined }}
    >
      <button
        type="button"
        onClick={onSwitchToClient}
        aria-label={user ? "Vista de cliente" : "Ver sitio"}
        title={sidebarCollapsed ? (user ? "Vista de cliente" : "Ver sitio") : undefined}
        className="admin-store-button flex h-9 w-full cursor-pointer items-center gap-2 overflow-hidden rounded-full px-3.5 text-sm font-semibold transition-opacity hover:opacity-80"
      >
        <span aria-hidden="true" className="flex w-[18px] shrink-0 justify-center">{Ico.storefront}</span>
        <span className={hideOnMini}>{user ? "Vista de cliente" : "Ver sitio"}</span>
      </button>
      <button
        onClick={onLogout}
        title={sidebarCollapsed ? "Cerrar sesión" : undefined}
        className={`mt-1 w-full flex items-center gap-2.5 overflow-hidden px-[15px] py-2.5 rounded-xl text-xs cursor-pointer hover:opacity-80`}
        style={{ color: dark ? "#E3826F" : C.red }}
      >
        <span className="flex w-[18px] flex-shrink-0 justify-center">{Ico.logout}</span>
        <span className={hideOnMini}>Cerrar sesión</span>
      </button>
    </div>
  </>
)
}
