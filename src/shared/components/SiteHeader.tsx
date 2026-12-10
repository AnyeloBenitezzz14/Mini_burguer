import { useEffect, useId, useRef, useState } from "react"
import MenuSearch from "@/features/menu/components/MenuSearch"
import logoImg from "@/imports/logo.png"
import { Ico } from "@/shared/components/icons"
import { SITE_NAVLINKS } from "@/shared/constants"
import { C } from "@/shared/styles/theme"

export default function SiteHeader({
  overlay = false,
  dark,
  onToggleDark,
  cartCount,
  onCart,
  onLogin,
  onOrder,
  onNav,
  account,
  menuSearch,
}: {
  overlay?: boolean
  dark: boolean
  onToggleDark?: () => void
  cartCount: number
  onCart: () => void
  onLogin: () => void
  onOrder?: () => void
  onNav?: (href: string) => void
  account?: React.ReactNode
  menuSearch?: {
    value: string
    onChange: (value: string) => void
    onSubmit?: () => void
  }
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [openedByHover, setOpenedByHover] = useState(false)
  const [pastTop, setPastTop] = useState(false)
  const [activeSection, setActiveSection] = useState("#inicio")
  const headerRow = useRef<HTMLDivElement>(null)
  const searchControl = useRef<HTMLDivElement>(null)
  const searchToggle = useRef<HTMLButtonElement>(null)
  const searchPanelId = useId()
  useEffect(() => {
    if (!searchOpen) return
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (event.target instanceof Node && !searchControl.current?.contains(event.target)) setSearchOpen(false)
    }
    document.addEventListener("pointerdown", closeOnOutsideClick)
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick)
  }, [searchOpen])
  useEffect(() => {
    if (!overlay) return
    const sections = SITE_NAVLINKS.flatMap(({ href }) => {
      const element = document.getElementById(href.slice(1))
      return element ? [{ href, element }] : []
    })
    const updateSection = () => {
      setPastTop(window.scrollY > 30)
      const readingPosition = (headerRow.current?.offsetHeight ?? 96) + 24
      const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2
      const current = sections.reduce((closest, section) => {
        const top = section.element.getBoundingClientRect().top
        return top <= readingPosition && top > closest.top ? { href: section.href, top } : closest
      }, { href: "#inicio", top: -Infinity })
      setActiveSection(atBottom ? "#contacto" : current.href)
    }
    updateSection()
    window.addEventListener("scroll", updateSection, { passive: true })
    window.addEventListener("resize", updateSection)
    return () => {
      window.removeEventListener("scroll", updateSection)
      window.removeEventListener("resize", updateSection)
    }
  }, [overlay])
  // Over the home page's photo it starts transparent; elsewhere it is always solid
  const scrolled = !overlay || pastTop
  const TEXT = dark ? "#F0E8D6" : "#18140A"
  const BORDER = dark ? "rgba(240,232,214,0.07)" : "rgba(24,20,10,0.08)"
  const HDR_BG = scrolled ? (dark ? "rgba(19,17,14,0.96)" : "rgba(250,244,232,0.96)") : "transparent"
  const iconBackground = scrolled && !dark ? "#EEE1CA" : "rgb(238 225 202 / 12%)"
  const NAVLINKS = SITE_NAVLINKS
  const go = (e: React.MouseEvent, href: string) => {
    setMenuOpen(false)
    setSearchOpen(false)
    if (!onNav) return
    e.preventDefault()
    onNav(href)
  }
  const renderDesktopLink = ({ href, label }: (typeof SITE_NAVLINKS)[number]) => (
    <a
      key={href}
      href={href}
      onClick={(e) => go(e, href)}
      className="landing-header-link whitespace-nowrap text-base font-medium hover:opacity-60 transition-opacity"
      aria-current={overlay && activeSection === href ? "location" : undefined}
      style={{ color: scrolled ? TEXT : "#fff" }}
    >
      {label}
    </a>
  )
  const closeSearch = () => {
    setSearchOpen(false)
    window.requestAnimationFrame(() => searchToggle.current?.focus())
  }
  return (
    <header
        className={`${overlay ? "landing-header fixed" : "sticky"} top-0 left-0 right-0 z-50 transition-all duration-200`}
        style={{
          background: HDR_BG,
          boxShadow: scrolled ? `0 1px 0 ${BORDER}` : "none",
          backdropFilter: scrolled ? "blur(14px)" : "none",
        }}
      >
        <div ref={headerRow} className={`mx-auto flex h-20 items-center justify-between px-3 sm:px-8 md:h-24 ${overlay ? "max-w-[84rem] gap-1 sm:gap-3" : "max-w-7xl"}`}>
          <a href="#inicio" onClick={(e) => go(e, "#inicio")} className="flex items-center gap-2.5" style={overlay ? { color: scrolled ? TEXT : "#fffaf0" } : undefined}>
            <img
              src={logoImg}
              alt="El Parche"
              className={`shrink-0 object-contain sm:size-24 ${overlay ? "size-12" : "size-16"}`}
            />
            <div className={`${overlay ? "landing-header-brand" : ""} ${searchOpen ? "hidden min-[28rem]:block" : ""}`}>
              <div
                className="landing-brand-title font-black text-lg sm:text-xl leading-tight"
                style={{ color: overlay ? (scrolled ? TEXT : "#fffaf0") : "var(--brand-gold)" }}
              >
                EL PARCHE
              </div>
              <div
                className="landing-brand-subtitle"
                style={{
                  color: overlay || (scrolled && !dark) ? "#000" : "#fff",
                }}
              >
                MINI BURGUER
              </div>
            </div>
          </a>
          <nav className={`hidden items-center lg:flex ${menuSearch ? "gap-3 xl:gap-6" : "gap-8"}`}>
            {NAVLINKS.map(renderDesktopLink)}
          </nav>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            {onToggleDark && (
            <button
              onClick={onToggleDark}
              aria-label={dark ? "Usar modo claro" : "Usar modo oscuro"}
              className="w-9 h-9 flex items-center justify-center rounded-full cursor-pointer"
              style={{ background: iconBackground, color: scrolled ? TEXT : "#fff" }}
            >
              {dark ? Ico.sun : Ico.moon}
            </button>
            )}
            {/* Cart */}
            <button
              onClick={onCart}
              data-cart-target
              aria-label={`Carrito, ${cartCount} productos`}
              className="relative w-9 h-9 flex items-center justify-center rounded-full cursor-pointer"
              style={{ background: iconBackground, color: scrolled ? TEXT : "#fff" }}
            >
              {Ico.cart}
              {cartCount > 0 && (
                <span
                  // Re-mounted on every change, so the count bounces when something is added
                  key={cartCount}
                  className="cart-badge-bump absolute -top-0.5 -right-0.5 w-4 h-4 flex items-center justify-center text-xs font-bold rounded-full"
                  style={{
                    background: C.red,
                    color: "#fff",
                    fontSize: "0.6rem",
                  }}
                >
                  {cartCount}
                </span>
              )}
            </button>
            {account ?? (
            <button
              onClick={onLogin}
              className="hidden sm:inline-flex min-h-11 px-5 py-2.5 rounded-full text-base font-semibold cursor-pointer hover:opacity-80"
              style={{
                color: scrolled ? TEXT : "#fff",
                border: `1px solid ${
                  scrolled ? BORDER : "rgba(255,255,255,0.35)"
                }`,
              }}
            >
              Iniciar sesión
            </button>
            )}
            {menuSearch && (
              <div
                ref={searchControl}
                className={`relative shrink-0 transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${searchOpen ? "w-28 min-[23rem]:w-36 min-[28rem]:w-48 lg:w-40 xl:w-56" : "w-9"}`}
                onPointerLeave={(event) => {
                  if (event.pointerType === "mouse" && openedByHover && !event.currentTarget.contains(document.activeElement)) {
                    setSearchOpen(false)
                  }
                }}
                onKeyDown={(event) => {
                  if (event.key === "Escape" && searchOpen && !event.defaultPrevented) closeSearch()
                }}
              >
                <button
                  ref={searchToggle}
                  type="button"
                  aria-label="Buscar productos"
                  aria-expanded={searchOpen}
                  aria-controls={searchOpen ? searchPanelId : undefined}
                  onPointerEnter={(event) => {
                    if (event.pointerType !== "mouse" || searchOpen) return
                    setOpenedByHover(true)
                    setMenuOpen(false)
                    setSearchOpen(true)
                  }}
                  onClick={() => {
                    setMenuOpen(false)
                    setOpenedByHover(false)
                    setSearchOpen(true)
                  }}
                  className={`ml-auto size-9 cursor-pointer place-items-center rounded-full [&>svg]:size-[18px] [&>svg]:text-current! ${searchOpen ? "hidden" : "grid"}`}
                  style={{ background: iconBackground, color: scrolled ? TEXT : "#fff" }}
                >
                  {Ico.search}
                </button>
                {searchOpen && (
                  <div id={searchPanelId} className="header-search-field relative z-20 w-full">
                    <MenuSearch
                      {...menuSearch}
                      autoFocus={!openedByHover}
                      dark={dark && !overlay}
                      featured={overlay}
                      onSubmit={() => {
                        closeSearch()
                        menuSearch.onSubmit?.()
                      }}
                    />
                  </div>
                )}
              </div>
            )}
            {onOrder && (
            // The magnifier opens a search box; Enter filters the menu on this page (ProductCatalog listens)
            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault()
                window.dispatchEvent(new CustomEvent("menu-search", { detail: query.trim() }))
              }}
              className="hidden sm:flex min-h-11 items-center rounded-full transition-all duration-300"
              style={{
                background: searchOpen ? (scrolled && !dark ? "#fff" : "rgba(19,17,14,0.55)") : "transparent",
                border: `1px solid ${searchOpen ? (scrolled ? BORDER : "rgba(255,255,255,0.35)") : "transparent"}`,
              }}
            >
              <button
                type={searchOpen && query.trim() ? "submit" : "button"}
                aria-label={searchOpen ? "Buscar en el menú" : "Abrir búsqueda"}
                onClick={() => {
                  if (!searchOpen) setSearchOpen(true)
                }}
                className="m-1 flex h-9 w-9 flex-shrink-0 cursor-pointer items-center justify-center rounded-full"
                style={{ background: searchOpen ? "transparent" : iconBackground, color: scrolled ? TEXT : "#fff" }}
              >
                {/* Same size and color as the moon and the cart (Ico.search is the small gold one of the menu's box) */}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="7.5" />
                  <line x1="20.5" y1="20.5" x2="16.4" y2="16.4" />
                </svg>
              </button>
              <input
                ref={(el) => {
                  if (el && searchOpen && !query) el.focus()
                }}
                aria-label="Buscar en el menú"
                placeholder="Buscar en el menú..."
                value={query}
                tabIndex={searchOpen ? 0 : -1}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setSearchOpen(false)
                }}
                onBlur={() => {
                  if (!query.trim()) setSearchOpen(false)
                }}
                className="bg-transparent text-sm outline-none transition-all duration-300"
                style={{
                  width: searchOpen ? "12rem" : 0,
                  paddingRight: searchOpen ? "1rem" : 0,
                  color: scrolled ? TEXT : "#fff",
                }}
              />
            </form>
            )}
            {onOrder && (
            <button
              onClick={onOrder}
              className="landing-order-button landing-order-button-header hidden sm:inline-flex min-h-11 px-5 py-2.5 rounded-full text-base font-bold cursor-pointer"
            >
              Pide Ahora
            </button>
            )}
            <button
              className="lg:hidden w-10 h-10 flex items-center justify-center rounded-full cursor-pointer"
              onClick={() => {
                setSearchOpen(false)
                setMenuOpen(!menuOpen)
              }}
              style={{
                color: scrolled ? TEXT : "#fff",
                background: menuOpen ? BORDER : "transparent",
              }}
            >
              {menuOpen ? Ico.x : Ico.menu}
            </button>
          </div>
        </div>
        {menuOpen && (
          <div
            className="lg:hidden px-5 py-5 flex flex-col gap-1"
            style={{
              background: dark
                ? "rgba(19,17,14,0.98)"
                : "rgba(250,244,232,0.98)",
              borderTop: `1px solid ${BORDER}`,
            }}
          >
            {NAVLINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={(e) => go(e, l.href)}
                className="landing-header-link text-base font-semibold py-3 px-3 rounded-xl"
                aria-current={overlay && activeSection === l.href ? "location" : undefined}
                style={{ color: TEXT, borderBottom: `1px solid ${BORDER}` }}
              >
                {l.label}
              </a>
            ))}
            <div className="pt-3 flex flex-col gap-2">
              {!account && (
              <button
                onClick={() => {
                  setMenuOpen(false)
                  onLogin()
                }}
                className="w-full py-3.5 rounded-2xl font-semibold text-base cursor-pointer"
                style={{ color: TEXT, border: `1px solid ${BORDER}` }}
              >
                Iniciar sesión
              </button>
              )}
              {onOrder && (
              <button
                onClick={() => {
                  setMenuOpen(false)
                  onOrder()
                }}
                className="landing-order-button landing-order-button-mobile-menu w-full py-3.5 rounded-2xl font-bold text-base cursor-pointer"
              >
                Pide Ahora
              </button>
              )}
            </div>
          </div>
        )}
      </header>
  )
}
