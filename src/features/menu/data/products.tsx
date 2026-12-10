import traditionalBurgerImg from "@/imports/burguer tradicional.jpg"
import miniBurgerImg from "@/imports/hamburguesa mini.jpg"
import tunaBurgerImg from "@/imports/hamburguesa-atun.png"
import superMiniBurgerImg from "@/imports/burguer-super-mini.png"
import simpleBurgerImg from "@/imports/burguer-sencilla.png"
import doubleBurgerImg from "@/imports/burguer-doble.png"
import chickenBurgerImg from "@/imports/burguer-de-pollo.png"
import mixedBurgerImg from "@/imports/burguer-mixta.png"
import tripleBurgerImg from "@/imports/burguer-triple.png"
import arepaMixtaImg from "@/imports/arepa-mixta.png"
import newArepaGourmetImg from "@/imports/arepa-gourmet.png"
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
import type { Product } from "@/shared/types"
import { fmt, normalizeName } from "@/shared/utils/format"

export const isRedSauce = (name: string) => /^(?:salsa )?roja$/.test(normalizeName(name))

export const SAUCES = [
  "Salsa de la casa",
  "Tártara",
  "Chowy",
  "Ajo",
  "Rosada",
  "Piña",
  "Tomate",
  "Mostaza",
  "Mayonesa",
  "BBQ",
]

// `stock`: bought units left (loadMenu); undefined = not controlled
// inactive: desactivada en el panel; se ve en gris y no se puede elegir
export type MenuAddition = { name: string; price: number; stock?: number; inactive?: boolean }

export const ADDITIONS: MenuAddition[] = [
  { name: "Queso", price: 8000 },
  { name: "Tocineta", price: 8000 },
  { name: "Ensalada", price: 8000 },
  { name: "Carne", price: 8000 },
  { name: "Salchicha x3", price: 8000 },
  { name: "Cebolla", price: 8000 },
  { name: "1 Huevo", price: 900 },
]

export const BEVERAGES = ["Coca-Cola", "Colombiana", "Pepsi", "Manzana", "Uva", "Naranja"]

export const BEVERAGE_SIZES = [
  { id: "personal", label: "Personal", price: 3000 },
  { id: "1.5L", label: "1.5 L", price: 7000 },
  { id: "2.25L", label: "2.25 L", price: 9000 },
  { id: "3L", label: "3 L", price: 12000 },
]

// How each flavour is shown in the menu (the order line keeps the plain flavour, e.g. "Gaseosa Manzana (1.5 L)")
export const BEVERAGE_INFO: Record<string, { label: string; color: string }> = {
  "Coca-Cola": { label: "Coca-Cola", color: "#D7202C" },
  Colombiana: { label: "Colombiana Postobón", color: "#E39A27" },
  Pepsi: { label: "Pepsi", color: "#1E4FA0" },
  Manzana: { label: "Manzana Postobón", color: "#C8263A" },
  Uva: { label: "Uva Postobón", color: "#6B2C91" },
  Naranja: { label: "Naranja Postobón", color: "#F07C12" },
}

export const BEVERAGE_ORDER = ["Coca-Cola", "Colombiana", "Pepsi", "Manzana", "Uva", "Naranja"]

// The sodas for sale (normalized "Gaseosa <sabor> (<tamaño>)" → its product's price and photo, and whether it's
// sold out). Filled by loadMenu; empty = old data, every flavour × size sells at the size price
export const SODA_INFO = new Map<string, { precio: number; img: string; agotada: boolean; stock?: number }>()

export const sodaInfo = (flavor: string, sizeLabel: string) => SODA_INFO.get(normalizeName(`Gaseosa ${flavor} (${sizeLabel})`))

// What one soda costs in the store: its product's price (old data: its size's)
export const sodaPrice = (flavor: string, size: { label: string; price: number }) => sodaInfo(flavor, size.label)?.precio || size.price

