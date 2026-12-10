import { appAlert } from "@/shared/components/AppDialog"
import { ADDITION_PHOTOS, FRIES_COMBO, FRIES_COMBO_CATEGORIES, additionDescription } from "@/features/menu/data/additions"
import { useEffect, useMemo, useRef, useState } from "react"
import { DELIVERY_BURGER_SAUCE_LIMIT, savedDeliveryMethod } from "@/features/checkout/utils/cart"
import BeverageArt from "@/features/menu/components/BeverageArt"
import { ADDITIONS, BEVERAGES, BEVERAGE_SIZES, MENU_EXTRAS, SAUCES, SODA_INFO, SODA_RE, allMenuProducts, beverageLabel, burgerDetails, hotDogDetails, hitFlavorNotePattern, isHitDrink, isMegaGourmetWithToppings, isRedSauce, sizeMl, sodaInfo, sodaPrice } from "@/features/menu/data/products"
import hitTropicalPhoto from "@/imports/bebidas/hit-frutas-tropicales.jpg"
import hitMangoPhoto from "@/imports/bebidas/hit-mango.jpg"
import hitMoraPhoto from "@/imports/bebidas/hit-mora.jpg"
import hitOrangePineapplePhoto from "@/imports/bebidas/hit-naranja-pina.jpg"
import sauceBowls from "@/imports/iconos-salsas.png"
import sauceSectionIcon from "@/imports/icono-salsas.png"
import additionSectionIcon from "@/imports/icono-adiciones.png"
import QtyStepper from "@/shared/components/QtyStepper"
import ZoomableImage from "@/shared/components/ZoomableImage"
import { Ico } from "@/shared/components/icons"
import { C } from "@/shared/styles/theme"
import type { CartItem, DeliveryInfo, Product } from "@/shared/types"
import { fmt, normalizeName } from "@/shared/utils/format"

const HIT_PHOTOS = {
  Mora: hitMoraPhoto,
  Mango: hitMangoPhoto,
  "Frutas Tropicales": hitTropicalPhoto,
  "Naranja Piña": hitOrangePineapplePhoto,
}
const HIT_FLAVORS = Object.keys(HIT_PHOTOS) as (keyof typeof HIT_PHOTOS)[]
const MEGA_GOURMET = /^(?:salchipapa )?mega gourmet$/
const TOPPING_CHOICES = ["Queso y tocineta", "Queso", "Tocineta"]
const PRODUCT_TYPE_LABELS = new Map([
  ["hamburguesas", "Hamburguesa"],
  ["perros", "Perro"],
  ["perras", "Perra"],
  ["salchipapas", "Salchipapa"],
  ["chuzos", "Chuzo"],
  ["patacones", "Patacón"],
  ["arepa-rellena", "Arepa"],
  ["bebidas", "Bebida"],
  ["adiciones", "Adición"],
  ["salsas", "Salsa"],
])
const SAUCE_ICONS = new Map([
  ["salsa de la casa", { position: "52% 7%", filter: "saturate(0.55) brightness(0.96)", herbs: true, tint: "rgba(219, 216, 179, 0.42)" }],
  ["tartara", { position: "52% 7%", filter: "saturate(0.75) brightness(1.02)", herbs: true, parsley: true }],
  ["chowy", { position: "9% 93%", filter: "hue-rotate(-14deg) saturate(0.75) brightness(1.24)", herbs: true }],
  ["ajo", { position: "52% 7%", filter: "saturate(0.72) brightness(1.04)", parsley: true }],
  ["rosada", { position: "52% 7%", filter: "sepia(0.45) saturate(1.45)", tint: "rgba(255, 147, 58, 0.72)" }],
  ["pina", { position: "52% 93%" }],
  ["tomate", { position: "94% 7%" }],
  ["mostaza", { position: "9% 7%" }],
  ["mayonesa", { position: "52% 7%" }],
  ["bbq", { position: "94% 93%" }],
])
const eggIcon = "M19 14.5a7 7 0 0 1-14 0C5 10 9 3 12 3s7 7 7 11.5Z M8 15c0 1.4.7 2.5 2 3"
const ADDITION_ICONS = new Map([
  ["queso", "M3 12C4 8 7 5 11 4l10 8v3a2 2 0 0 0 0 4v1H3Z M3 12h18 M8 8h.1 M8 16a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z M15 16h.1"],
  ["tocineta", "M2 8c5 1 6-4 11-4 3 0 4-1 6-2l2 4c-2 2-4 3-7 3-4 0-6 5-10 4Z M3 10c5 1 6-4 11-4 3 0 4-1 6-2 M3 16c5 1 7-4 11-4 3 0 5-1 7-3l2 4c-3 3-5 4-8 4-4 0-6 5-10 4Z M4 18c5 1 7-4 10-4 3 0 5-1 8-3"],
  ["ensalada", "M3 12h18l-2 4a5 5 0 0 1-4 3H9a5 5 0 0 1-4-3Z M4 12c-1-4 2-6 5-4 1-4 5-4 7 0 3-2 6 0 4 4 M10 11l2-3"],
  ["carne", "M22 10c0 3.3-4.5 6-10 6S2 13.3 2 10s4.5-6 10-6 10 2.7 10 6Z M2 10v3c0 3.3 4.5 6 10 6s10-2.7 10-6v-3 M7 8l4 4m0-5 4 4m0-5 3 3"],
  ["salchicha x3", "M4.5 16.5c1.2-2.5 3.8-3.4 6.6-6.2 2.8-2.8 3.2-5.5 5.8-6.4 2.7-.9 5 1.4 4.1 4.1-1.2 3.6-3.6 6.5-6.4 9.3-2.1 2.1-4.5 3.7-7.2 3.7-2.4 0-3.9-2.3-2.9-4.5Z M4.8 19.2l-2.2.4-.5 2.2 2.2-.5 1-1.2 M19.6 4.2l.5-2.2 2.1.1.1 2.1-1.5 1 M8 14.8l2 1.8m1.1-4.6 2 1.8m1.1-5 2 1.8"],
  ["cebolla", "M11 3h2l.5 2.5c.4 2 1.8 3.2 4 4.7 2.3 1.6 3.5 3.3 3.5 5.6 0 3.7-3.7 6.2-9 6.2s-9-2.5-9-6.2c0-2.3 1.2-4 3.5-5.6 2.2-1.5 3.6-2.7 4-4.7L11 3Z M10 10c-3.4 3.4-3.8 7.2-1.8 9.5 M14 10c3.4 3.4 3.8 7.2 1.8 9.5 M12 10v10"],
  ["1 huevo", eggIcon],
  ["huevo", eggIcon],
])

const ADDITION_ICON_COLORS = new Map([
  ["carne", "#87502D"],
  ["queso", "#D9A500"],
  ["tocineta", "#941F24"],
  ["ensalada", "#D66A13"],
  ["salchicha x3", "#C72B32"],
  ["cebolla", "#B56D38"],
])

function AdditionIcon({ name, className }: { name: string; className: string }) {
  const key = normalizeName(name)
  const path = ADDITION_ICONS.get(key) ?? "M12 4v16M4 12h16"
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d={path} stroke={ADDITION_ICON_COLORS.get(key)} />
    </svg>
  )
}

