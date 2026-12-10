import additionsIcon from "@/imports/icono-adiciones.png"
import burgerIcon from "@/imports/icono-pedido-paso-1.png"
import sauceIcon from "@/imports/icono-salsas.png"
import { currentCategory } from "@/features/menu/data/products"
import { normalizeName } from "@/shared/utils/format"

const hotDog = "M4 15a4 4 0 0 1 0-8h16a4 4 0 0 1 0 8M2 14a4 4 0 0 0 4 5h12a4 4 0 0 0 4-5M4 13h16m-15 3h14M5 10c1.1-1.5 2.2-1.5 3.3 0s2.2 1.5 3.3 0 2.2-1.5 3.3 0 2.2 1.5 3.3 0"
const drink = "m5 8 2 13h10l2-13M4 8h16M11 8l2-5 4-1M10 12h4"

const categoryImages = new Map([
  ["adiciones", additionsIcon],
  ["hamburguesas", burgerIcon],
  ["salsas", sauceIcon],
])

const categoryPaths = new Map([
  ["perros calientes", hotDog],
  ["perros", hotDog],
  ["perras", hotDog],
  ["bebidas", drink],
  ["gaseosas", drink],
  ["chuzos", "m3 21 4-4m10-10 4-4M6 15l3-3 3 3-3 3-3-3Zm3-3 3-3 3 3-3 3-3-3Zm3-3 3-3 3 3-3 3-3-3Z"],
  ["patacones", "M3 10c0-3 4-5 9-5s9 2 9 5-4 5-9 5-9-2-9-5Zm0 0v4c0 3 4 5 9 5s9-2 9-5v-4M8 10h.01m4 1h.01m4-2h.01"],
  ["salchipapas", "M2 12h20l-3 8H5l-3-8Zm1.5 4h17M4 12 2.5 8l2.7-.8L7 12m1 0-.8-6 2.8-.4.8 6.4m.5 0V4h3v8m.5 0 1.2-6.4 2.8.5L18 12m.5 0 1.4-4.5 2.6.9L21 12"],
])

export default function ProductCategoryIcon({ category }: { category: string }) {
  const name = normalizeName(currentCategory(category))
  const image = categoryImages.get(name)
  if (image) {
    return <span aria-hidden="true" className="block size-full bg-current" style={{ mask: `url("${image}") center / contain no-repeat` }} />
  }

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-full" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {name === "arepa rellena" ? (
        <>
          <path d="M16.4 8.7a7 7 0 1 1-7.8 8.2m3.4 2 2.1-2.1m.2 4 3.5-3.5" />
          <circle cx="8.7" cy="8.7" r="6.8" />
          <path d="m5.6 8.5 3-3m-1.9 6 4.8-4.8m-1.9 6 2.8-2.8" />
        </>
      ) : (
        <path d={categoryPaths.get(name) ?? "M3 4h8l9 9-7 7-9-9-1-7Zm5 4h.01"} />
      )}
    </svg>
  )
}