// "Personal" / "1.5 L" / "400 ml" → millilitres, to order the size buttons
export const sizeMl = (label: string) => {
  const m = label.match(/(\d+(?:[.,]\d+)?)\s*(ml|l)\b/i)
  if (!m) return /personal/i.test(label) ? 400 : 99999
  return parseFloat(m[1].replace(",", ".")) * (m[2].toLowerCase() === "l" ? 1000 : 1)
}

export const beverageLabel = (flavor: string) => BEVERAGE_INFO[flavor]?.label ?? flavor

// Product photos per flavour and bottle size: src/imports/bebidas/<sabor>-<personal|1500|2500|3000>.jpg
// (a plain <sabor>.jpg still works as a single photo for every size)
export const BEVERAGE_IMAGES = import.meta.glob("/src/imports/bebidas/*.{png,jpg,jpeg,webp}", {
  eager: true,
  import: "default",
}) as Record<string, string>

export const BEVERAGE_PHOTO_SIZES = [
  { key: "personal", ml: 400 },
  { key: "1500", ml: 1500 },
  { key: "2500", ml: 2500 },
  { key: "3000", ml: 3000 },
]

// Size name from the admin ("Personal", "1.5 L", "2.5 L", "3 L", "400 ml"…) → closest bottle photo
export const beveragePhotoKey = (sizeLabel = "") => {
  const m = sizeLabel.match(/(\d+(?:[.,]\d+)?)\s*(ml|l)\b/i)
  if (/personal/i.test(sizeLabel) || !m) return "personal"
  const ml = parseFloat(m[1].replace(",", ".")) * (m[2].toLowerCase() === "l" ? 1000 : 1)
  return BEVERAGE_PHOTO_SIZES.reduce((a, b) => (Math.abs(b.ml - ml) < Math.abs(a.ml - ml) ? b : a)).key
}

export const beverageImage = (flavor: string, sizeLabel?: string) => {
  const slug = normalizeName(flavor).replace(/\s+/g, "-")
  const find = (name: string) =>
    Object.entries(BEVERAGE_IMAGES).find(([path]) => path.toLowerCase().includes(`/${name}.`))?.[1]
  return find(`${slug}-${beveragePhotoKey(sizeLabel)}`) ?? find(slug)
}

// ── Products ───────────────────────────────────────────────────────────────────
export const MENU_PRODUCT_DESCRIPTIONS = new Map([
  ["chuzo de pollo", "Pollo, ensalada, una porción de papas a la francesa y arepa con queso. Salsas a gusto."],
  ["chuzo de cerdo", "Cerdo, ensalada, una porción de papas a la francesa y arepa con queso. Salsas a gusto."],
  ["patacon mixto", "Pollo, cerdo, res, tocineta y queso. Salsas a gusto."],
  ["patacon ranchero", "Pollo, cerdo, res, salchicha ranchera y queso. Salsas a gusto."],
  ["arepa sencilla", "Arepa tela, queso, carne de hamburguesa, tocineta y salsas a gusto."],
  ["arepa especial", "Arepa, queso, carne de hamburguesa, tocineta, ensalada, ripio y salsas a gusto."],
  ["arepa desmechada", "Arepa tela, queso, carne desmechada mixta de pollo, res y cerdo, tocineta y salsas a gusto."],
])

export const MIXED_STUFFED_AREPA = {
  name: "Arepa MIXTA (rellena)",
  desc: "Arepa rellena de carne mixta desmechada de pollo, res y cerdo, con queso y tocineta. Salsas a gusto.",
  price: 18000,
  priceStr: "$18.000",
}

export const GOURMET_AREPA: Product = {
  id: -1,
  name: "Arepa Gourmet",
  desc: "Arepa tela, queso, trocitos de pollo, cerdo, jamón y maicitos. Salsas a gusto.",
  price: 18000,
  priceStr: "$18.000",
  img: newArepaGourmetImg,
  cat: "arepa-rellena",
  badge: "Gourmet",
}

export const MEGA_TRADITIONAL_NAME = "Salchipapa Mega"
export const PERSONAL_GOURMET_NAME = "Salchipapa Mega"