export default function AddToCartModal({
  product: selectedProduct,
  cart,
  deliveryMethod = savedDeliveryMethod(),
  onClose,
  onAdd,
  onCheckout,
  dark,
  initial,
}: {
  product: Product
  cart: CartItem[]
  deliveryMethod?: DeliveryInfo["tipoEntrega"]
  onClose: () => void
  onAdd: (
    p: Product,
    qty: number,
    sauces: string[],
    additions: { name: string; qty: number; price: number }[],
    // e.g. the chosen flavour of a Hit («Sabor: Mango»): it reaches the kitchen with the order
    note?: string,
  ) => void
  onCheckout?: () => void
  dark: boolean
  // Editing a cart line: starts with its choices and the button says «Guardar cambios»
  initial?: { qty: number; sauces?: string[]; additions?: { name: string; qty: number }[]; note?: string }
}) {
  const [product, setProduct] = useState(selectedProduct)
  const [selectedTopping, setSelectedTopping] = useState(() =>
    TOPPING_CHOICES.find((topping) => initial?.note === `Adición: ${topping}`) ?? TOPPING_CHOICES[0],
  )
  const [withCheeseAndBacon, setWithCheeseAndBacon] = useState(
    () => isMegaGourmetWithToppings(selectedProduct),
  )
  useEffect(() => {
    const refreshProduct = () => {
      const current = allMenuProducts().find((item) => item.id === selectedProduct.id) ??
        allMenuProducts().find((item) => item.name === selectedProduct.name)
      if (current) setProduct(current)
      else onClose()
    }
    window.addEventListener("products-refreshed", refreshProduct)
    return () => window.removeEventListener("products-refreshed", refreshProduct)
  }, [selectedProduct.id, selectedProduct.name, onClose])
  useEffect(() => setProduct(selectedProduct), [selectedProduct])
  const [qty, setQty] = useState(initial?.qty ?? 1)
  // What is typed in the quantity box (null = not typing, it shows qty)
  const [qtyDraft, setQtyDraft] = useState<string | null>(null)
  const MAX_QTY = 999
  const [selSauces, setSelSauces] = useState<string[]>(() => (initial?.sauces ?? []).filter((sauce) => !isRedSauce(sauce)))
  // Additions are keyed by name; sodas by «Gaseosa <sabor> <size id>» (saved as «Gaseosa <sabor> (<label>)»)
  const [addQtys, setAddQtys] = useState<Record<string, number>>(() =>
    Object.fromEntries(
      (initial?.additions ?? []).map((a) => {
        const soda = BEVERAGES.flatMap((f) => BEVERAGE_SIZES.map((s) => [`Gaseosa ${f} (${s.label})`, `Gaseosa ${f} ${s.id}`]))
          .find(([saved]) => saved === a.name)
        return [soda ? soda[1] : a.name, a.qty]
      }),
    ),
  )
  const [beverageSize, setBeverageSize] = useState(BEVERAGE_SIZES[0]?.id ?? "")
  // Drink whose picture is shown big (click again to close)
  const [infoAddition, setInfoAddition] = useState<string | null>(null)
  const [zoomBeverage, setZoomBeverage] = useState<string | null>(null)
  const isMenuExtra = ["salsas", "adiciones", "bebidas"].includes(product.cat)
  // [, sabor, tamaño] when the product is a soda («Gaseosa Coca-Cola (1.5 L)»)
  const sodaParts = SODA_RE.exec(product.name)
  // A litre of Hit comes in several flavours: the client picks one (it goes in the line's note)
  const isHit = isHitDrink(product.name)
  const [hitFlavor, setHitFlavor] = useState<keyof typeof HIT_PHOTOS | "">(() => {
    const savedFlavor = hitFlavorNotePattern.exec(initial?.note ?? "")?.[1]?.trim()
    return HIT_FLAVORS.find((flavor) => flavor === savedFlavor) ?? ""
  })
  const renderHitFlavor = () => (
    <select
      aria-label="Sabor del Hit"
      value={hitFlavor}
      onChange={(event) => setHitFlavor(HIT_FLAVORS.find((flavor) => flavor === event.target.value) ?? "")}
      className="mt-1 w-full max-w-44 rounded-lg px-2 py-1.5 text-xs font-semibold"
      style={{ color: TEXT, background: CARD, border: `1px solid ${BORDER}` }}
    >
      <option value="" disabled>Selecciona el sabor</option>
      {HIT_FLAVORS.map((flavor) => <option key={flavor}>{flavor}</option>)}
    </select>
  )
  const productPhoto = isHit && hitFlavor ? HIT_PHOTOS[hitFlavor] : product.img
  const usesNaturalPhotoRatio = !!productPhoto && (product.cat === "perros" || product.cat === "perras")
  const productType = PRODUCT_TYPE_LABELS.get(product.cat)
  const nameWords = normalizeName(product.name).split(/[^a-z]+/)
  const headerName = productType && !nameWords.includes(normalizeName(productType)) &&
    !(product.cat === "perros" && nameWords.includes("perrito"))
    ? `${productType} ${product.name}`
    : product.name
  // Cream card under the photo (the photo's curve blends into it)
  const CARD = dark ? "#1E1C18" : "#FBF6E9"
  const TEXT = dark ? "#F4EEDC" : "#1A1714"
  const MUTED = dark ? "rgba(244,238,220,0.5)" : "rgba(30,30,30,0.5)"
  const BORDER = dark ? "rgba(244,238,220,0.08)" : "rgba(30,30,30,0.08)"
  const limitedSauces = product.cat === "hamburguesas"
  const sauceLimitReached = limitedSauces && selSauces.length >= DELIVERY_BURGER_SAUCE_LIMIT
  const showSauceLimit = () => void appAlert(`Puedes elegir hasta ${DELIVERY_BURGER_SAUCE_LIMIT} salsas por hamburguesa. Quita una para elegir otra.`, "Salsas de la hamburguesa")
  const toggleSauce = (sauce: string) => {
    if (selSauces.includes(sauce)) {
      setSelSauces((selected) => selected.filter((item) => item !== sauce))
    } else if (limitedSauces && selSauces.length >= DELIVERY_BURGER_SAUCE_LIMIT) {
      showSauceLimit()
    } else {
      setSelSauces((selected) => [...selected, sauce])
    }
  }
  const changeAdd = (name: string, d: number) =>
    setAddQtys((p) => ({ ...p, [name]: Math.min(99, Math.max(0, (p[name] || 0) + d)) }))
  const setAdd = (name: string, n: number) => setAddQtys((p) => ({ ...p, [name]: n }))
  const isMegaGourmet = product.cat === "salchipapas" &&
    (MEGA_GOURMET.test(normalizeName(product.name)) || isMegaGourmetWithToppings(product))
  const availableAdditions = isMegaGourmet
    ? ADDITIONS.filter((addition) => !["queso", "tocineta"].includes(normalizeName(addition.name)))
    : ADDITIONS
  type Stocked = { name: string; stock?: number; soldOut?: boolean }
  // What's already in the cart (alone or as an extra of another line) is no longer available
  const inCart = (name: string) => cart.reduce((total, item) =>
    total + item.qty * ((item.name === name ? 1 : 0) +
      (item.additions?.filter((extra) => extra.name === name).reduce((sum, extra) => sum + extra.qty, 0) ?? 0)), 0)
  // Each unit of the line carries these extras: never more in total than what was bought
  const addMax = (extra: Stocked, lineQty = qty) => {
    if (extra.soldOut) return 0
    if (extra.stock == null) return 99
    return Math.max(0, Math.floor((extra.stock - inCart(extra.name)) / Math.max(1, lineQty)))
  }
  // A soda of one size, named as it goes in the cart
  const sodaExtra = (flavor: string, size: (typeof BEVERAGE_SIZES)[number]): Stocked => {
    const info = sodaInfo(flavor, size.label)
    return { name: `Gaseosa ${flavor} (${size.label})`, stock: info?.stock ?? undefined, soldOut: !!info?.agotada }
  }
  // «Solo tenemos 3 unidades de Queso» when the customer asks for more than there is
  const showStockLimit = (extra: Stocked, kind: "adición" | "bebida", lineQty = qty) => {
    if (extra.stock == null && !extra.soldOut) return
    const reserved = inCart(extra.name)
    const left = extra.soldOut ? 0 : Math.max(0, (extra.stock ?? 0) - reserved)
    const units = (n: number) => `${n} ${n === 1 ? "unidad" : "unidades"}`
    const message = left <= 0
      ? `Ya no tenemos ${extra.name} disponible${reserved ? ` (las ${units(reserved)} que quedaban están en tu carrito)` : ""}.`
      : `Solo tenemos ${units(left)} de ${extra.name}${reserved ? ` (sin contar las ${reserved} de tu carrito)` : ""}.` +
        (lineQty > 1 ? ` Como llevas ${lineQty}, puedes agregar hasta ${addMax(extra, lineQty)} a cada uno.` : "")
    void appAlert(message, kind === "bebida" ? "Stock de la bebida" : "Stock de la adición")
  }
  // One combo per unit of the product: are there fries for all of them? (its stock = combos it can still make)
  const comboFits = (lineQty = qty) => FRIES_COMBO.stock == null || addMax({ name: FRIES_COMBO.name, stock: FRIES_COMBO.stock }, lineQty) >= 1
  const showComboLimit = (lineQty = qty) => {
    const reserved = inCart(FRIES_COMBO.name)
    const left = Math.max(0, (FRIES_COMBO.stock ?? 0) - reserved)
    void appAlert(left <= 0
      ? `Por ahora no nos quedan papas para el combo${reserved ? " (las que había ya están en tu carrito)" : ""}. Puedes pedir el producto sin combo.`
      : `Por ahora solo podemos preparar ${left} ${left === 1 ? "combo" : "combos"} con papas${reserved ? " (sin contar los de tu carrito)" : ""} y llevas ${lineQty}. Baja la cantidad o pide el producto sin combo.`,
      "Combo con papas")
  }
  // The first addition or drink picked beyond its stock (for `lineQty` units of the product), with its alert
  const overStock = (lineQty = qty) => {
    if (hasFriesCombo && !comboFits(lineQty)) return () => showComboLimit(lineQty)
    const picked = (key: string, extra: Stocked) => extra.stock != null && !extra.soldOut && (addQtys[key] || 0) > addMax(extra, lineQty)
    const addition = availableAdditions.find((a) => picked(a.name, a))
    const drink = otherDrinks.find((d) => picked(d.name, d)) ??
      BEVERAGES.flatMap((flavor) => BEVERAGE_SIZES.map((size) => [`Gaseosa ${flavor} ${size.id}`, sodaExtra(flavor, size)] as const))
        .find(([key, extra]) => picked(key, extra))?.[1]
    const extra = addition ?? drink
    return extra && (() => showStockLimit(extra, addition ? "adición" : "bebida", lineQty))
  }
  const changeQuantity = (next: number) => {
    const alert = overStock(next)
    if (alert) {
      setQtyDraft(null)
      alert()
      return
    }
    setQty(next)
  }
  const addTotal = availableAdditions.reduce(
    (s, a) => s + (addQtys[a.name] || 0) * a.price,
    0,
  )
  const offersFriesCombo = FRIES_COMBO_CATEGORIES.has(product.cat) && FRIES_COMBO.available
  // Deactivated in the panel: still shown, greyed out and not selectable
  const comboOff = FRIES_COMBO_CATEGORIES.has(product.cat) && !FRIES_COMBO.available && !!FRIES_COMBO.inactive
  const comboSoldOut = FRIES_COMBO.stock != null && FRIES_COMBO.stock - inCart(FRIES_COMBO.name) <= 0
  const hasFriesCombo = offersFriesCombo && addQtys[FRIES_COMBO.name] === 1
  const friesComboTotal = hasFriesCombo ? FRIES_COMBO.price : 0
  const otherDrinks = MENU_EXTRAS.filter((item) => item.cat === "bebidas" && !SODA_RE.test(item.name) && (!item.soldOut || isHitDrink(item.name)))
  const selectedOtherDrinks = otherDrinks.map((drink) => ({
    name: drink.name,
    qty: Math.min(addQtys[drink.name] || 0, addMax(drink)),
    price: drink.price,
  })).filter((drink) => drink.qty > 0)
  const beverageTotal = BEVERAGES.reduce(
    (total, flavor) =>
      total +
      BEVERAGE_SIZES.reduce(
        (sizeTotal, size) =>
          sizeTotal +
          (addQtys[`Gaseosa ${flavor} ${size.id}`] || 0) * sodaPrice(flavor, size),
        0,
      ),
    selectedOtherDrinks.reduce((total, drink) => total + drink.qty * drink.price, 0),
  )
  // Sizes with at least one flavour in stock (a size where everything sold out isn't offered)
  const sizesInStock = BEVERAGE_SIZES.filter(
    (size) => !SODA_INFO.size || BEVERAGES.some((f) => { const info = sodaInfo(f, size.label); return !!info && !info.agotada }),
  )
  const selectedBeverageSize =
    sizesInStock.find((size) => size.id === beverageSize) ?? sizesInStock[0] ?? { id: "", label: "", price: 0 }
  const selectedBeverageCount = BEVERAGES.reduce(
    (total, flavor) =>
      total +
      BEVERAGE_SIZES.reduce(
        (sizeTotal, size) =>
          sizeTotal + (addQtys[`Gaseosa ${flavor} ${size.id}`] || 0),
        0,
      ),
    selectedOtherDrinks.reduce((total, drink) => total + drink.qty, 0),
  )
  const salchipapas = isMegaGourmet ? allMenuProducts().filter((item) => item.cat === "salchipapas") : []
  const megaGourmet = salchipapas.find((item) => MEGA_GOURMET.test(normalizeName(item.name)))
  const megaGourmetWithToppings = salchipapas.find(isMegaGourmetWithToppings)
  const hasToppingOption = megaGourmet && megaGourmetWithToppings && !megaGourmetWithToppings.soldOut
  const toppingDetails = product.cat === "perros" ? hotDogDetails : product.cat === "hamburguesas" ? burgerDetails : undefined
  const customization = toppingDetails?.(product.name, selectedTopping)
  const offersToppings = customization && toppingDetails?.(product.name, "Queso")?.price !== toppingDetails?.(product.name)?.price
  const orderProduct = hasToppingOption
    ? (withCheeseAndBacon ? megaGourmetWithToppings : megaGourmet)
    : customization ? { ...product, ...customization } : product
  const unitPrice = orderProduct.price + addTotal + beverageTotal + friesComboTotal
  const total = unitPrice * qty
  // «Agregar» turns into «✓ Agregado» while the photo flies to the cart, then the window closes
  const [added, setAdded] = useState(false)
  const photoRef = useRef<HTMLDivElement>(null)
  const validateSelection = () => {
    if (limitedSauces && selSauces.length > DELIVERY_BURGER_SAUCE_LIMIT) {
      showSauceLimit()
      return false
    }
    const alert = overStock()
    if (alert) {
      alert()
      return false
    }
    if ((isHit || selectedOtherDrinks.some((drink) => isHitDrink(drink.name))) && !hitFlavor) {
      void appAlert("Elige el sabor del Hit antes de continuar.", "Sabor del Hit")
      return false
    }
    return !orderProduct.soldOut
  }
  const addWithFeedback = () => {
    if (added || !validateSelection()) return
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const cartButton = Array.from(document.querySelectorAll<HTMLElement>("[data-cart-target]")).find(
      (el) => el.getBoundingClientRect().width > 0,
    )
    if (reduced || !cartButton) return handleAdd()
    setAdded(true)
    flyToCart(photoRef.current?.querySelector<HTMLImageElement>("img:not([aria-hidden])"), cartButton)
    window.setTimeout(handleAdd, 550)
  }
  const handleAdd = () => {
    if (orderProduct.soldOut) return
    const adds = availableAdditions.filter((a) => (addQtys[a.name] || 0) > 0).map(
      // never more than its stock across every unit of the line
      (a) => ({ name: a.name, qty: Math.min(addQtys[a.name], addMax(a)), price: a.price }),
    ).filter((a) => a.qty > 0)
    const beverages = BEVERAGES.flatMap((flavor) =>
      BEVERAGE_SIZES.filter(
        (size) => (addQtys[`Gaseosa ${flavor} ${size.id}`] || 0) > 0,
      ).map((size) => ({
        name: `Gaseosa ${flavor} (${size.label})`,
        qty: Math.min(addQtys[`Gaseosa ${flavor} ${size.id}`], addMax(sodaExtra(flavor, size))),
        price: sodaPrice(flavor, size),
      })).filter((b) => b.qty > 0),
    )
    if (hasFriesCombo) adds.push({ name: FRIES_COMBO.name, qty: 1, price: FRIES_COMBO.price })
    const note = offersToppings ? `Adición: ${selectedTopping}` : isHit ? `Sabor: ${hitFlavor}` : undefined
    onAdd(orderProduct, qty, selSauces, [...adds, ...beverages], note)
    close()
  }
  // Closing takes back this page's history step; the «popstate» then calls onClose
  const close = () => {
    if (window.history.state?.productPage) window.history.back()
    else onClose()
  }
  const handleCheckout = () => {
    if (!validateSelection()) return
    handleAdd()
    onCheckout?.()
  }

  // A page of its own (not a floating window): the browser's / phone's «Atrás» closes it, Escape too, and the
  // page behind doesn't scroll while it's open
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    // One history step for this page (StrictMode runs effects twice: don't add a second one)
    if (!window.history.state?.productPage) window.history.pushState({ ...window.history.state, productPage: true }, "")
    const onPop = () => { if (!window.history.state?.productPage) closeRef.current() }
    // Escape closes the small window on top first (a drink's picture, an addition), then the product
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      if (zoomOpenRef.current) setZoomBeverage(null)
      else close()
    }
    window.addEventListener("popstate", onPop)
    window.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener("popstate", onPop)
      window.removeEventListener("keydown", onKey)
    }
  }, [])
  const zoomOpenRef = useRef(false)
  zoomOpenRef.current = !!zoomBeverage
  const additionsCount = availableAdditions.reduce((total, item) => total + (addQtys[item.name] || 0), 0)
  const PAGE = dark ? "#151310" : "#F6EFDF"
  const SOFT = dark ? "rgba(244,238,220,0.04)" : "#fff"
  // Collapsible sections (like the delivery apps). Closed, each one says what was chosen
  // One open at a time: opening a section closes the others (it starts on the first one)
  const [openSecs, setOpenSecs] = useState<Set<string>>(() => new Set([sodaParts ? "sec-size" : isHit ? "sec-hit" : "sec-sauces"]))
  const toggleSec = (id: string) => setOpenSecs((cur) => (cur.has(id) ? new Set() : new Set([id])))
  const Section = useMemo(() => ({ id, title, hint, summary, count, icon, children }: { id: string; title: string; hint: string; summary?: string; count?: string; wide?: boolean; icon?: React.ReactNode; children: React.ReactNode }) => {
    const open = openSecs.has(id)
    return (
      <section className="transition-colors" style={{ borderTop: `1px solid ${BORDER}`, background: open ? (dark ? "rgba(210,154,66,0.05)" : `${C.mustard}06`) : "transparent" }}>
        <button
          type="button"
          onClick={() => toggleSec(id)}
          aria-expanded={open}
          aria-controls={`${id}-body`}
          className="flex w-full cursor-pointer items-center gap-3.5 px-5 py-4 text-left transition-colors hover:bg-black/[0.015] sm:px-6"
        >
          {icon && (
            <span
              aria-hidden="true"
              className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl transition-colors"
              style={{ background: open || summary ? C.mustard : `${C.mustard}14`, color: open || summary ? "#fff" : C.mustard }}
            >
              {icon}
            </span>
          )}
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2">
              <span id={id} className="text-base font-black leading-tight sm:text-lg" style={{ color: TEXT, fontFamily: "League Spartan, sans-serif" }}>
                {title}
              </span>
              {count && (
                <span className="rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums" style={{ background: `${C.mustard}18`, color: C.mustard }}>
                  {count}
                </span>
              )}
            </span>
            <span className="mt-0.5 block truncate text-xs" style={{ color: !open && summary ? C.mustard : MUTED, fontWeight: !open && summary ? 600 : 400 }}>
              {!open && summary ? summary : hint}
            </span>
          </span>
          <span
            aria-hidden="true"
            className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full transition-transform duration-300"
            style={{ background: open ? C.mustard : `${C.mustard}14`, color: open ? "#fff" : C.mustard, transform: open ? "rotate(180deg)" : "none" }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
          </span>
        </button>
        {/* Height animates by grid rows (0fr ↔ 1fr), no measuring */}
        <div
          id={`${id}-body`}
          role="region"
          aria-labelledby={id}
          className="grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none"
          style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
        >
          <div className="min-h-0 overflow-hidden">
            <div className="px-5 pb-5 sm:px-6 sm:pl-[4.6rem]" inert={!open}>{children}</div>
          </div>
        </div>
      </section>
    )
  }, [BORDER, TEXT, MUTED, openSecs, dark])

  // Quantity next to «Agregar», then «Finalizar compra»
  const actions = (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <div className="flex flex-shrink-0 items-center rounded-full p-0.5" aria-label="Cantidad del producto" role="group" style={{ background: dark ? "rgba(244,238,220,0.07)" : "rgba(30,30,30,0.06)" }}>
          <button
            type="button"
            onClick={() => changeQuantity(Math.max(1, qty - 1))}
            disabled={qty <= 1}
            aria-label="Una menos"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full font-bold disabled:cursor-default disabled:opacity-35"
            style={{ color: TEXT }}
          >
            −
          </button>
          {/* The quantity can be typed (1-999); while typing it may be empty, on leaving it goes back to a valid one */}
          <input
            type="text"
            inputMode="numeric"
            value={qtyDraft ?? String(qty)}
            onChange={(event) => {
              const digits = event.target.value.replace(/\D/g, "").slice(0, 3)
              setQtyDraft(digits)
              if (Number(digits) >= 1) changeQuantity(Number(digits))
            }}
            onFocus={(event) => event.target.select()}
            onBlur={() => setQtyDraft(null)}
            aria-label="Cantidad"
            className="w-10 bg-transparent text-center text-sm font-black outline-none"
            style={{ color: TEXT }}
          />
          <button
            type="button"
            onClick={() => changeQuantity(Math.min(MAX_QTY, qty + 1))}
            disabled={qty >= MAX_QTY}
            aria-label="Una más"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full font-bold disabled:cursor-not-allowed disabled:opacity-40"
            style={{ background: "var(--brand-gold-gradient)", color: "#fff" }}
          >
            +
          </button>
        </div>
        <button
          type="button"
          onClick={addWithFeedback}
          disabled={orderProduct.soldOut}
          className="flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-4 whitespace-nowrap rounded-full py-2.5 pl-5 pr-5 text-sm font-bold transition-[opacity,background-color] duration-200 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-55 sm:text-base [&_svg]:h-4 [&_svg]:w-4"
          style={{ background: added ? "#F3E2B6" : C.mustard, color: added ? "#3D2D16" : "#fff", boxShadow: `0 6px 16px ${C.mustard}40` }}
        >
          <span key={added ? "added" : "add"} className={`flex items-center gap-1.5 ${added ? "cart-added-pop" : ""}`}>
            {Ico.check}
            {orderProduct.soldOut ? "Agotado" : initial ? "Guardar cambios" : added ? "Agregado" : "Agregar"}
          </span>
          <span className="font-price font-black tabular-nums">{fmt(total)}</span>
        </button>
      </div>
      {onCheckout && (
        <button
          type="button"
          onClick={handleCheckout}
          disabled={orderProduct.soldOut}
          className="w-full cursor-pointer whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-55"
          style={{ border: `1.5px solid ${C.mustard}`, color: C.mustard, background: "transparent" }}
        >
          Finalizar compra
        </button>
      )}
    </div>
  )

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
      className="add-product-dialog fixed inset-0 z-50 flex flex-col overflow-hidden"
      style={{ background: PAGE }}
    >
      {/* Top bar: back to the menu */}
      <header
        className="flex flex-shrink-0 items-center gap-3 px-4 py-2 sm:px-6"
        style={{ background: CARD, borderBottom: `1px solid ${BORDER}` }}
      >
        <button
          type="button"
          onClick={close}
          className="flex cursor-pointer items-center gap-2 rounded-full py-2 pl-2.5 pr-4 text-sm font-bold transition-colors hover:opacity-90"
          style={{ background: dark ? "rgba(244,238,220,0.07)" : "rgba(30,30,30,0.06)", color: TEXT }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          Volver al menú
        </button>
        <span className="min-w-0 text-sm font-bold leading-tight" style={{ color: dark ? C.amber : C.mustard }}>{headerName}</span>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto grid w-full max-w-[1360px] gap-5 px-4 pb-6 pt-4 sm:px-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-10 md:pb-10 md:pt-7 lg:px-14">
          {/* Left: the photo, price, name and description (stays in view while the options scroll) */}
          <div className="min-w-0 md:sticky md:top-0 md:self-start">
            {/* Product photo with the badge overlaid */}
            <div
              ref={photoRef}
              className={`relative w-full overflow-hidden rounded-3xl shadow-[0_22px_44px_-28px_rgba(25,21,18,0.7)] ${usesNaturalPhotoRatio ? "" : "aspect-[1312/1199]"}`}
              style={{ background: isHit ? "#fff" : dark ? "#1E1C18" : "#2A2420" }}
            >
              {productPhoto && (
                <ZoomableImage
                  src={productPhoto}
                  alt={isHit ? `${product.name} · ${hitFlavor}` : product.name}
                  className={usesNaturalPhotoRatio
                    ? "block h-auto w-full"
                    : `absolute inset-0 block h-full w-full object-cover ${product.cat === "hamburguesas" ? "object-[center_65%]" : "object-center"}`}
                />
              )}
              {product.badge && (
                <span className="pointer-events-none absolute left-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-bold shadow-sm" style={{ background: "var(--brand-gold-gradient)", color: "var(--brand-gold-ink)" }}>
                  ★ {product.badge}
                </span>
              )}
            </div>
            {/* Info card: name and price, description, what it includes, and buying */}
            <div className="mt-4 rounded-3xl p-5 sm:p-6" style={{ background: CARD, border: `1px solid ${BORDER}`, boxShadow: "0 18px 40px -32px rgba(25,21,18,0.5)" }}>
              <h1 className="text-2xl font-black leading-tight tracking-tight sm:text-[1.8rem]" style={{ color: TEXT, fontFamily: "League Spartan, sans-serif" }}>
                {product.name}
              </h1>
              <div aria-live="polite" className="font-price mt-1 text-2xl font-black tabular-nums" style={{ color: C.mustard }}>{fmt(unitPrice)}</div>
              {orderProduct.desc && (
                <p className="mt-2 text-sm leading-relaxed" style={{ color: dark ? "rgba(244,238,220,0.7)" : "rgba(30,30,30,0.65)" }}>
                  {orderProduct.desc}
                </p>
              )}
              {!!product.ingredients?.length && (
                <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t pt-4" style={{ borderColor: BORDER }}>
                  <span className="mb-0.5 w-full text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: MUTED }}>Incluye</span>
                  {product.ingredients.map((i) => (
                    <span key={i} className="rounded-full px-2.5 py-0.5 text-xs" style={{ background: `${C.mustard}12`, color: dark ? "#E9DCC0" : "#5C4A1A" }}>
                      {i}
                    </span>
                  ))}
                </div>
              )}
              <div className="mt-4 hidden border-t pt-4 md:block" style={{ borderColor: BORDER }}>{actions}</div>
            </div>
          </div>

          {/* Right: every option at once, one section under the other */}
          <div className="w-full min-w-0 self-start overflow-hidden rounded-3xl" style={{ background: CARD, border: `1px solid ${BORDER}`, boxShadow: "0 22px 50px -38px rgba(25,21,18,0.55)" }}>
            <div className="px-5 pb-4 pt-5 sm:px-6">
              <div className="text-[11px] font-bold uppercase tracking-[0.18em]" style={{ color: C.mustard }}>Hazlo a tu gusto</div>
              <h2 className="mt-1 text-xl font-black leading-tight sm:text-2xl" style={{ color: TEXT, fontFamily: "League Spartan, sans-serif" }}>Personaliza tu pedido</h2>
            </div>
            {offersToppings && (
              <div className="flex border-t px-5 py-4 text-sm font-bold sm:px-6" style={{ borderColor: BORDER, color: TEXT }}>
                <select aria-label="Elegir queso o tocineta" value={selectedTopping} onChange={(event) => setSelectedTopping(event.target.value)} className="max-w-full rounded-lg border px-3 py-2" style={{ background: CARD, borderColor: C.mustard }}>
                  {TOPPING_CHOICES.map((topping) => (
                    <option key={topping} value={topping}>
                      {topping} · {toppingDetails?.(product.name, topping)?.priceStr}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {(offersFriesCombo || comboOff) && (
              <label className={`flex items-center gap-3 border-t px-5 py-4 text-sm font-bold sm:px-6 ${comboOff ? "cursor-not-allowed" : "cursor-pointer"}`} style={{ borderColor: BORDER, color: TEXT, opacity: comboOff ? 0.45 : 1, filter: comboOff ? "grayscale(1)" : undefined }}>
                <input
                  type="checkbox"
                  disabled={comboOff}
                  checked={hasFriesCombo}
                  onChange={(event) => {
                    if (event.target.checked && !comboFits()) return showComboLimit()
                    setAdd(FRIES_COMBO.name, Number(event.target.checked))
                  }}
                  className="size-4"
                  style={{ accentColor: C.mustard }}
                />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex items-center gap-1.5">
                    {FRIES_COMBO.name}
                    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0 text-[#B48700]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M7 10 6.5 5M10.5 9V3m3 6V2m3 8 1-5M5 11c4 4 10 4 14 0l-2.5 10h-9Z" />
                    </svg>
                  </span>
                  <span className="text-xs font-normal" style={{ color: MUTED }}>
                    {FRIES_COMBO.desc} Una porción por cada {product.name}.
                    {comboOff ? (
                      <span className="font-semibold"> No disponible por ahora.</span>
                    ) : comboSoldOut ? (
                      <span className="font-semibold" style={{ color: C.red }}> Agotado por ahora.</span>
                    ) : FRIES_COMBO.stock != null && FRIES_COMBO.stock - inCart(FRIES_COMBO.name) <= 10 && (
                      <span className="font-semibold"> Quedan {FRIES_COMBO.stock - inCart(FRIES_COMBO.name)}.</span>
                    )}
                  </span>
                </span>
                <span className="shrink-0" style={{ color: C.mustard }}>+{fmt(FRIES_COMBO.price)} c/u</span>
              </label>
            )}
            {megaGourmet && megaGourmetWithToppings && hasToppingOption && (
              <label className="flex cursor-pointer items-center gap-3 border-t px-5 py-4 text-sm font-bold sm:px-6" style={{ borderColor: BORDER, color: TEXT }}>
                <input
                  type="checkbox"
                  checked={withCheeseAndBacon}
                  onChange={(event) => setWithCheeseAndBacon(event.target.checked)}
                  className="size-4"
                  style={{ accentColor: C.mustard }}
                />
                <span className="flex-1">Queso y tocineta</span>
                <span style={{ color: C.mustard }}>+{fmt(megaGourmetWithToppings.price - megaGourmet.price)} por unidad</span>
              </label>
            )}
            {sodaParts && (() => {
              // A soda opened from the menu is already a flavour («Coca-Cola»): only its size is chosen here
              const [, flavor] = sodaParts
              const parts = (p: Product) => SODA_RE.exec(p.name) as RegExpExecArray
              const sizes = MENU_EXTRAS
                .filter((p) => p.cat === "bebidas" && !p.soldOut && SODA_RE.test(p.name) && parts(p)[1] === flavor)
                .sort((a, b) => sizeMl(parts(a)[2]) - sizeMl(parts(b)[2]))
              const pick = (p: Product) => {
                if (p.id === product.id) return
                setProduct(p)
                setQty(1)
                setQtyDraft(null)
              }
              return (
                <Section id="sec-size" wide icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 2h4v4l2 3v11a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V9l2-3V2Z" /><path d="M8 13h8" /></svg>} title="Tamaño" hint={`Elige el tamaño de tu ${flavor}. Solo ves los que tenemos disponibles.`}>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {sizes.map((p) => {
                      const size = parts(p)[2]
                      const on = p.id === product.id
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => pick(p)}
                          aria-pressed={on}
                          className="flex cursor-pointer items-center gap-3 rounded-2xl p-3 text-left transition-colors"
                          style={{ background: on ? `${C.mustard}14` : SOFT, border: `1.5px solid ${on ? C.mustard : BORDER}` }}
                        >
                          <span className="flex h-16 w-10 flex-shrink-0 items-center justify-center overflow-hidden">
                            <BeverageArt flavor={flavor} size={size} />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-base font-bold" style={{ color: on ? C.mustard : TEXT }}>{size}</span>
                            <span className="block text-xs font-semibold" style={{ color: MUTED }}>{p.priceStr}</span>
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </Section>
              )
            })()}

            {isHit && (
              <Section id="sec-hit" wide title="Sabor" hint="Elige el sabor de tu Hit de litro." summary={hitFlavor}>
                {renderHitFlavor()}
              </Section>
            )}

            {!isMenuExtra && (
              <Section id="sec-sauces" icon={<span aria-hidden="true" className="block size-6" style={{ backgroundColor: openSecs.has("sec-sauces") ? "#FDE047" : "#AE8000", mask: `url("${sauceSectionIcon}") center / contain no-repeat` }} />} title="Salsas" hint={limitedSauces ? `Elige hasta ${DELIVERY_BURGER_SAUCE_LIMIT} salsas · son gratis` : `${SAUCES.length} opciones · elige las que quieras, son gratis`} summary={selSauces.length ? selSauces.join(", ") : undefined} count={selSauces.length ? (limitedSauces ? `${selSauces.length}/${DELIVERY_BURGER_SAUCE_LIMIT}` : String(selSauces.length)) : undefined}>
                {limitedSauces && (
                  <p role="status" className="mb-2 text-xs font-semibold" style={{ color: sauceLimitReached ? C.mustard : MUTED }}>
                    {sauceLimitReached
                      ? `Ya elegiste ${DELIVERY_BURGER_SAUCE_LIMIT} salsas, el máximo por hamburguesa. Quita una para cambiarla.`
                      : `Llevas ${selSauces.length} de ${DELIVERY_BURGER_SAUCE_LIMIT} salsas.`}
                  </p>
                )}
                {!limitedSauces && <button
                  type="button"
                  onClick={() => setSelSauces(selSauces.length === SAUCES.length ? [] : [...SAUCES])}
                  aria-pressed={selSauces.length === SAUCES.length}
                  className="mb-2 cursor-pointer rounded-full px-4 py-1.5 text-xs font-bold transition-colors"
                  style={{ border: `1.5px solid ${C.mustard}`, background: selSauces.length === SAUCES.length ? C.mustard : "transparent", color: selSauces.length === SAUCES.length ? "#fff" : C.mustard }}
                >
                  {selSauces.length === SAUCES.length ? "Quitar todas" : "Elegir todas las salsas"}
                </button>}
                <div role="group" aria-label="Salsas" className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
                  {SAUCES.map((s) => {
                    const on = selSauces.includes(s)
                    const icon = SAUCE_ICONS.get(normalizeName(s).replace(/^salsa (?!de la casa$)(?:de )?/, ""))
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => toggleSauce(s)}
                        aria-pressed={on}
                        aria-disabled={!on && sauceLimitReached}
                        className="flex min-w-0 cursor-pointer items-center gap-2 rounded-full py-2 pl-2.5 pr-3 text-left text-sm font-semibold transition-all duration-150 hover:-translate-y-px active:scale-95"
                        style={{
                          // With 4 picked the rest look off (a tap explains why)
                          opacity: !on && sauceLimitReached ? 0.45 : 1,
                          border: `1.5px solid ${on ? C.mustard : BORDER}`,
                          background: on ? C.mustard : SOFT,
                          color: on ? "#fff" : TEXT,
                          boxShadow: on ? `0 4px 10px -4px ${C.mustard}` : "none",
                        }}
                      >
                        <span aria-hidden="true" className="relative size-7 shrink-0">
                          <span
                            className="block size-full rounded-full bg-no-repeat"
                            style={{
                              backgroundImage: `url("${sauceBowls}")`,
                              backgroundSize: "412.5% 394.6%",
                              backgroundPosition: icon?.position ?? "9% 50%",
                              filter: icon?.filter,
                            }}
                          />
                          {(icon?.herbs || icon?.tint) && (
                            <span
                              className="absolute inset-[18%] rounded-full"
                              style={{
                                backgroundColor: icon.tint,
                                backgroundImage: !icon.herbs ? undefined : icon.tint
                                  ? "radial-gradient(circle at 22% 33%, #65745199 0.65px, transparent 1px), radial-gradient(circle at 62% 68%, #76836288 0.55px, transparent 0.9px), radial-gradient(circle at 35% 77%, #53654899 0.55px, transparent 0.85px)"
                                  : "radial-gradient(circle at 22% 33%, #52722A 0.7px, transparent 1px), radial-gradient(circle at 62% 68%, #648737 0.6px, transparent 0.9px), radial-gradient(circle at 35% 77%, #395B22 0.55px, transparent 0.85px)",
                                backgroundSize: "8px 9px, 7px 10px, 11px 7px",
                              }}
                            />
                          )}
                          {icon?.parsley && (
                            <span
                              className="absolute left-[30%] top-[30%] size-[40%] bg-[#315D24]"
                              style={{ clipPath: "polygon(47% 96%, 49% 63%, 18% 71%, 5% 55%, 21% 51%, 9% 40%, 32% 40%, 44% 52%, 28% 22%, 34% 10%, 47% 24%, 48% 0%, 61% 13%, 61% 43%, 76% 23%, 91% 26%, 82% 38%, 98% 37%, 86% 57%, 57% 64%, 53% 96%)" }}
                            />
                          )}
                          {on && (
                            <span className="absolute -bottom-0.5 -right-0.5 flex size-3.5 items-center justify-center rounded-full bg-white text-[10px] font-bold" style={{ color: C.mustard }}>✓</span>
                          )}
                        </span>
                        <span className="min-w-0 truncate first-letter:uppercase" title={s}>{s}</span>
                      </button>
                    )
                  })}
                </div>
              </Section>
            )}

            {!isMenuExtra && (
              <Section id="sec-additions" icon={<span aria-hidden="true" className="block size-6" style={{ backgroundColor: openSecs.has("sec-additions") ? "#FDE047" : "#AE8000", mask: `url("${additionSectionIcon}") center / contain no-repeat` }} />} title="Adiciones" hint={availableAdditions.length ? `${availableAdditions.length} opciones · desde +${fmt(Math.min(...availableAdditions.map((a) => a.price)))}` : "Agrégale lo que quieras"} summary={additionsCount ? `${additionsCount} ${additionsCount === 1 ? "adición" : "adiciones"} · +${fmt(addTotal)}` : undefined} count={additionsCount ? `${additionsCount}` : undefined}>
                <div className="grid grid-cols-1 gap-1.5 min-[420px]:grid-cols-2 xl:grid-cols-3">
                  {availableAdditions.map((a) => {
                    const q = addQtys[a.name] || 0
                    const soldOut = a.stock != null && a.stock <= 0
                    const off = !!a.inactive
                    const photo = ADDITION_PHOTOS.get(normalizeName(a.name))
                    return (
                      <div
                        key={a.name}
                        aria-disabled={off || undefined}
                        className="flex min-w-0 items-center justify-between gap-2 rounded-xl py-1.5 pl-3 pr-1.5 transition-colors"
                        style={{ border: `1.5px solid ${q && !off ? C.mustard : BORDER}`, background: q && !off ? `${C.mustard}12` : SOFT, opacity: off ? 0.45 : soldOut ? 0.6 : 1, filter: off ? "grayscale(1)" : undefined }}
                      >
                        <div className="flex min-w-0 flex-1 flex-col">
                          {/* Tap the name: its picture and description in a small window */}
                          <button
                            type="button"
                            onClick={() => setInfoAddition(a.name)}
                            aria-label={`Ver foto y descripción de ${a.name}`}
                            className="cursor-pointer text-left text-sm font-semibold leading-tight underline-offset-2 hover:underline"
                            style={{ color: TEXT }}
                          >
                            {photo ? <img src={photo} alt="" className="mb-1 block size-16 max-w-full rounded-lg bg-white object-contain" /> : (
                              <AdditionIcon name={a.name} className="mr-1 inline-block size-4 align-text-bottom text-[#AE8000]" />
                            )}
                            {a.name}
                          </button>
                          <span className="text-xs leading-tight" style={{ color: MUTED }}>
                            {additionDescription(a.name)}
                          </span>
                          <span className="text-xs font-bold leading-tight" style={{ color: C.mustard }}>
                            +{fmt(a.price)}
                            {off ? (
                              <span className="font-semibold" style={{ color: MUTED }}> · no disponible</span>
                            ) : soldOut ? (
                              <span className="font-semibold" style={{ color: MUTED }}> · agotada</span>
                            ) : a.stock != null && a.stock <= 10 && (
                              <span className="font-semibold" style={{ color: MUTED }}> · quedan {a.stock}</span>
                            )}
                          </span>
                        </div>
                        <QtyStepper value={q} onChange={(n) => setAdd(a.name, off ? Math.min(n, q) : n)} max={off ? 0 : addMax(a)} disabledPlus={soldOut || off} onLimit={a.stock == null || off ? undefined : () => showStockLimit(a, "adición")} label={a.name} color={C.mustard} text={TEXT} />
                      </div>
                    )
                  })}
                </div>
              </Section>
            )}

            {!isMenuExtra && (
              <Section id="sec-drinks" wide title="Bebidas" hint={BEVERAGES.length && sizesInStock.length ? `${BEVERAGES.length} sabores · desde ${fmt(Math.min(...sizesInStock.map((z) => z.price)))}` : "Acompaña tu pedido con una bebida fría"} summary={selectedBeverageCount ? `${selectedBeverageCount} ${selectedBeverageCount === 1 ? "bebida" : "bebidas"} · +${fmt(beverageTotal)}` : undefined} count={selectedBeverageCount ? `${selectedBeverageCount}` : undefined}>
                {otherDrinks.length > 0 && (
                  <div className="mb-3 grid gap-2 sm:grid-cols-2">
                    {otherDrinks.map((drink) => (
                      <div key={drink.id} className="flex min-w-0 items-center gap-2 rounded-xl p-2" style={{ background: SOFT }}>
                        {drink.img && <img src={drink.img} alt="" className="h-11 w-11 shrink-0 rounded-lg object-contain" loading="lazy" />}
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold" style={{ color: TEXT }}>{drink.name}</div>
                          {drink.desc && <div className="line-clamp-2 text-xs" style={{ color: MUTED }}>{drink.desc}</div>}
                          <span className="text-xs font-bold" style={{ color: C.mustard }}>+{fmt(drink.price)}{drink.soldOut && " · Agotado"}</span>
                          {isHitDrink(drink.name) && !drink.soldOut && renderHitFlavor()}
                        </div>
                        <QtyStepper value={Math.min(addQtys[drink.name] || 0, addMax(drink))} onChange={(n) => setAdd(drink.name, n)} max={addMax(drink)} disabledPlus={drink.soldOut} onLimit={drink.stock == null ? undefined : () => showStockLimit(drink, "bebida")} label={drink.name} color={C.mustard} text={TEXT} />
                      </div>
                    ))}
                  </div>
                )}
                {!BEVERAGES.length || !sizesInStock.length ? (
                  !otherDrinks.length &&
                  <p className="rounded-2xl px-3 py-4 text-center text-sm" style={{ background: SOFT, color: MUTED }}>
                    Por ahora no hay bebidas disponibles.
                  </p>
                ) : (
                  <>
                    <div role="radiogroup" aria-label="Tamaño de gaseosa" className="mb-2.5 flex flex-wrap gap-1.5">
                      {sizesInStock.map((size) => {
                        const on = size.id === selectedBeverageSize.id
                        return (
                          <button
                            key={size.id}
                            type="button"
                            role="radio"
                            aria-checked={on}
                            onClick={() => setBeverageSize(size.id)}
                            className="flex cursor-pointer items-baseline gap-1.5 rounded-full px-3.5 py-1.5 transition-colors"
                            style={{ background: on ? C.mustard : SOFT, border: `1.5px solid ${on ? C.mustard : BORDER}`, color: on ? "#fff" : TEXT }}
                          >
                            <span className="text-sm font-bold">{size.label}</span>
                            <span className="text-xs font-semibold" style={{ opacity: on ? 0.9 : 0.6 }}>{fmt(size.price)}</span>
                          </button>
                        )
                      })}
                    </div>
                    <div className="grid grid-cols-1 gap-1.5 min-[420px]:grid-cols-2 xl:grid-cols-3">
                      {BEVERAGES.map((flavor) => {
                        const size = selectedBeverageSize
                        const key = `Gaseosa ${flavor} ${size.id}`
                        const quantity = addQtys[key] || 0
                        const info = sodaInfo(flavor, size.label)
                        if (SODA_INFO.size && (!info || info.agotada)) return null // sin stock: no se muestra
                        const soldOut = !!info?.agotada
                        const price = sodaPrice(flavor, size)
                        return (
                          <div
                            key={flavor}
                            className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 gap-y-1 rounded-xl p-2 transition-colors"
                            style={{ border: `1.5px solid ${quantity > 0 ? C.mustard : BORDER}`, background: quantity > 0 ? `${C.mustard}12` : SOFT, opacity: soldOut ? 0.55 : 1 }}
                          >
                            <button
                              type="button"
                              onClick={() => setZoomBeverage(flavor)}
                              aria-label={`Ver ${beverageLabel(flavor)} ${size.label} más grande`}
                              className="flex h-11 w-8 flex-shrink-0 cursor-zoom-in items-center justify-center overflow-hidden rounded-lg"
                              style={{ background: "#fff" }}
                            >
                              <BeverageArt flavor={flavor} size={size.label} />
                            </button>
                            <div className="flex min-w-0 flex-col">
                              <span className="text-sm font-semibold leading-tight [overflow-wrap:anywhere]" style={{ color: TEXT }}>{beverageLabel(flavor)}</span>
                              <span className="text-xs font-bold leading-tight" style={{ color: soldOut ? C.red : C.mustard }}>
                                {soldOut ? "Agotada" : fmt(price)}
                                {!soldOut && info?.stock != null && info.stock <= 10 && (
                                  <span className="font-semibold" style={{ color: MUTED }}> · quedan {info.stock}</span>
                                )}
                              </span>
                            </div>
                            <div className="col-span-2 justify-self-end">
                            <QtyStepper
                              value={quantity}
                              onChange={(n) => setAdd(key, soldOut ? Math.min(n, quantity) : n)}
                              label={`gaseosa ${flavor} ${size.label}`}
                              color={C.mustard}
                              text={TEXT}
                              disabledPlus={soldOut}
                              // Each unit of the line carries these sodas: never more in total than the stock
                              max={addMax(sodaExtra(flavor, size))}
                              onLimit={info?.stock == null ? undefined : () => showStockLimit(sodaExtra(flavor, size), "bebida")}
                            />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </>
                )}
              </Section>
            )}
            {/* What the line carries so far, before adding it */}
            <div className="px-5 py-5 sm:px-6" style={{ borderTop: `1px solid ${BORDER}`, background: dark ? "rgba(255,255,255,0.02)" : `${C.mustard}0A` }}>
              <div className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: C.mustard }}>Tu pedido</div>
              <div className="space-y-1.5 text-sm" style={{ color: TEXT }}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 truncate font-semibold">{qty} × {orderProduct.name}</span>
                  <span className="font-price tabular-nums">{fmt(orderProduct.price * qty)}</span>
                </div>
                {selSauces.length > 0 && (
                  <div className="flex items-baseline justify-between gap-3" style={{ color: MUTED }}>
                    <span className="min-w-0 truncate">Salsas: {selSauces.join(", ")}</span>
                    <span>Gratis</span>
                  </div>
                )}
                {hasFriesCombo && (
                  <div className="flex items-baseline justify-between gap-3" style={{ color: MUTED }}>
                    <span>{qty} × {FRIES_COMBO.name}</span>
                    <span className="tabular-nums">+{fmt(friesComboTotal * qty)}</span>
                  </div>
                )}
                {additionsCount > 0 && (
                  <div className="flex items-baseline justify-between gap-3" style={{ color: MUTED }}>
                    <span>{additionsCount} {additionsCount === 1 ? "adición" : "adiciones"}</span>
                    <span className="tabular-nums">+{fmt(addTotal * qty)}</span>
                  </div>
                )}
                {selectedBeverageCount > 0 && (
                  <div className="flex items-baseline justify-between gap-3" style={{ color: MUTED }}>
                    <span>{selectedBeverageCount} {selectedBeverageCount === 1 ? "bebida" : "bebidas"}</span>
                    <span className="tabular-nums">+{fmt(beverageTotal * qty)}</span>
                  </div>
                )}
                <div className="mt-2 flex items-baseline justify-between gap-3 border-t pt-2.5" style={{ borderColor: `${C.mustard}33` }}>
                  <span className="font-bold">Total</span>
                  <span className="font-price text-lg font-black tabular-nums" style={{ color: C.mustard }}>{fmt(total)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Phone: quantity, «Agregar» and «Finalizar compra» in a bar always in view (on a computer they sit under the product) */}
      <div className="flex-shrink-0 md:hidden" style={{ background: CARD, borderTop: `1px solid ${BORDER}`, boxShadow: "0 -10px 30px -20px rgba(25,21,18,0.5)" }}>
        <div className="px-4 py-2.5">{actions}</div>
      </div>

      {infoAddition && (() => {
        const a = availableAdditions.find((x) => x.name === infoAddition)
        if (!a) return null
        const extra = MENU_EXTRAS.find((x) => normalizeName(x.name) === normalizeName(a.name))
        const photo = ADDITION_PHOTOS.get(normalizeName(a.name))
        const q = addQtys[a.name] || 0
        const soldOut = a.stock != null && a.stock <= 0
        return (
          <div
            className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto p-4"
            style={{ background: "rgba(0,0,0,0.75)" }}
            onClick={(event) => { if (event.target === event.currentTarget) setInfoAddition(null) }}
            role="dialog"
            aria-modal="true"
            aria-label={a.name}
          >
            <div className="w-full max-w-[min(384px,60dvh)] text-white">
              <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-2xl bg-white">
                {photo || extra?.img ? (
                  <img src={photo || extra?.img} alt={a.name} className="h-full w-full object-contain" />
                ) : (
                  <AdditionIcon name={a.name} className="size-16 text-[#AE8000]" />
                )}
                <button
                  type="button"
                  onClick={() => setInfoAddition(null)}
                  aria-label="Cerrar"
                  className="absolute right-3 top-3 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full"
                  style={{ background: "rgba(255,255,255,0.92)", color: "#1A1714" }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
                </button>
              </div>
              <div className="pt-4">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-lg font-bold leading-tight">{a.name}</h3>
                  <span className="flex-shrink-0 text-base font-bold text-[#FDE047]">+{fmt(a.price)}</span>
                </div>
                <p className="mt-1.5 text-sm text-white/80">{additionDescription(a.name)}</p>
                {a.inactive ? (
                  <p className="mt-2 text-xs font-semibold text-white/80">No disponible por ahora</p>
                ) : soldOut ? (
                  <p className="mt-2 text-xs font-semibold text-red-200">Agotada por ahora</p>
                ) : a.stock != null && a.stock <= 10 ? (
                  <p className="mt-2 text-xs font-semibold text-white/80">Quedan {a.stock}</p>
                ) : null}
                <div className="mt-4 flex items-center justify-between gap-3">
                  <QtyStepper value={q} onChange={(n) => setAdd(a.name, a.inactive ? Math.min(n, q) : n)} max={a.inactive ? 0 : addMax(a)} disabledPlus={soldOut || !!a.inactive} onLimit={a.stock == null || a.inactive ? undefined : () => showStockLimit(a, "adición")} label={a.name} color="#FDE047" text="#fff" />
                  <button
                    type="button"
                    onClick={() => setInfoAddition(null)}
                    className="cursor-pointer rounded-full px-5 py-2 text-sm font-bold"
                    style={{ background: C.mustard, color: "#fff" }}
                  >
                    Listo
                  </button>
                </div>
              </div>
            </div>
          </div>
        )
      })()}
      {zoomBeverage && (
        <div
          className="fixed inset-0 z-[80] flex cursor-zoom-out items-center justify-center p-6"
          style={{ background: "rgba(0,0,0,0.75)" }}
          onClick={() => setZoomBeverage(null)}
          role="dialog"
          aria-label={beverageLabel(zoomBeverage)}
        >
          <div className="flex flex-col items-center gap-3">
            <div className="flex h-[min(60vh,420px)] w-[min(70vw,300px)] items-center justify-center overflow-hidden rounded-2xl p-4" style={{ background: "#fff" }}>
              <BeverageArt flavor={zoomBeverage} size={selectedBeverageSize.label} />
            </div>
            <span className="text-base font-bold text-white">{beverageLabel(zoomBeverage)} · {selectedBeverageSize.label}</span>
            <span className="max-w-xs text-center text-[10px] text-white/60">Imagen de referencia del producto</span>
            <span className="text-xs text-white/70">Toca para volver</span>
          </div>
        </div>
      )}
    </div>
  )
}

// A copy of the product photo flies (shrinking) from the window to the cart button in the header
function flyToCart(img: HTMLImageElement | null | undefined, target: HTMLElement) {
  if (!img) return
  const from = img.getBoundingClientRect()
  const to = target.getBoundingClientRect()
  const size = Math.min(from.width, from.height, 140)
  const ghost = img.cloneNode() as HTMLImageElement
  Object.assign(ghost.style, {
    position: "fixed",
    left: `${from.left + from.width / 2 - size / 2}px`,
    top: `${from.top + from.height / 2 - size / 2}px`,
    width: `${size}px`,
    height: `${size}px`,
    objectFit: "cover",
    borderRadius: "50%",
    zIndex: "1000",
    pointerEvents: "none",
    boxShadow: "0 8px 24px rgba(0,0,0,0.3)",
  })
  document.body.appendChild(ghost)
  const dx = to.left + to.width / 2 - (from.left + from.width / 2)
  const dy = to.top + to.height / 2 - (from.top + from.height / 2)
  ghost
    .animate(
      [
        { transform: "translate(0, 0) scale(1)", opacity: 1 },
        { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 60}px) scale(0.55)`, opacity: 1, offset: 0.5 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.12)`, opacity: 0.4 },
      ],
      { duration: 600, easing: "cubic-bezier(0.5, 0, 0.6, 1)" },
    )
    .finished.finally(() => ghost.remove())
}
