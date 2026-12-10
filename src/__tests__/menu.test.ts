import { beforeEach, describe, expect, it, vi } from "vitest"

// El menú del cliente sale solo de /catalogo (el backend quita lo que no tiene insumos)
const respuestas: Record<string, unknown> = {}
vi.mock("@/shared/services/api", () => ({
  api: vi.fn(async (path: string) => {
    const r = respuestas[path]
    if (r instanceof Error) throw r
    return r ?? []
  }),
  imageUrl: (u?: string) => u ?? "",
}))

const producto = (id: number, nombre: string, categoria = "Hamburguesas") =>
  ({ id, nombre, descripcion: "", etiqueta: null, precio: 12000, categoria, ingredientes: [], imagenes: [] })

describe("menú del cliente", () => {
  beforeEach(() => {
    vi.resetModules()
    for (const k of Object.keys(respuestas)) delete respuestas[k]
  })

  it("sin catálogo no se muestra el menú de respaldo", async () => {
    respuestas["/catalogo"] = new Error("caído")
    const { loadMenu, hideUnverifiedMenu } = await import("@/features/menu/services/menu.service")
    const { PRODUCTS } = await import("@/features/menu/data/products")
    expect(PRODUCTS.length).toBeGreaterThan(0)
    await expect(loadMenu()).rejects.toThrow()
    hideUnverifiedMenu()
    expect(PRODUCTS).toHaveLength(0)
  })

  it("muestra solo lo que manda el catálogo (sin agregar la arepa por su cuenta)", async () => {
    respuestas["/catalogo"] = [producto(1, "Hamburguesa Sencilla")]
    const { loadMenu, hideUnverifiedMenu } = await import("@/features/menu/services/menu.service")
    const { PRODUCTS } = await import("@/features/menu/data/products")
    await loadMenu()
    expect(PRODUCTS.map((p) => p.id)).toEqual([1])
    // Con un catálogo ya cargado, un fallo después no lo borra
    hideUnverifiedMenu()
    expect(PRODUCTS).toHaveLength(1)
  })
})