export const SALCHIPAPA_DETAILS = {
  "sencilla": { desc: "Papas, salchicha, 1 huevo de codorniz y 1 nugget de pollo.", price: 13000, priceStr: fmt(13000) },
  "especial": { desc: "Papas, salchicha, 2 huevos de codorniz, 1 nugget de pollo, queso y tocineta.", price: 16000, priceStr: fmt(16000) },
  "mega tradicional": { desc: "Papas, salchicha, 3 huevos de codorniz, 1 nugget de pollo, queso, tocineta y 1 carne de hamburguesa picada.", price: 20000, priceStr: fmt(20000) },
  "mega gourmet": { desc: "Papas, salchicha, 3 huevos de codorniz, trocitos de pollo, cerdo, jamón y maicitos. Queso o tocineta.", price: 23000, priceStr: fmt(23000) },
  "mega gourmet con queso y tocineta": { desc: "Papas, salchicha, 3 huevos de codorniz, trocitos de pollo, cerdo, jamón y maicitos, con queso y tocineta.", price: 27000, priceStr: fmt(27000) },
  "especial gourmet": { desc: "Tamaño personal. Papas, salchicha, 2 huevos de codorniz, trocitos de pollo, cerdo, jamón y maicitos. Queso o tocineta.", price: 20500, priceStr: fmt(20500) },
  "super gourmet": { desc: "Mega Gourmet con queso y tocineta, más una porción de carne desmechada mixta de pollo, res y cerdo. Salsas a gusto.", price: 33000, priceStr: fmt(33000) },
}

export const PERRA_DETAILS = {
  "perra pequena": { desc: "Pan, queso, tocineta, ensalada y ripio. Salsas a gusto.", price: 14500, priceStr: fmt(14500) },
  "gran perra": { desc: "Pan, queso, tocineta, ensalada y ripio. Salsas a gusto.", price: 15500, priceStr: fmt(15500) },
  "super perra": { desc: "Pan, queso, doble tocineta, ensalada y ripio. Salsas a gusto.", price: 17500, priceStr: fmt(17500) },
}

const HOT_DOG_DETAILS = new Map([
  ["perro mediano", { price: 14500, singleToppingPrice: 14000 }],
  ["gran perro", { price: 15500, singleToppingPrice: 15000 }],
  ["super perro", { price: 17500, singleToppingPrice: 17500 }],
])

export const hotDogDetails = (name: string, topping = "Queso y tocineta") => {
  const details = HOT_DOG_DETAILS.get(normalizeName(name).replace(/^perro\.mediano$/, "perro mediano"))
  if (!details) return
  const price = topping === "Queso y tocineta" ? details.price : details.singleToppingPrice
  return {
    desc: `Pan, salchicha, ensalada y ${topping.toLowerCase()}. Salsas al gusto.`,
    price,
    priceStr: fmt(price),
  }
}

const BURGER_DETAILS = new Map([
  ["mini", { price: 13000, filling: "carne, queso y tocineta", singleToppingPrice: 12500 }],
  ["sencilla", { price: 14500, filling: "carne" }],
  ["tradicional", { price: 16000, filling: "carne, queso y tocineta", singleToppingPrice: 15500 }],
  ["doble", { price: 18500, filling: "2 carnes, doble queso y doble tocineta" }],
  ["triple", { price: 20500, filling: "triple carne, triple queso y triple tocineta" }],
  ["pollo", { price: 17500, filling: "carne de pollo, queso y tocineta" }],
  ["mixta", { price: 20000, filling: "pechuga, carne de hamburguesa, queso y tocineta" }],
  ["atun y queso", { price: 17500, filling: "atún y queso" }],
])

export const burgerMenuKey = (name: string) =>
  normalizeName(name)
    .replace(/^hamburguesa (?:de )?/, "")
    .replace(/^mini (?:burguer|burger)$/, "mini")
    .replace(/^atun(?: con queso)?$/, "atun y queso")
    .replace(/^sencilla \(tamano tradicional\)$/, "sencilla")

