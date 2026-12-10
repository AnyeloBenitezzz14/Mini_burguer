import hitMoraImg from "@/imports/bebidas/hit-mora.jpg"
import { FRIES_COMBO } from "@/features/menu/data/additions"
import arepaMixtaImg from "@/imports/arepa-mixta.png"
import arepaSencillaImg from "@/imports/arepa-sencilla.png"
import arepaEspecialImg from "@/imports/arepa-especial.png"
import arepaDesmechadaImg from "@/imports/arepa-desmechada.png"
import pataconMixtoImg from "@/imports/patacon-mixto.png"
import pataconRancheroImg from "@/imports/patacon-ranchero.png"
import chuzoDeCerdoImg from "@/imports/chuzo-de-cerdo.png"
import chuzoDePolloImg from "@/imports/chuzo-de-pollo.png"
import superPerroImg from "@/imports/super-perro.png"
import specialSalchipapaImg from "@/imports/salchipapas especial.png"
import simpleSalchipapaImg from "@/imports/salchipapa-sencilla.png"
import specialGourmetImg from "@/imports/especial gourmet.png"
import personalGourmetImg from "@/imports/gourmet-personal.png"
import superGourmetImg from "@/imports/super gourmet.jpg"
import megaTraditionalImg from "@/imports/megatradicional.jpg"
import granPerroImg from "@/imports/perro.jpg"
import mediumHotDogImg from "@/imports/perro-mediano.png"
import granPerraImg from "@/imports/gran-perra.png"
import perraPequenaImg from "@/imports/perra-pequena.png"
import superPerraImg from "@/imports/perra.jpg"
import { ADDITIONS, BEVERAGES, BEVERAGE_ORDER, BEVERAGE_SIZES, EXTRA_CATS, GOURMET_AREPA, MEGA_TRADITIONAL_NAME, MENU_CAT_ID, MENU_EXTRAS, MENU_PRODUCT_DESCRIPTIONS, MIXED_STUFFED_AREPA, PERRA_DETAILS, PERSONAL_GOURMET_NAME, PRODUCTS, SALCHIPAPA_DETAILS, SAUCES, SODA_INFO, SODA_RE, allMenuProducts, beverageImage, currentCategory, burgerDetails, burgerMenuKey, hotDogDetails, isHitDrink, isMegaGourmetWithToppings, isRedSauce, sizeMl } from "@/features/menu/data/products"
import { kitchenNote } from "@/features/checkout/utils/cart"
import { api, imageUrl } from "@/shared/services/api"
import type { CartItem, CatalogItem } from "@/shared/types"
import { fmt, normalizeName } from "@/shared/utils/format"

const localProductImages = new Map([
  ["super perro", superPerroImg],
  ["salchipapa especial", specialSalchipapaImg],
  ["salchipapa sencilla", simpleSalchipapaImg],
  ["salchipapa gourmet personal", personalGourmetImg],
  ["especial gourmet personal", personalGourmetImg],
  ["salchipapa especial gourmet personal", personalGourmetImg],
  ["especial gourmet", personalGourmetImg],
  ["salchipapa especial gourmet", personalGourmetImg],
  ["salchipapa super gourmet", superGourmetImg],
  ["salchipapa mega gourmet", specialGourmetImg],
  ["mega gourmet", specialGourmetImg],
  ["salchipapa mega", megaTraditionalImg],
  ["salchipapa mega tradicional", megaTraditionalImg],
  ["mega tradicional", megaTraditionalImg],
  ["gran perro", granPerroImg],
  ["perro mediano", mediumHotDogImg],
  ["gran perra", granPerraImg],
  ["perra pequena", perraPequenaImg],
  ["super perra", superPerraImg],
  ["arepa sencilla", arepaSencillaImg],
  ["arepa especial", arepaEspecialImg],
  ["arepa desmechada", arepaDesmechadaImg],
  ["patacon mixto", pataconMixtoImg],
  ["patacon ranchero", pataconRancheroImg],
  ["chuzo de cerdo", chuzoDeCerdoImg],
  ["chuzo de pollo", chuzoDePolloImg],
])

const retiredArepas = /^(?:arepa )?rellena (?:pollo\s*\/\s*res|q\s*\+\s*tocineta)$/
const retiredHotDogs = new Set([
  "gran perro sencillo",
  "perro mediano q o t",
  "mini perro q y t",
  "mini perro tocineta",
  "mini perro queso",
  "perro cebolludo",
  "mini perrito",
])

