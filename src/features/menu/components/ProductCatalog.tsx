import { useEffect, useRef, useState } from "react"
import { aboutIcon } from "@/features/landing/utils/aboutIcons"
import { MENU_CATS, SODA_RE, TUNA_BURGER, allMenuProducts, beverageImage, isHitDrink, isMegaGourmetWithToppings, sizeMl } from "@/features/menu/data/products"
import arepaMixtaImg from "@/imports/arepa-mixta.png"
import megaTraditionalImg from "@/imports/megatradicional.jpg"
import personalGourmetImg from "@/imports/gourmet-personal.png"
import { visiblePaginationPages } from "@/features/menu/utils/pagination"
import { Ico } from "@/shared/components/icons"
import { ITEMS_PER_PAGE } from "@/shared/constants"
import { C } from "@/shared/styles/theme"
import type { Product } from "@/shared/types"
import { fmt, normalizeName } from "@/shared/utils/format"
import { STORE_HOURS_LABEL, isStoreOpen, nextOpeningLabel } from "@/shared/utils/storeHours"

const productPhotoFraming = new Map([
  ["hamburguesas/doble", "inset-0 w-full origin-[center_52%] scale-[1.4] object-cover"],
  ["hamburguesas/triple", "inset-0 w-full origin-[center_53%] scale-[1.4] object-cover"],
  ["hamburguesas/pollo", "inset-0 w-full origin-[center_56%] scale-[1.4] object-cover"],
  ["hamburguesas/mixta", "inset-0 w-full origin-[center_54%] scale-[1.18] object-cover"],
  ["perras/super perra", "inset-0 w-full object-cover"],
  ["perras/gran perra", "inset-0 w-full object-cover"],
  ["perros/gran perro", "inset-0 w-full scale-105 object-fill"],
  ["salchipapas/salchipapa especial", "inset-0 w-full object-cover"],
])

function productPhotoClass(product: Product) {
  if (product.img === TUNA_BURGER.img) return "inset-0 w-full object-cover object-[center_70%]"
  if (product.img === personalGourmetImg) return "inset-y-0 -left-[4%] w-[108%] max-w-none scale-x-[0.926] object-cover"
  const name = normalizeName(product.name).replace(/^hamburguesa (?:de )?/, "")
  return productPhotoFraming.get(`${product.cat}/${name}`) ?? "inset-0 w-full object-fill"
}