export const burgerDetails = (name: string, topping = "Queso y tocineta") => {
  const key = burgerMenuKey(name)
  const details = BURGER_DETAILS.get(key)
  if (!details) return
  const singleTopping = details.singleToppingPrice && topping !== "Queso y tocineta"
  const filling = singleTopping ? `carne y ${topping.toLowerCase()}` : details.filling
  const price = singleTopping ? details.singleToppingPrice! : details.price
  return {
    desc: `Pan, ensalada (repollo o lechuga), ripio de papa y ${filling}. Salsas al gusto.${key === "mixta" ? " Cebolla a gusto." : ""}`,
    price,
    priceStr: fmt(price),
  }
}

export const TUNA_BURGER: Product = {
  id: -3,
  name: "Hamburguesa de Atún y Queso",
  ...burgerDetails("Hamburguesa de Atún y Queso")!,
  img: tunaBurgerImg,
  cat: "hamburguesas",
  badge: "",
}

export const PRODUCTS: Product[] = [
  {
    id: 1,
    name: "Mini",
    ...burgerDetails("Mini")!,
    img: miniBurgerImg,
    cat: "hamburguesas",
    badge: "Favorita",
  },
  {
    id: 2,
    name: "Sencilla",
    ...burgerDetails("Sencilla")!,
    img: simpleBurgerImg,
    cat: "hamburguesas",
    badge: "",
  },
  {
    id: 3,
    name: "Tradicional",
    ...burgerDetails("Tradicional")!,
    img: traditionalBurgerImg,
    cat: "hamburguesas",
    badge: "",
  },
  {
    id: 4,
    name: "Super Mini",
    desc: "Porción mediana especial con carne y vegetales.",
    price: 15500,
    priceStr: "$15.500",
    img: superMiniBurgerImg,
    cat: "hamburguesas",
    badge: "",
  },
  {
    id: 5,
    name: "Doble",
    ...burgerDetails("Doble")!,
    img: doubleBurgerImg,
    cat: "hamburguesas",
    badge: "Más Pedida",
  },
  {
    id: 6,
    name: "Triple",
    ...burgerDetails("Triple")!,
    img: tripleBurgerImg,
    cat: "hamburguesas",
    badge: "",
  },
  {
    id: 7,
    name: "Pollo",
    ...burgerDetails("Pollo")!,
    img: chickenBurgerImg,
    cat: "hamburguesas",
    badge: "",
  },
  {
    id: 8,
    name: "Mixta",
    ...burgerDetails("Mixta")!,
    img: mixedBurgerImg,
    cat: "hamburguesas",
    badge: "Nueva",
  },
  {
    id: 10,
    name: "Perro Mediano",
    ...hotDogDetails("Perro Mediano")!,
    img: mediumHotDogImg,
    cat: "perros",
    badge: "",
  },
  {
    id: 11,
    name: "Gran Perro",
    ...hotDogDetails("Gran Perro")!,
    img: granPerroImg,
    cat: "perros",
    badge: "",
  },
  {
    id: 12,
    name: "Super Perro",
    ...hotDogDetails("Super Perro")!,
    img: superPerroImg,
    cat: "perros",
    badge: "Favorito",
  },
  {
    id: 13,
    name: "Perra Pequeña",
    ...PERRA_DETAILS["perra pequena"],
    img: perraPequenaImg,
    cat: "perras",
    badge: "",
  },
  {
    id: 14,
    name: "Gran Perra",
    ...PERRA_DETAILS["gran perra"],
    img: granPerraImg,
    cat: "perras",
    badge: "",
  },
  {
    id: 15,
    name: "Super Perra",
    ...PERRA_DETAILS["super perra"],
    img: superPerraImg,
    cat: "perras",
    badge: "Especial",
  },
  {
    id: 16,
    name: "Salchipapa Sencilla",
    ...SALCHIPAPA_DETAILS["sencilla"],
    img: simpleSalchipapaImg,
    cat: "salchipapas",
    badge: "",
  },
  {
    id: 17,
    name: "Salchipapa Especial",
    ...SALCHIPAPA_DETAILS["especial"],
    img: specialSalchipapaImg,
    cat: "salchipapas",
    badge: "",
  },
  {
    id: 18,
    name: MEGA_TRADITIONAL_NAME,
    ...SALCHIPAPA_DETAILS["mega tradicional"],
    img: megaTraditionalImg,
    cat: "salchipapas",
    badge: "Mega",
  },
  {
    id: 19,
    name: "Salchipapa Mega Gourmet",
    ...SALCHIPAPA_DETAILS["mega gourmet"],
    img: specialGourmetImg,
    cat: "salchipapas",
    badge: "Gourmet",
  },
  {
    id: 20,
    name: "Salchipapa Mega Gourmet Q+T",
    ...SALCHIPAPA_DETAILS["mega gourmet con queso y tocineta"],
    img: "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2e/Salchipapa_Coste%C3%B1a.jpg/500px-Salchipapa_Coste%C3%B1a.jpg",
    cat: "salchipapas",
    badge: "",
  },
  {
    id: 21,
    name: PERSONAL_GOURMET_NAME,
    ...SALCHIPAPA_DETAILS["especial gourmet"],
    img: personalGourmetImg,
    cat: "salchipapas",
    badge: "",
  },
  {
    id: 22,
    name: "Salchipapa Super Gourmet",
    ...SALCHIPAPA_DETAILS["super gourmet"],
    img: superGourmetImg,
    cat: "salchipapas",
    badge: "Super",
  },
  {
    id: 23,
    name: "Chuzo de Pollo",
    desc: MENU_PRODUCT_DESCRIPTIONS.get("chuzo de pollo")!,
    price: 19000,
    priceStr: "$19.000",
    img: chuzoDePolloImg,
    cat: "chuzos",
    badge: "",
  },
  {
    id: 24,
    name: "Chuzo de Cerdo",
    desc: MENU_PRODUCT_DESCRIPTIONS.get("chuzo de cerdo")!,
    price: 19000,
    priceStr: "$19.000",
    img: chuzoDeCerdoImg,
    cat: "chuzos",
    badge: "",
  },
  {
    id: 25,
    name: "Patacón Mixto",
    desc: MENU_PRODUCT_DESCRIPTIONS.get("patacon mixto")!,
    price: 18000,
    priceStr: "$18.000",
    img: pataconMixtoImg,
    cat: "patacones",
    badge: "",
  },
  {
    id: 26,
    name: "Patacón Ranchero",
    desc: MENU_PRODUCT_DESCRIPTIONS.get("patacon ranchero")!,
    price: 18000,
    priceStr: "$18.000",
    img: pataconRancheroImg,
    cat: "patacones",
    badge: "",
  },
  {
    id: 27,
    name: "Arepa Sencilla",
    desc: MENU_PRODUCT_DESCRIPTIONS.get("arepa sencilla")!,
    price: 14000,
    priceStr: "$14.000",
    img: arepaSencillaImg,
    cat: "arepa-rellena",
    badge: "",
  },
  {
    id: 28,
    name: "Arepa Especial",
    desc: MENU_PRODUCT_DESCRIPTIONS.get("arepa especial")!,
    price: 15000,
    priceStr: "$15.000",
    img: arepaEspecialImg,
    cat: "arepa-rellena",
    badge: "",
  },
  {
    id: 29,
    ...MIXED_STUFFED_AREPA,
    img: arepaMixtaImg,
    cat: "arepa-rellena",
    badge: "Gourmet",
  },
  {
    id: 30,
    name: "Arepa Desmechada",
    desc: MENU_PRODUCT_DESCRIPTIONS.get("arepa desmechada")!,
    price: 18000,
    priceStr: "$18.000",
    img: arepaDesmechadaImg,
    cat: "arepa-rellena",
    badge: "",
  },
  GOURMET_AREPA,
  TUNA_BURGER,
]

