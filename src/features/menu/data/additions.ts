import cheesePhoto from "@/imports/adicion-queso.jpg"
import baconPhoto from "@/imports/adicion-tocineta.jpg"
import coleslawPhoto from "@/imports/adicion-ensalada.jpg"
import pattyPhoto from "@/imports/adicion-carne.jpg"
import sausagePhoto from "@/imports/adicion-salchicha.jpg"
import onionPhoto from "@/imports/adicion-cebolla.jpg"
import quailEggPhoto from "@/imports/adicion-huevo.jpg"
import { MENU_EXTRAS } from "@/features/menu/data/products"
import { normalizeName } from "@/shared/utils/format"

// One portion of fries per unit of the product. The catalog brings its price, description and how many can be made
// (it's prepared from its recipe: the fries left ÷ one portion); missing from the catalog (inactive) it shows greyed out
export const FRIES_COMBO: { name: string; qty: number; price: number; desc: string; stock?: number; available: boolean; inactive?: boolean } = {
  name: "Combo con papas",
  qty: 1,
  price: 8000,
  desc: "Porción de papas a la francesa (200 g), recién fritas, para acompañar tu pedido.",
  available: true,
}
export const FRIES_COMBO_CATEGORIES = new Set(["hamburguesas", "perros", "perras", "patacones", "arepa-rellena"])

const ADDITION_DESCRIPTIONS = new Map([
  ["queso", "Queso fundido · 100 g"],
  ["tocineta", "Tocineta crocante · 1 lonja"],
  ["ensalada", "Ensalada de repollo · 200 g"],
  ["carne", "Carne de hamburguesa · 90 g"],
  ["salchicha x3", "Salchicha americana · 3 piezas"],
  ["cebolla", "Cebolla caramelizada · 190 g"],
  ["1 huevo", "Huevo de codorniz · 1 unidad"],
  ["huevo", "Huevo de codorniz"],
])

export const ADDITION_PHOTOS = new Map([
  ["1 huevo", quailEggPhoto],
  ["huevo", quailEggPhoto],
  ["tocineta", baconPhoto],
  ["carne", pattyPhoto],
  ["queso", cheesePhoto],
  ["salchicha x3", sausagePhoto],
  ["ensalada", coleslawPhoto],
  ["cebolla", onionPhoto],
])

export const additionDescription = (name: string) => {
  const key = normalizeName(name)
  return ADDITION_DESCRIPTIONS.get(key)
    || MENU_EXTRAS.find((extra) => normalizeName(extra.name) === key)?.desc
    || "Porción extra"
}