// ── Product Catalog Grid (shared, landing + client) ────────────────────────────
export default function ProductCatalog({
  onAddClick,
  dark,
  paginate = true,
  compact = false,
}: {
  onAddClick: (p: Product) => void
  dark: boolean
  paginate?: boolean
  compact?: boolean
}) {
  const [activeCat, setActiveCat] = useState("todos")
  const [search, setSearch] = useState("")
  const [priceOrder, setPriceOrder] = useState<"" | "asc" | "desc">("")
  const [pg, setPg] = useState(0)
  // Rechecked every minute so the "Tienda cerrada" notice appears and goes away by itself
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(timer)
  }, [])
  const open = isStoreOpen(now)
  const topRef = useRef<HTMLDivElement>(null)
  const categoriesRef = useRef<HTMLDivElement>(null)
  const [categoriesVisible, setCategoriesVisible] = useState(false)
  useEffect(() => {
    const row = categoriesRef.current
    if (!row || !("IntersectionObserver" in window)) return

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return
      setCategoriesVisible(true)
      observer.disconnect()
    }, { threshold: 0.12 })
    observer.observe(row)
    return () => observer.disconnect()
  }, [])
  // Changing page brings the menu back into view
  const goPage = (i: number) => {
    setPg(i)
    if (!compact) topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
  }
  const gold = `var(--landing-gold, ${C.mustard})`
  const goldInk = "var(--landing-gold-ink, #fff)"
  const TEXT = dark ? "#F4EEDC" : "#1A1714"
  const MUTED = dark ? "rgba(244,238,220,0.5)" : "rgba(30,30,30,0.5)"
  const BORDER = dark ? "rgba(244,238,220,0.08)" : "rgba(30,30,30,0.08)"
  const hoursText = dark ? "#DCD0B6" : "#65513A"
  const hoursAccent = dark ? "#E8C76D" : "#805F0B"
  // Additions and sauces are chosen inside a product, not sold alone. A soda without stock isn't shown, and the
  // sodas show one card per flavour («Gaseosa Coca-Cola, desde $3.000»): tapping it opens its smallest size in
  // stock, and the window lets you pick the others
  const sodaCardOpens = new Map<Product, Product>()
  const catalogProducts = allMenuProducts()
    .filter((product) =>
      !["adiciones", "salsas"].includes(product.cat) && (!product.soldOut || (product.cat === "bebidas" && isHitDrink(product.name))) && !isMegaGourmetWithToppings(product),
    )
    .flatMap((product) => {
      const soda = SODA_RE.exec(product.name)
      if (!soda) return [product]
      const sizes = allMenuProducts()
        .filter((p) => !p.soldOut && SODA_RE.exec(p.name)?.[1] === soda[1])
        .sort((a, b) => sizeMl(SODA_RE.exec(a.name)![2]) - sizeMl(SODA_RE.exec(b.name)![2]))
      if (sizes[0] !== product) return []
      const card: Product = {
        ...product,
        name: `Gaseosa ${soda[1]}`,
        priceStr: sizes.length > 1 ? `Desde ${fmt(Math.min(...sizes.map((p) => p.price)))}` : product.priceStr,
        desc: `${sizes.map((p) => SODA_RE.exec(p.name)![2]).join(" · ")}`,
      }
      sodaCardOpens.set(card, product)
      return [card]
    })
  const openProduct = (p: Product) => onAddClick(sodaCardOpens.get(p) ?? p)
  const filtered = catalogProducts.filter(
    (p) =>
      (activeCat === "todos" || p.cat === activeCat) &&
      (!search ||
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.desc.toLowerCase().includes(search.toLowerCase())),
  )
  const sortedProducts = [...filtered]
  const orderProducts = (category: Product["cat"], names: string[]) => {
    const slots: number[] = []
    const ranked: { product: Product; rank: number }[] = []
    sortedProducts.forEach((product, index) => {
      if (product.cat !== category) return
      const rank = names.indexOf(normalizeName(product.name))
      slots.push(index)
      ranked.push({ product, rank: rank === -1 ? names.length : rank })
    })
    ranked.sort((a, b) => a.rank - b.rank).forEach(({ product }, index) => {
      sortedProducts[slots[index]] = product
    })
  }
  orderProducts("arepa-rellena", ["arepa sencilla", "arepa gourmet", "arepa especial", "arepa desmechada"])
  orderProducts("perras", ["perra pequena", "super perra", "gran perra"])
  if (priceOrder) sortedProducts.sort((a, b) => (priceOrder === "asc" ? a.price - b.price : b.price - a.price))
  const showCategoryPreview = activeCat === "todos" && !search && !priceOrder
  const representatives = new Map<Product["cat"], Product>()
  if (showCategoryPreview) {
    for (const product of sortedProducts) {
      const current = representatives.get(product.cat)
      const isMegaTradicional = product.cat === "salchipapas" && product.img === megaTraditionalImg
      if (!current || (!current.img && product.img) || isMegaTradicional) {
        representatives.set(product.cat, product)
      }
    }
  }
  const featuredProducts = [...representatives.values()]
  const orderedProducts = showCategoryPreview
    ? [...featuredProducts, ...sortedProducts.filter((product) => representatives.get(product.cat) !== product)]
    : sortedProducts
  const pageSize = Math.max(ITEMS_PER_PAGE, featuredProducts.length)
  const shouldPaginate = paginate && showCategoryPreview && orderedProducts.length > pageSize
  const totalPages = Math.ceil(orderedProducts.length / pageSize)
  const pageItems = shouldPaginate
    ? orderedProducts.slice(pg * pageSize, (pg + 1) * pageSize)
    : orderedProducts
  const visiblePages = visiblePaginationPages(pg, totalPages)
  // Search typed in the header's magnifier
  useEffect(() => {
    const onSearch = (e: Event) => {
      setSearch(String((e as CustomEvent).detail ?? ""))
      setActiveCat("todos")
      setPriceOrder("")
      setPg(0)
      topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
    }
    window.addEventListener("menu-search", onSearch)
    return () => window.removeEventListener("menu-search", onSearch)
  }, [])
  const switchCat = (id: string) => {
    setActiveCat(id)
    setPg(0)
  }
  return (
    <div ref={topRef}>
      {/* Category tabs: a photo of one of its products over the name; the chosen one gets a mustard ring and underline */}
      <div
        ref={categoriesRef}
        data-menu-categories-visible={categoriesVisible}
        className={`-mx-1 flex flex-wrap justify-center gap-x-2 gap-y-3 border-b px-1 pt-2 sm:gap-x-3 ${compact ? "mb-3" : "mb-6"}`}
        style={{ borderColor: BORDER }}
        role="tablist"
        aria-label="Categorías del menú"
      >
        {MENU_CATS.filter((cat) => cat.id !== "salsas" && (cat.id === "todos" || catalogProducts.some((p) => p.cat === cat.id))).map((cat, _i, cats) => {
          const active = activeCat === cat.id
          // «Todos» shows its grid icon; each category takes a photo no earlier tab already used
          const used = new Set<string>()
          let photo: string | undefined
          for (const c of cats) {
            if (c.id === "todos") continue
            // Drinks are pictured by a Coca-Cola (the bundled personal bottle if its product has no photo)
            const categoryPhoto = c.id === "arepa-rellena" ? arepaMixtaImg : c.id === "salchipapas" ? megaTraditionalImg : undefined
            const pick = categoryPhoto ?? (
              c.id === "bebidas"
                ? catalogProducts.find((p) => p.cat === "bebidas" && /coca-cola/i.test(p.name) && p.img)?.img ?? beverageImage("Coca-Cola", "Personal")
                : catalogProducts.find((p) => p.cat === c.id && p.img && !used.has(p.img))?.img
            )
            if (pick) used.add(pick)
            if (c.id === cat.id) { photo = pick; break }
          }
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => switchCat(cat.id)}
              className={`group relative flex flex-shrink-0 cursor-pointer flex-col items-center gap-2 px-1.5 sm:px-2 ${compact ? "pb-3" : "pb-4"}`}
            >
              <span
                className={`menu-category-ring relative flex items-center justify-center rounded-full p-[3px] transition-all duration-300 group-hover:-translate-y-1 ${compact ? "size-16 md:size-20" : "size-[72px] md:size-[88px]"}`}
                style={{
                  background: active ? `var(--landing-gold, linear-gradient(135deg, ${C.amber}, ${C.mustard}))` : dark ? "rgba(244,238,220,0.08)" : C.cream,
                  boxShadow: active
                    ? dark ? `0 8px 18px -8px ${gold}` : "0 6px 18px 2px rgba(237, 188, 35, 0.40)"
                    : dark ? "none" : "0 6px 14px -10px rgba(25,21,18,0.55)",
                }}
              >
                <span
                  className="flex h-full w-full items-center justify-center overflow-hidden rounded-full"
                  style={{ background: dark ? "#1E1C18" : "#fff", color: gold, border: `2px solid ${dark ? "#1E1C18" : "#fff"}` }}
                >
                  {photo ? (
                    <img src={photo} alt="" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110" />
                  ) : (
                    aboutIcon(32, cat.icon)
                  )}
                </span>
              </span>
              <span
                className={`whitespace-nowrap font-bold tracking-wide transition-colors ${compact ? "text-sm" : "text-sm md:text-base"}`}
                style={{ fontFamily: "League Spartan, sans-serif", color: active ? gold : TEXT, opacity: active ? 1 : 0.78 }}
              >
                {cat.label}
              </span>
              <span
                aria-hidden="true"
                className="absolute -bottom-px left-1/2 h-[3px] -translate-x-1/2 rounded-full transition-all duration-300"
                style={{ background: gold, width: active ? "70%" : "0%" }}
              />
            </button>
          )
        })}
      </div>
      {!open && (
        <div
          role="status"
          className={`flex flex-wrap items-center gap-x-4 gap-y-3 rounded-3xl border ${compact ? "mb-3 px-4 py-3" : "mb-6 px-5 py-4"}`}
          style={{
            background: dark ? "#211D17" : "linear-gradient(110deg, #FFFCF4, #F6EACB)",
            borderColor: dark ? "#4B3C22" : "#E9D8AD",
            color: dark ? TEXT : "#3D2D16",
          }}
        >
          <span
            className={`flex flex-shrink-0 items-center justify-center rounded-full ${compact ? "size-9" : "size-11"}`}
            style={{ background: dark ? "#3B301B" : "#F3E4BD", color: hoursAccent }}
          >
            {Ico.clock}
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-2">
              <span className={`font-bold ${compact ? "text-sm" : "text-lg"}`} style={{ fontFamily: "League Spartan, sans-serif" }}>
                Tienda cerrada
              </span>
            </span>
            <span className={`mt-0.5 block ${compact ? "text-xs" : "text-sm"}`} style={{ color: hoursText }}>
              El Parche atenderá <b style={{ color: hoursAccent }}>{nextOpeningLabel(now)}</b> · Puedes ir viendo el menú
            </span>
          </span>
          {(
            <span
              className="hidden flex-shrink-0 rounded-full border px-4 py-2 text-xs sm:block"
              style={{ background: dark ? "#221D15" : "#FFFCF4", borderColor: dark ? "#4B3C22" : "#E9D8AD" }}
            >
              <span className="block" style={{ color: hoursText }}>Lun – Dom</span>
              <span className="block font-semibold" style={{ color: hoursAccent }}>{STORE_HOURS_LABEL}</span>
            </span>
          )}
        </div>
      )}
      {/* Search in catalog, with a price filter beside it */}
      <div className={`mx-auto flex w-full max-w-3xl flex-col gap-2 sm:flex-row sm:items-center ${compact ? "mb-3" : "mb-5"}`}>
      <div
        data-menu-search-theme={dark ? "dark" : undefined}
        className={`menu-search-control flex w-full min-w-0 flex-1 items-center gap-2 rounded-full px-3 ${compact ? "py-2" : "py-2.5"}`}
        style={{
          background: dark ? "#211D17" : "#fff",
          border: `1.5px solid ${dark ? "#80652F" : gold}`,
        }}
      >
        <span>{Ico.search}</span>
        <input
          placeholder="Buscar en el menú..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setPg(0)
          }}
          className="min-w-0 flex-1 bg-transparent text-sm outline-none"
          style={{ color: dark ? TEXT : C.dark }}
        />
        {search && (
          <button
            type="button"
            aria-label="Limpiar búsqueda"
            onClick={() => {
              setSearch("")
              setPg(0)
            }}
            className="search-clear text-sm cursor-pointer"
          >
            ×
          </button>
        )}
      </div>
      <select
        aria-label="Ordenar por precio"
        value={priceOrder}
        onChange={(e) => {
          setPriceOrder(e.target.value as typeof priceOrder)
          setPg(0)
        }}
        className={`flex-shrink-0 cursor-pointer rounded-full px-4 text-sm outline-none ${compact ? "py-2" : "py-2.5"}`}
        style={{ background: dark ? "#211D17" : "#fff", border: `1.5px solid ${dark ? "#80652F" : gold}`, color: dark ? TEXT : C.dark }}
      >
        <option value="">Recomendados</option>
        <option value="asc">Menor precio</option>
        <option value="desc">Mayor precio</option>
      </select>
      </div>
      {/* Count */}
      <p className={`${compact ? "mb-2 text-xs" : "mb-4 text-sm"}`} style={{ color: MUTED }}>
        {filtered.length} productos
        {shouldPaginate && <> · Página {pg + 1} de {Math.max(1, totalPages)}</>}
      </p>
      <div className={`grid grid-cols-2 sm:grid-cols-3 ${compact ? "mb-3 gap-2" : "mb-5 gap-3"}`}>
        {pageItems.length === 0 && (
          <div
            className="col-span-3 text-center py-10 text-sm"
            style={{ color: MUTED }}
          >
            Sin resultados.
          </div>
        )}
        {pageItems.map((p) => (
          <div
            key={`${p.cat}-${p.id}`}
            className="group relative cursor-pointer self-start overflow-hidden rounded-2xl"
            style={{
              background: dark ? "#1E1C18" : "#fff",
            }}
              onClick={p.soldOut ? undefined : () => openProduct(p)}
          >
            <div className="relative aspect-[1312/1199] w-full overflow-hidden">
              {p.img && <img src={p.img} alt={p.name} className={`absolute h-full ${productPhotoClass(p)}`} />}
            </div>
            <div
              className={compact ? "px-2 py-1.5" : "px-3 py-2.5"}
              style={{ background: C.mustard, color: "#fff" }}
            >
              <div className={`truncate font-bold leading-tight ${compact ? "text-xs" : "text-sm"}`}>
                {p.name}{p.soldOut && " · Agotado"}
              </div>
            </div>
            <div
              className={`absolute inset-0 flex flex-col items-center justify-center text-center opacity-0 transition-opacity duration-300 group-hover:opacity-100 ${compact ? "p-2" : "p-3"}`}
              style={{ background: "rgba(10,8,5,0.85)" }}
            >
              {p.badge && (
                <span
                  className={`font-label rounded-full px-2 py-0.5 font-bold ${compact ? "mb-1 text-[10px]" : "mb-2 text-xs"}`}
                  style={{ background: "var(--brand-gold-gradient)", color: "var(--brand-gold-ink)" }}
                >
                  {p.badge}
                </span>
              )}
              <div className={`font-price text-white ${compact ? "mb-0.5 text-base" : "mb-1 text-lg"}`}>
                {p.priceStr}
              </div>
              {p.desc && (
                <p
                  className={`leading-tight ${compact ? "mb-1 line-clamp-2 text-[10px]" : "mb-3 text-sm leading-relaxed"}`}
                  style={{ color: "rgba(255,255,255,0.85)" }}
                >
                  {p.desc}
                </p>
              )}
              <button
                type="button"
                disabled={p.soldOut}
                onClick={(event) => {
                  event.stopPropagation()
                  openProduct(p)
                }}
                className={`cursor-pointer rounded-full font-bold hover:opacity-90 disabled:cursor-not-allowed ${compact ? "px-3 py-1 text-xs" : "px-4 py-2 text-sm"}`}
                style={{ background: C.mustard, color: "#fff", opacity: p.soldOut ? 0.55 : 1 }}
              >
                {p.soldOut ? "Agotado" : "+ Agregar"}
              </button>
            </div>
          </div>
        ))}
      </div>
      {/* Paginator */}
      {shouldPaginate && totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            disabled={pg === 0}
            onClick={() => goPage(pg - 1)}
            className="pagination-control px-3 py-1.5 rounded-full text-sm cursor-pointer disabled:opacity-30"
            style={{
              background: dark
                ? "rgba(255,255,255,0.08)"
                : "rgba(30,30,30,0.08)",
              color: MUTED,
            }}
          >
            ←
          </button>
          {visiblePages.map((i) => (
            <button
              key={i}
              onClick={() => goPage(i)}
              className="pagination-control w-8 h-8 rounded-full text-sm font-bold cursor-pointer"
              aria-current={i === pg ? "page" : undefined}
              style={{
                background:
                  i === pg
                    ? gold
                    : dark
                      ? "rgba(255,255,255,0.08)"
                      : "rgba(30,30,30,0.08)",
                color: i === pg ? goldInk : MUTED,
              }}
            >
              {i + 1}
            </button>
          ))}
          <button
            disabled={pg >= totalPages - 1}
            onClick={() => goPage(pg + 1)}
            className="pagination-control px-3 py-1.5 rounded-full text-sm cursor-pointer disabled:opacity-30"
            style={{
              background: dark
                ? "rgba(255,255,255,0.08)"
                : "rgba(30,30,30,0.08)",
              color: MUTED,
            }}
          >
            →
          </button>
        </div>
      )}
    </div>
  )
}
