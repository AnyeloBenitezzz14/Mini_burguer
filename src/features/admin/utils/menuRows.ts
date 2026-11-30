import { ADDITION_PHOTOS, FRIES_COMBO, FRIES_COMBO_CATEGORIES, additionDescription } from "@/features/menu/data/additions"
import { ADDITIONS, PRODUCT_CAT_LABEL, SAUCES, allMenuProducts } from "@/features/menu/data/products"
import { orderAdditionName } from "@/features/menu/services/menu.service"
import type { Row } from "@/shared/types"
import { normalizeName } from "@/shared/utils/format"

export function menuRows(records: Row[]) {
  const items = [
    ...allMenuProducts().filter(({ cat }) => cat !== "adiciones" && cat !== "salsas").map((product) => ({
      id: product.id,
      name: product.name,
      recordName: product.name,
      category: PRODUCT_CAT_LABEL[product.cat] ?? product.cat,
      price: product.price,
      description: product.desc,
      photo: product.img,
    })),
    ...[...ADDITIONS, FRIES_COMBO].map((addition) => ({
      id: undefined,
      name: addition.name,
      recordName: orderAdditionName(addition.name),
      category: "Adiciones",
      price: addition.price,
      description: addition === FRIES_COMBO
        ? [...FRIES_COMBO_CATEGORIES].map((category) => PRODUCT_CAT_LABEL[category]).join(", ")
        : additionDescription(addition.name),
      photo: ADDITION_PHOTOS.get(normalizeName(addition.name)),
    })),
    ...SAUCES.map((name) => ({
      id: undefined, name, recordName: name, category: "Salsas", price: 0, description: "", photo: undefined,
    })),
  ]
  const recordIndexes = new Map<number, number>()
  records.forEach((row, index) => {
    if (row[11]) recordIndexes.set(Number(row[11]), index)
  })
  const used = new Set<number>()
  return items.map((item, position) => {
    const byId = item.id !== undefined ? recordIndexes.get(item.id) : undefined
    const index = byId ?? records.findIndex((row, i) => !used.has(i) &&
      normalizeName(row[0]) === normalizeName(item.recordName) &&
      normalizeName(row[1]) === normalizeName(item.category))
    if (index >= 0) used.add(index)
    const row = [...(records[index] ?? [])]
    row[0] = item.name
    row[1] = item.category
    row[2] = item.price
    row[3] = item.description
    row[4] ||= "Activo"
    return { row, index: index >= 0 ? index : -position - 1, photo: item.photo }
  })
}