export const MENU_EXTRAS: Product[] = []

export const allMenuProducts = () => [...PRODUCTS, ...MENU_EXTRAS]

export const isMegaGourmetWithToppings = (product: Pick<Product, "name" | "cat">) =>
  product.cat === "salchipapas" &&
  /^(?:salchipapa )?mega gourmet \(?(?:q\s*\+\s*t|(?:con )?queso y tocineta)\)?$/.test(normalizeName(product.name))

// icon: the paths of a line icon (drawn with aboutIcon), no emojis
// Category icons: line drawings on a 24×24 grid (stroke from aboutIcon), one per dish
export const MENU_CATS = [
  {
    id: "todos",
    label: "Todos",
    icon: (
      <>
        <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
        <rect x="13.5" y="3.5" width="7" height="7" rx="2" />
        <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
        <rect x="13.5" y="13.5" width="7" height="7" rx="2" />
      </>
    ),
  },
  {
    id: "hamburguesas",
    label: "Hamburguesas",
    icon: (
      <>
        <path d="M4 10.5C4 6.9 7.6 4 12 4s8 2.9 8 6.5z" />
        <path d="M9.5 7h.01M12 6h.01M14.5 7h.01" />
        <path d="M3.6 13c1.2 0 1.2.9 2.4.9s1.2-.9 2.4-.9 1.2.9 2.4.9 1.2-.9 2.4-.9 1.2.9 2.4.9 1.2-.9 2.4-.9 1.2.9 2.4.9" />
        <rect x="4" y="15.2" width="16" height="2.4" rx="1.2" />
        <path d="M4.5 19.4h15v.1a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5z" />
      </>
    ),
  },
  {
    id: "perros",
    label: "Perros",
    icon: (
      <>
        <rect x="2.5" y="8" width="19" height="4.6" rx="2.3" />
        <path d="M6 10.3l1.4-.9 1.4.9 1.4-.9 1.4.9 1.4-.9 1.4.9 1.4-.9 1.4.9" />
        <path d="M3.5 13.5c.4 2.7 2.4 4.5 5.2 4.5h6.6c2.8 0 4.8-1.8 5.2-4.5" />
      </>
    ),
  },
  {
    id: "perras",
    label: "Perras",
    icon: (
      <>
        <path d="M3.5 11.5c.4 3.6 2.6 6.5 5.7 6.5h5.6c3.1 0 5.3-2.9 5.7-6.5z" />
        <path d="M4.5 9.2c1.3-1.4 2.6-1.4 3.9 0s2.6 1.4 3.9 0 2.6-1.4 3.9 0 2.3 1.2 3.3.4" />
        <path d="M9 11.5v2.2M12.5 11.5v3.2M16 11.5v1.8" />
      </>
    ),
  },
  {
    id: "salchipapas",
    label: "Salchipapas",
    icon: (
      <>
        <path d="M5.5 11h13l-1.5 8.7a1.6 1.6 0 0 1-1.6 1.3H8.6A1.6 1.6 0 0 1 7 19.7z" />
        <path d="M8.2 11l-.9-6.2M11.1 11l-.4-7M14 11l.5-6.6M16.8 11l1-5" />
        <circle cx="10.2" cy="15.6" r="1.4" />
        <circle cx="13.9" cy="16.4" r="1.4" />
      </>
    ),
  },
  {
    id: "chuzos",
    label: "Chuzos",
    icon: (
      <>
        <path d="M3.5 20.5L20.5 3.5" />
        <rect x="6" y="14" width="4" height="4" rx="1" transform="rotate(45 8 16)" />
        <rect x="10" y="10" width="4" height="4" rx="1" transform="rotate(45 12 12)" />
        <rect x="14" y="6" width="4" height="4" rx="1" transform="rotate(45 16 8)" />
      </>
    ),
  },
  {
    id: "patacones",
    label: "Patacones",
    icon: (
      <>
        <path d="M12 4.5c3.6-.3 6.9 1.9 7.4 5.2.6 3.5-1.5 7.3-5.3 8.5-3.8 1.3-8.2-.6-9.4-4.2C3.5 10.3 6.6 4.9 12 4.5z" />
        <path d="M8.8 10.4l2 1.4M13.6 8.8l.9 2M10.4 14.6l2.4.5M15.2 13.4l.4 1.6" />
      </>
    ),
  },
  {
    id: "arepa-rellena",
    label: "Arepa Rellena",
    icon: (
      <>
        <path d="M4 13.5a8 7 0 0 0 16 0z" />
        <path d="M5.3 9.6A8 7 0 0 1 18.4 7.5" />
        <path d="M4.6 11.8c1.4-.9 2.4.8 3.8 0s2.4-.9 3.8 0 2.4.8 3.8 0 2.2-.7 3.4 0" />
      </>
    ),
  },
  {
    id: "bebidas",
    label: "Bebidas",
    icon: (
      <>
        <path d="M6 4h12l-1 16H7z" />
        <path d="M8 8h8M14 4l2-2" />
      </>
    ),
  },
]