const catalogNamesByProductId = new Map<number, string>()
const menuAdditions = [...ADDITIONS]
const catalogNamesByAddition = new Map<string, string>()
const additionKey = (name: string) => normalizeName(name).replace(/^huevo$/, "1 huevo")
const currentCartExtra = (name: string) => {
  const key = additionKey(name)
  return [...ADDITIONS, FRIES_COMBO].find((addition) => additionKey(addition.name) === key) ??
    MENU_EXTRAS.find((product) => product.cat === "bebidas" && normalizeName(product.name) === key)
}

export const cartExtraUnavailable = (name: string) => {
  if (!menuLoaded) return false
  const extra = currentCartExtra(name)
  return !extra || ("stock" in extra && extra.stock === 0) || ("soldOut" in extra && !!extra.soldOut) ||
    ("inactive" in extra && !!extra.inactive) || (extra === FRIES_COMBO && !FRIES_COMBO.available)
}

export const orderAdditionName = (name: string) =>
  catalogNamesByAddition.get(additionKey(name)) ?? name

// The cart as the backend reads an order's items (creating it, or checking its stock before paying)
export const cartOrderItems = (cart: CartItem[]) =>
  cart
    .filter((item) => item.qty > 0)
    .map((item) => ({
      producto: orderProductName(item),
      cantidad: item.qty,
      salsas: item.sauces || [],
      // The kitchen reads what to leave out and the comment in the same note
      ...((n) => (n ? { nota: n } : {}))(kitchenNote(item.without, item.note)),
      adiciones: (item.additions || []).map((a) => ({ nombre: orderAdditionName(a.name), cantidad: a.qty })),
    }))

const menuBurgers = PRODUCTS.filter((product) => product.cat === "hamburguesas")
const isBurgerCategory = (item: CatalogItem) => normalizeName(item.categoria) === "hamburguesas"
const salchipapaMenuNames = new Map([
  ["mega tradicional", MEGA_TRADITIONAL_NAME],
  ["mega gourmet", "Salchipapa Mega Gourmet"],
  ["especial gourmet", PERSONAL_GOURMET_NAME],
])

export const orderProductName = ({ name, productId }: Pick<CartItem, "name" | "productId">) =>
  (productId !== undefined ? catalogNamesByProductId.get(productId) : undefined) ?? name

// shortcut: replaces the menu arrays in place so every screen reading them shows the backend data;
// move them into state/context when the admin panel edits them live.
let menuLoaded = false

