// Downloads rows as a CSV that Excel opens with its columns: ";" between cells (Excel in Spanish uses "," for
// decimals) and a BOM so accents show right
// A text cell starting with = + - @ (or tab / CR) runs as a formula in Excel: a client named «=HYPERLINK(...)»
// would run on the admin's computer. A leading ' keeps it as text; plain amounts like «-5.000» stay numbers (B4)
export const csvCell = (value: string | number) => {
  const text = String(value)
  const formula = typeof value === "string" && /^[=+\-@\t\r]/.test(text) && !/^[-+]?[\d.,\s$]+$/.test(text)
  return `"${(formula ? "'" + text : text).replace(/"/g, '""')}"`
}

export function downloadCsv(filename: string, lines: (string | number)[][]) {
  const csv = lines.map((line) => line.map(csvCell).join(";")).join("\r\n")
  const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" }))
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
