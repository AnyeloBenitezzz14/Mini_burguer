import { allMenuProducts } from "@/features/menu/data/products"
import { normalizeName } from "@/shared/utils/format"
import type { CartItem, DeliveryInfo } from "@/shared/types"

export const CHECKOUT_DRAFT_KEY = "checkout-draft"
export const DELIVERY_BURGER_SAUCE_LIMIT = 4

export function savedDeliveryMethod(): DeliveryInfo["tipoEntrega"] {
  try {
    const method = JSON.parse(sessionStorage.getItem(CHECKOUT_DRAFT_KEY) || "{}")?.deliveryMethod
    if (method === "local" || method === "recoger") return method
  } catch {
    // A malformed draft uses the checkout's default.
  }
  return "domicilio"
}

export const burgerOverSauceLimit = (cart: CartItem[]) =>
  cart.find((item) => item.qty > 0 && (item.sauces?.length ?? 0) > DELIVERY_BURGER_SAUCE_LIMIT &&
    allMenuProducts().some((product) => product.cat === "hamburguesas" &&
      (product.id === item.productId || normalizeName(product.name) === normalizeName(item.name))))

// Adds an item to the cart; if the same product with the same sauces and additions is
// already there, only its quantity goes up
export function addCartItem(items: CartItem[], item: CartItem): CartItem[] {
  const key = (i: CartItem) =>
    JSON.stringify([
      i.productId ?? i.name,
      [...(i.sauces ?? [])].sort(),
      [...(i.additions ?? [])].map((a) => `${a.name}x${a.qty}`).sort(),
      i.note?.trim() ?? "",
      [...(i.without ?? [])].sort(),
    ])
  const same = items.find((i) => key(i) === key(item))
  return same ? items.map((i) => (i === same ? { ...i, qty: i.qty + item.qty } : i)) : [...items, item]
}

// The cart is saved in the browser, where anyone can edit it from the console: only well-formed lines come back
// (a cart saved as {"x":1} or with null lines used to leave the whole page blank on every reload)
const texts = (v: unknown) => (Array.isArray(v) ? v.filter((s): s is string => typeof s === "string") : undefined)
const amount = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null)
export const cleanCart = (value: unknown): CartItem[] =>
  (Array.isArray(value) ? value : []).flatMap((raw) => {
    if (!raw || typeof raw !== "object") return []
    const i = raw as Record<string, unknown>
    const price = amount(i.price)
    const qty = amount(i.qty)
    if (typeof i.name !== "string" || !i.name.trim() || price === null || qty === null || !Number.isInteger(qty)) return []
    const additions = Array.isArray(i.additions)
      ? i.additions.flatMap((a) => {
          const add = (a ?? {}) as Record<string, unknown>
          const [p, q] = [amount(add.price), amount(add.qty)]
          return typeof add.name === "string" && p !== null && q !== null ? [{ name: add.name, qty: q, price: p }] : []
        })
      : undefined
    return [{
      id: amount(i.id) ?? Date.now() + Math.random(),
      ...(amount(i.productId) !== null ? { productId: i.productId as number } : {}),
      name: i.name,
      ...(typeof i.description === "string" ? { description: i.description } : {}),
      price,
      qty,
      img: typeof i.img === "string" ? i.img : "",
      ...(texts(i.sauces) ? { sauces: texts(i.sauces) } : {}),
      ...(typeof i.note === "string" ? { note: i.note } : {}),
      ...(texts(i.without) ? { without: texts(i.without) } : {}),
      ...(additions ? { additions } : {}),
    }]
  })

export const itemTotal = (i: CartItem) =>
  (i.price + (i.additions?.reduce((a, b) => a + b.qty * b.price, 0) ?? 0)) *
  i.qty

export const cartTotal = (items: CartItem[]) =>
  items.reduce((s, i) => s + itemTotal(i), 0)

export const activeCartItemsFirst = (items: CartItem[]) => [
  ...items.filter((item) => item.qty > 0),
  ...items.filter((item) => item.qty === 0),
]

// Kitchen note of a line: «Sin lechuga, cebolla · <comentario>». The ingredients left out travel inside the note
export const kitchenNote = (without: string[] = [], note = "") =>
  [without.length ? `Sin ${without.join(", ").toLowerCase()}` : "", note.trim()].filter(Boolean).join(" · ").slice(0, 200)
// …and are read back from it, so production doesn't take them out of the stock
export const withoutInNote = (note = "") =>
  /^Sin ([^·]+)/.exec(note.trim())?.[1].split(",").map((s) => s.trim().toLowerCase()).filter(Boolean) ?? []