export async function loadMenu() {
  const items = await api<CatalogItem[]>("/catalogo")
  const activeItems = items
    .map((item) => ({ ...item, categoria: currentCategory(item.categoria) }))
    .filter(
      (item) => !["INACTIVO", "INACTIVA", "ANULADO", "ANULADA"].includes(String(item.estado ?? "").trim().toUpperCase()),
    )
    .filter((item) => !retiredArepas.test(normalizeName(item.nombre)))
    .filter((item) => item.categoria !== "Salsas" || !isRedSauce(item.nombre))
    .filter((item) => !retiredHotDogs.has(normalizeName(item.nombre)))
  const inCat = (cat: string) => activeItems.filter((p) => p.categoria === cat)
  SAUCES.splice(0, SAUCES.length, ...inCat("Salsas").map((p) => p.nombre))
  const rank = (f: string) => (BEVERAGE_ORDER.indexOf(f) + 1 || 99)
  // Each soda is a product of «Bebidas» named "Gaseosa <sabor> (<tamaño>)": flavours, sizes, prices and photos come from them
  // (other drinks there, without that name, aren't offered as sodas)
  const sodaProducts = inCat("Bebidas").flatMap((p) => {
    const m = SODA_RE.exec(p.nombre.trim())
    return m ? [{ name: p.nombre, flavor: m[1], size: m[2], price: p.precio, img: p.imagenes[0] ? imageUrl(p.imagenes[0]) : "" }] : []
  })
  // Bought sodas with no stock left (an older backend without this route sells them all)
  const sodaStock = await api<{ nombre: string; agotada: boolean; stock?: number }[]>("/catalogo/gaseosas").catch(() => [])
  const soldOut = new Set(sodaStock.filter((g) => g.agotada).map((g) => normalizeName(g.nombre)))
  const stockOf = new Map(sodaStock.map((g) => [normalizeName(g.nombre), g.stock]))
  // The route also brings the additions' stock (they are bought in Compras like the sodas)
  const catalogAdditions = inCat("Adiciones")
  catalogNamesByAddition.clear()
  const combo = catalogAdditions.find((item) => normalizeName(item.nombre) === normalizeName(FRIES_COMBO.name))
  Object.assign(FRIES_COMBO, combo
    ? { price: combo.precio, desc: combo.descripcion || FRIES_COMBO.desc, stock: stockOf.get(normalizeName(combo.nombre)), available: true, inactive: false }
    : { available: !items.length, inactive: !!items.length })
  // The catalog only brings what's active: an addition missing from it (deactivated in the panel) shows greyed out
  ADDITIONS.splice(0, ADDITIONS.length, ...menuAdditions.flatMap((addition) => {
    const key = additionKey(addition.name)
    const record = catalogAdditions.find((item) => additionKey(item.nombre) === key)
    if (!record) return [items.length ? { ...addition, inactive: true } : addition]
    catalogNamesByAddition.set(key, record.nombre)
    return [{ ...addition, stock: stockOf.get(normalizeName(record.nombre)) }]
  }))
  SODA_INFO.clear()
  if (sodaProducts.length) {
    sodaProducts.forEach((s) =>
      SODA_INFO.set(normalizeName(`Gaseosa ${s.flavor} (${s.size})`), { precio: s.price, img: s.img, agotada: soldOut.has(normalizeName(s.name)), stock: stockOf.get(normalizeName(s.name)) }),
    )
    BEVERAGES.splice(0, BEVERAGES.length, ...[...new Set(sodaProducts.map((s) => s.flavor))].sort((a, b) => rank(a) - rank(b)))
    // Size buttons from small to big, each showing its cheapest soda
    const sizes = [...new Set(sodaProducts.map((s) => s.size))].sort((a, b) => sizeMl(a) - sizeMl(b))
    BEVERAGE_SIZES.splice(
      0,
      BEVERAGE_SIZES.length,
      ...sizes.map((size) => ({ id: size, label: size, price: Math.min(...sodaProducts.filter((s) => s.size === size).map((s) => s.price)) })),
    )
  } else {
    // No sodas for sale: the Bebidas tab says so
    BEVERAGES.splice(0, BEVERAGES.length)
  }
  MENU_EXTRAS.splice(
    0,
    MENU_EXTRAS.length,
    ...activeItems
      .filter((item) => ["Adiciones", "Salsas", "Bebidas"].includes(item.categoria))
      .map((item) => {
        const soda = item.categoria === "Bebidas" ? SODA_RE.exec(item.nombre.trim()) : null
        return {
          id: item.id,
          name: item.nombre,
          desc: item.descripcion || "",
          price: item.precio,
          priceStr: fmt(item.precio),
          img: imageUrl(item.imagenes[0]) || (soda ? beverageImage(soda[1], soda[2]) || "" : isHitDrink(item.nombre) ? hitMoraImg : ""),
          cat: normalizeName(item.categoria).replace(/\s+/g, "-"),
          badge: item.etiqueta || "",
          // Every drink is bought with its own stock (sodas, Hit, Mr. Tea...): with none left it isn't offered
          soldOut: item.categoria === "Bebidas" && soldOut.has(normalizeName(item.nombre)),
          stock: stockOf.get(normalizeName(item.nombre)),
        }
      }),
  )
  const mixedArepaNames = ["arepa rellena", normalizeName(MIXED_STUFFED_AREPA.name)]
  const gourmetArepaName = normalizeName(GOURMET_AREPA.name)
  const hasMixedArepa = activeItems.some((p) => mixedArepaNames.includes(normalizeName(p.nombre)))
  catalogNamesByProductId.clear()
  const catalogBurgers = activeItems.filter(isBurgerCategory)
  const burgers = menuBurgers.flatMap((product) => {
    const key = burgerMenuKey(product.name)
    const catalogProduct = catalogBurgers.find((item) => burgerMenuKey(item.nombre) === key)
    if (catalogProduct) {
      catalogNamesByProductId.set(catalogProduct.id, catalogProduct.nombre)
      return [{ ...product, id: catalogProduct.id, ingredients: catalogProduct.ingredientes ?? [] }]
    }
    // Not in the catalog (inactive, or no stock to make it): not offered. Only with no catalog at all the
    // built-in menu shows
    if (items.length) return []
    return [{ ...product, id: product.id > 0 ? -100 - product.id : product.id }]
  })
  PRODUCTS.splice(
    0,
    PRODUCTS.length,
    ...burgers,
    ...activeItems.filter((p) => !isBurgerCategory(p) && !EXTRA_CATS.includes(p.categoria)).map((p) => {
      const fallbackProduct =
        PRODUCTS.find((product) => product.id === p.id) ??
        PRODUCTS.find((product) => normalizeName(product.name) === normalizeName(p.nombre))
      const productName = normalizeName(p.nombre).replace(/^arepa burger (?=sencilla$|especial$)/, "arepa ")
      const isMixedStuffedArepa = mixedArepaNames.includes(productName) || (!hasMixedArepa && productName === gourmetArepaName)
      if (productName === gourmetArepaName && !isMixedStuffedArepa) {
        return { ...GOURMET_AREPA, id: p.id, ingredients: p.ingredientes ?? [] }
      }
      const description = MENU_PRODUCT_DESCRIPTIONS.get(productName)
      const localImage = isMixedStuffedArepa ? arepaMixtaImg : localProductImages.get(productName)
      const category = MENU_CAT_ID[currentCategory(p.categoria)] || p.categoria.toLowerCase()
      const salchipapaName = productName.replace(/^salchipapas? /, "")
        .replace(/^mega$/, "mega tradicional")
        .replace(/^mega gourmet tradicional$/, "mega gourmet")
        .replace(/^(?:especial )?gourmet personal$/, "especial gourmet")
        .replace(/^sencillas$/, "sencilla")
        .replace(/^especiales$/, "especial")
      const salchipapaKey = isMegaGourmetWithToppings({ name: p.nombre, cat: category })
        ? "mega gourmet con queso y tocineta"
        : salchipapaName
      const menuName = category === "salchipapas" ? salchipapaMenuNames.get(salchipapaKey) : undefined
      if (menuName) catalogNamesByProductId.set(p.id, p.nombre)
      return {
        id: p.id,
        name: menuName ?? p.nombre,
        desc: description ?? p.descripcion ?? "",
        price: p.precio,
        priceStr: fmt(p.precio),
        ...(isMixedStuffedArepa ? MIXED_STUFFED_AREPA : {}),
        img: localImage || (category === "salchipapas" && salchipapaKey === "mega gourmet" ? specialGourmetImg : "") || imageUrl(p.imagenes[0]) || fallbackProduct?.img || "",
        ...(category === "salchipapas" ? SALCHIPAPA_DETAILS[salchipapaKey as keyof typeof SALCHIPAPA_DETAILS] : undefined),
        ...(category === "perras" ? PERRA_DETAILS[productName as keyof typeof PERRA_DETAILS] : undefined),
        ...(category === "perros" ? hotDogDetails(p.nombre) : undefined),
        cat: category,
        badge: p.etiqueta || "",
        ingredients: p.ingredientes ?? [],
      }
    }),
  )
  if (!items.length && !PRODUCTS.some((p) => normalizeName(p.name) === gourmetArepaName)) {
    PRODUCTS.push(GOURMET_AREPA)
  }
  menuLoaded = true
}