// Menu category ids (PRODUCTS[].cat) → product category names used in the admin
export const PRODUCT_CAT_LABEL: Record<string, string> = {
  hamburguesas: "Hamburguesas",
  perros: "Perros Calientes",
  perras: "Perras",
  salchipapas: "Salchipapas",
  chuzos: "Chuzos",
  patacones: "Patacones",
  "arepa-rellena": "Arepa Rellena",
}

// "Arepa Burger" was merged into "Arepa Rellena": products the database still lists under the
// old category are shown as Arepa Rellena (and saved that way on their next edit)
export const RENAMED_CATEGORIES: Record<string, string> = { "Arepa Burger": "Arepa Rellena" }

export const currentCategory = (name: string) => RENAMED_CATEGORIES[name] ?? name

// Resale sodas: each is a product of the category «Bebidas» named "Gaseosa <sabor> (<tamaño>)" (price, photo,
// no ficha técnica) and is bought as the insumo with that same name (its stock). The name matches the order line
// the store sends ("Gaseosa Manzana (1.5 L)").
export const SODA_RE = /^Gaseosa (.+) \((.+)\)$/

export const SODA_PRODUCT = "Bebidas"

// Stock mínimo a new soda starts with (each soda can change its own in its form)
export const SODA_LOW_STOCK = 3

