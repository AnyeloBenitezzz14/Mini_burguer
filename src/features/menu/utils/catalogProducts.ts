import { SODA_RE, allMenuProducts, isHitDrink, isMegaGourmetWithToppings, sizeMl } from "@/features/menu/data/products"
import type { Product } from "@/shared/types"
import { fmt } from "@/shared/utils/format"

export function getCatalogProducts() {
  // Additions and sauces are chosen inside a product, not sold alone. A soda without stock isn't shown, and the
  // sodas show one card per flavour («Gaseosa Coca-Cola, desde $3.000»): tapping it opens its smallest size in
  // stock, and the window lets you pick the others
  const sodaCardOpens = new Map<Product, Product>()
  const products = allMenuProducts()
  const catalogProducts = products
    .filter((product) =>
      !["adiciones", "salsas"].includes(product.cat) && (!product.soldOut || (product.cat === "bebidas" && isHitDrink(product.name))) && !isMegaGourmetWithToppings(product),
    )
    .flatMap((product) => {
      const soda = SODA_RE.exec(product.name)
      if (!soda) return [product]
      const sizes = products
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
  return { catalogProducts, sodaCardOpens }
}