// Without the backend's catalog nobody knows which products have their ingredients: the built-in list isn't shown
// (once a catalog arrived, the last one stays)
export function hideUnverifiedMenu() {
  if (menuLoaded) return
  PRODUCTS.splice(0, PRODUCTS.length)
  MENU_EXTRAS.splice(0, MENU_EXTRAS.length)
}

export const refreshCartProducts = (items: CartItem[]) => {
  const products = allMenuProducts()
  return items.flatMap((item) => {
    const product =
      products.find((candidate) => candidate.id === item.productId) ??
      products.find((candidate) => candidate.name === item.name) ??
      products.find((candidate) => candidate.name === `Hamburguesa ${item.name}`)
    if (!product) return []
    const topping = /^Adición: (Queso y tocineta|Queso|Tocineta)$/.exec(item.note ?? "")?.[1]
    const details = topping && (product.cat === "perros"
      ? hotDogDetails(product.name, topping)
      : product.cat === "hamburguesas" ? burgerDetails(product.name, topping) : undefined)
    return [{
      ...item,
      productId: product.id,
      name: product.name,
      description: details ? details.desc : product.desc,
      price: details ? details.price : product.price,
      img: product.img,
      additions: item.additions?.map((addition) => {
        const currentAddition = currentCartExtra(addition.name)
        return currentAddition ? { ...addition, name: currentAddition.name, price: currentAddition.price } : addition
      }),
    }]
  })
}