export const hitFlavorNotePattern = /^(?:(?:Jugo\s+)?Hit[^\n]* · )?Sabor: ([^\n]+)$/m

export const isHitDrink = (name: string) => /^(?:jugo\s+)?hit\b/i.test(name.trim())

export const isSodaName = (name: string | number | undefined) => SODA_RE.test(String(name ?? ""))

// Resale items with their own stock, bought in Compras: sodas (product of «Bebidas») and additions («Adiciones»)
export const ADDITION_PRODUCT = "Adiciones"
export const isStockedExtra = (name: string | number | undefined) =>
  isSodaName(name) ||
  ADDITIONS.some((a) => normalizeName(a.name) === normalizeName(String(name ?? ""))) ||
  // Any other drink of «Bebidas» (Hit, Mr. Tea...) is a finished product too: bought ready, with its own stock
  MENU_EXTRAS.some((x) => x.cat === "bebidas" && normalizeName(x.name) === normalizeName(String(name ?? "")))

export const sodaImage = (name: string | number | undefined) => {
  const m = SODA_RE.exec(String(name ?? ""))
  return m ? beverageImage(m[1], m[2]) : undefined
}

// Backend category name → menu category id (inverse of PRODUCT_CAT_LABEL)
export const MENU_CAT_ID = Object.fromEntries(
  Object.entries(PRODUCT_CAT_LABEL).map(([id, label]) => [label, id]),
)

// Backend categories that feed the customization options instead of the menu
export const EXTRA_CATS = ["Adiciones", "Salsas", "Bebidas", "Sabores de bebida"]

// Photo of a soda by its name "Gaseosa <sabor> (<tamaño>)": the one uploaded for its product, else the bundled bottle
export const sodaPhoto = (name: string) => SODA_INFO.get(normalizeName(name))?.img || sodaImage(name) || ""
