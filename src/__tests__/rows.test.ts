import { describe, expect, it } from "vitest"
import { buildProductionRows, derivePedidoPayment, isProductionEditLocked, nextAutoSaleCode, productionLabel } from "@/features/admin/utils/rows"

const line = (id: string, product: string, quantity: number, parentId?: string) =>
  ({ id, product, quantity, category: "Hamburguesas", unitPrice: 10000, ...(parentId ? { parentId } : {}) })

describe("filas del panel", () => {
  it("la etiqueta de producción suma el mismo producto y cuenta las adiciones", () => {
    expect(productionLabel([line("a", "Mini", 1), line("b", "Mini", 2), line("c", "Queso", 1, "a")])).toBe("Mini ×3 + 1 adición")
  })

  it("la orden de un pedido nace «Confirmado», ligada a él y al final de la cola", () => {
    const [nueva] = buildProductionRows([line("a", "Mini", 2)], [["OP-0007", "x", 1, 4]], "PED-0010", "Sin cebolla")
    expect(nueva.slice(0, 4)).toEqual(["OP-0008", "Mini ×2", 2, 5])
    expect(nueva[8]).toBe("Confirmado")
    expect(nueva.slice(15)).toEqual(["PED-0010", "Sin cebolla"])
  })

  it("una orden hecha a mano nace «Recibido» y solo se edita en ese estado", () => {
    const [nueva] = buildProductionRows([line("a", "Mini", 1)], [], "")
    expect(nueva[8]).toBe("Recibido")
    expect(isProductionEditLocked(nueva)).toBe(false)
    expect(isProductionEditLocked([...nueva.slice(0, 8), "En cocina"])).toBe(true)
  })

  it("el código automático de venta sigue al mayor VTA-AUTO", () => {
    expect(nextAutoSaleCode([["VTA-AUTO-09"], ["VTA-7262"], ["VTA-AUTO-31"]])).toBe("VTA-AUTO-32")
  })

  it("efectivo en el local se paga en caja", () => {
    expect(derivePedidoPayment("Efectivo", false, "Local", 20000).estadoPago).toBeTruthy()
  })
})
