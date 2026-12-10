import { describe, expect, it } from "vitest"
import { productionTimes } from "@/features/admin/utils/rows"

describe("productionTimes", () => {
  it("toma la creación del primer estado y la actualización del último", () => {
    const history = [
      { status: "Confirmado", date: "2026-12-10", time: "07:30" },
      { status: "En cocina", date: "2026-12-10", time: "7:31:05 AM" },
    ]
    // [5] was rewritten by the state change: it must not be used
    const row = ["OP-0051", "", 1, 1, "2026-12-10", "7:31:05 AM", "2026-12-09", "7:31:05 AM", "En cocina", "", 0, "Sí", JSON.stringify(history)]
    expect(productionTimes(row)).toEqual({
      created: { date: "2026-12-10", time: "07:30" },
      updated: { date: "2026-12-10", time: "7:31:05 AM" },
    })
  })

  it("usa las columnas cuando no hay historial", () => {
    const row = ["OP-0001", "", 1, 1, "2026-12-01", "10:00", "2026-12-02", "11:00", "Recibido", "", 0, "No", "no-json"]
    expect(productionTimes(row)).toEqual({
      created: { date: "2026-12-01", time: "10:00" },
      updated: { date: "2026-12-02", time: "11:00" },
    })
  })
})
