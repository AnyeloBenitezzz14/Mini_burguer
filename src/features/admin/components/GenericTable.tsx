import { useEffect, useLayoutEffect, useRef } from "react"
import { MOD_CFG, PRODUCTION_STATUSES, QUICK_FILTERS, TABLE_FILTERS } from "@/features/admin/config/modules"
import { isAdminRole, isNaturalSupplier, isProductionEditLocked, productionTimes, isReturnedLoss, isShopOrderRow, isSupplyProductRow, parsePurchaseLines, isSuperAdminRow, supplierDocument, syncIdIndex } from "@/features/admin/utils/rows"
import { isSodaName, sodaImage } from "@/features/menu/data/products"
import SauceIcon from "@/features/menu/components/SauceIcon"
import FriesIcon from "@/features/menu/components/FriesIcon"
import { FRIES_COMBO } from "@/features/menu/data/additions"
import { visiblePaginationPages } from "@/features/menu/utils/pagination"
import { isTransferPaymentMethod, panelPaymentLabel } from "@/features/orders/utils/orders"
import { Ico } from "@/shared/components/icons"
import PurchaseProjection from "@/features/admin/components/PurchaseProjection"
import { C, badgeSt } from "@/shared/styles/theme"
import type { Row } from "@/shared/types"
import { fmt, formatDateLabel, normalizeName } from "@/shared/utils/format"
import { packOf, qtyLabel } from "@/shared/utils/units"
import type { AdminPanelState } from "@/features/admin/types"
import type { ReactNode } from "react"
import { downloadCsv } from "@/shared/utils/csv"
import { menuRows } from "@/features/admin/utils/menuRows"

export default function GenericTable(adminState: AdminPanelState): ReactNode {
  const {
    PAGE_SIZE,
    shrinkPage,
    ProductionStatusSelect,
    anulled,
    canDo,
    cancelOrder,
    pendingReturnOrders,
    approveReturnExchange,
    saleReturnBlock,
    setFormData,
    getCategoryRecords,
    getCurrentDateTimeParts,
    getDeleteAssessment,
    isLossPurchaseAnnulled,
    isStatusActive,
    isStatusLocked,
    lossValue,
    modal,
    openAdd,
    openEdit,
    openView,
    pg,
    prodDay,
    prodImgs,
    prodStatus,
    quickFilter,
    tableOrder,
    reactivate,
    rows,
    loadedSections,
    savedHighlight,
    search,
    section,
    setAnulTarget,
    setDelTarget,
    setLossReturnError,
    setLossReturnQty,
    setLossReturnReason,
    setPg,
    setProdDay,
    setProdStatus,
    setQuickFilter,
    setSearch,
    setTableFilter,
    t,
    tableFilter,
    toggleStatus,
  } = adminState
  const cfg = MOD_CFG[section]
  if (!cfg) return null

  const searchInputRef = useRef<HTMLInputElement>(null)
  const isProducto = section === "producto"

  // Do not steal focus from an open form when its controlled fields update, nor from any field being typed in
  // (e.g. the annulment reason: its dialog isn't a form, and the page recount used to pull the cursor here)
  useEffect(() => {
    const active = document.activeElement
    const typingElsewhere =
      active instanceof HTMLElement && active !== searchInputRef.current && active.matches("input, textarea, select, [contenteditable='true']")
    if (modal.mode === null && searchInputRef.current && !typingElsewhere) {
      const currentValue = searchInputRef.current.value
      searchInputRef.current.focus()
      searchInputRef.current.value = currentValue
      // Restore cursor position to end
      searchInputRef.current.setSelectionRange(currentValue.length, currentValue.length)
    }
  }, [search[section], pg[section]])
  // A full page that makes the screen scroll shows one row less (down to 3), before it is painted
  useLayoutEffect(() => {
    const main = document.querySelector("main")
    if (main && main.scrollHeight > main.clientHeight + 1 && PAGE_SIZE > 3 && pageRows.length === PAGE_SIZE) shrinkPage(PAGE_SIZE)
  })
  const noDelete = !!cfg.noDelete
  const noExp = !!cfg.noExport
  const catalogRows = isProducto ? menuRows(rows.producto || []) : []
  const catalogPhotos = new Map(catalogRows.map(({ index, photo }) => [index, photo]))
  const productPhoto = (index: number, name: Row[number]) =>
    catalogPhotos.get(index) || prodImgs[index] || sodaImage(name)
  const renderProductImage = (index: number, row: Row) => {
    if (row[0] === FRIES_COMBO.name && normalizeName(row[1]) === "adiciones") {
      return <span className="grid size-full place-items-center"><FriesIcon className="size-6 text-[#B48700]" /></span>
    }
    if (normalizeName(row[1]) === "salsas") return <SauceIcon name={String(row[0])} />
    const src = productPhoto(index, row[0])
    return src ? <img src={src} alt="" className="h-full w-full object-cover" /> : null
  }
  const indexedRows = isProducto ? catalogRows : (rows[section] || []).map((row, index) => ({ row, index }))
  const sRows =
    section === "usuarios"
      ? [...indexedRows].sort(
          (a, b) => Number(b.row[7] || 0) - Number(a.row[7] || 0),
        )
      : indexedRows
  const q = (search[section] || "").toLowerCase()
  const filterGroups = (TABLE_FILTERS[section] || [])
    .map(({ label, index }) => ({
      label,
      index,
      values: [
        ...new Set(indexedRows.map(({ row }) => String(row[index] ?? "").trim()).filter(Boolean)),
      ].sort((x, y) => x.localeCompare(y)),
    }))
    .filter(({ values }) => values.length > 0)
  // Stored as "<cell index>::<value>"
  const filterValue = tableFilter[section] || ""
  const [filterCell, filterText] = filterValue ? filterValue.split("::") : []
  const isProductionList = section === "produccion"
  // Production orders: [4] creation date "YYYY-MM-DD…", [8] status (empty = Recibido)
  const orderStatus = (row: Row) => String(row[8] || "Recibido")
  const matchesSearch = (row: Row) =>
    // Ignores accents and case: «lacteos» finds «Lácteos»
    (!q || row.some((cell) => normalizeName(cell).includes(normalizeName(q)))) &&
    (!filterValue ||
      (filterCell === "low"
        ? Number(row[4]) <= Number(row[5])
        : String(row[Number(filterCell)] ?? "").trim() === filterText)) &&
    (!isProductionList || !prodDay || String(row[4] ?? "").slice(0, 10) === prodDay)
  // Status counts follow the search and the day, so each button says how many it would show
  const beforeStatus = sRows.filter(({ row }) => matchesSearch(row))
  // Tabs with counts above the table: what needs attention, one click away
  const quickTabs = QUICK_FILTERS[section] ?? []
  const quickTab = quickTabs.find((tab) => tab.label === quickFilter[section])
  const statusFiltered = beforeStatus.filter(
    ({ row }) => (!isProductionList || !prodStatus || orderStatus(row) === prodStatus) && (!quickTab || quickTab.test(row)),
  )
  // Shop orders carry their id in the code. Panel orders keep the id in their configured field.
  const orderIdIndex = syncIdIndex("pedidos")
  const arrival = (row: Row) => isShopOrderRow(row)
    ? Number(/(\d+)$/.exec(String(row[0]))?.[1]) || 0
    : Number(orderIdIndex === undefined ? undefined : row[orderIdIndex]) || Infinity
  const filtered = section === "pedidos" ? [...statusFiltered].sort((a, b) => arrival(b.row) - arrival(a.row)) : statusFiltered
  tableOrder.current[section] = filtered.map(({ index }) => index).filter((index) => index >= 0)
  const cur = pg[section] || 0
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const visiblePages = visiblePaginationPages(cur, totalPages)
  const pageRows = filtered.slice(cur * PAGE_SIZE, (cur + 1) * PAGE_SIZE)
  const setP = (page: number) =>
    setPg((current) => ({ ...current, [section]: page }))
  const anulSet = anulled[section] || new Set<number>()
  const visibleColumns = cfg.columns.filter(
    (_, index) => !(isProducto && index === 0),
  )
  const getDisplayCellIndexes = (row: Row) => {
    if (section === "pedidos") return [0, 1, 6, 7, 8, 9]
    if (isProducto) return [0, 1, 2, 4]
    return row.map((_, index) => index).filter(
      (index) => !cfg.hiddenCellIndexes?.includes(index) && index !== syncIdIndex(section),
    )
  }
  const getDisplayCells = (row: (string | number)[]) =>
    getDisplayCellIndexes(row).map((index) => row[index])
  const columnCount = Math.max(
    visibleColumns.length,
    ...pageRows.map(({ row }) => getDisplayCells(row).length),
    1,
  )

  const emptyState = (
    <div className="flex flex-col items-center gap-3">
      <span>Sin registros{q ? ` para "${q}"` : ""}</span>
      {!q && !filterValue && !indexedRows.length && canDo(section, "CREAR") && (
        <button
          type="button"
          onClick={() => openAdd(section)}
          className="flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold hover:opacity-90"
          style={{ background: "var(--brand-gold-gradient)", color: "var(--brand-gold-ink)" }}
        >
          {Ico.plus} Crear el primer registro
        </button>
      )}
    </div>
  )

  const exportRows = () => downloadCsv(`${section}.csv`, [visibleColumns, ...filtered.map(({ row }) => getDisplayCells(row))])

  const activeBadge = { bg: "rgb(212 175 55 / 15%)", color: "var(--admin-heading-gold)" }

  const renderCellValue = (
    cell: string | number,
    primary = false,
    isLow = false,
    isPrincipalAdmin = false,
  ) => {
    const badge = cell === "Activo" || cell === "Activa" ? activeBadge : badgeSt(cell)
    const color = isLow && primary ? C.red : primary ? t.text : t.muted
    if (badge) {
      return (
        <span
          className="inline-block max-w-full rounded-full px-2 py-1 text-[10px] font-semibold leading-tight break-words [overflow-wrap:anywhere]"
          style={{ background: badge.bg, color: badge.color }}
        >
          {cell}
        </span>
      )
    }
    return (
      <span style={{ color }}>
        {String(cell)}
        {isPrincipalAdmin && (
          <span
            className="ml-2 inline-block rounded-full px-2 py-0.5 text-[9px] font-bold"
            style={{ background: `${C.mustard}18`, color: C.mustard }}
          >
            Administrador principal
          </span>
        )}
      </span>
    )
  }

  const formatSalesDate = (value: string | number) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value))
    if (!match) return "—"
    return formatDateLabel(String(value))
  }

  const formatDisplayCell = (
    cell: string | number,
    rowCellIndex: number,
    row?: Row,
  ): string | number => {
    // Every date in the panel reads the same: "20 nov 2026"
    if (typeof cell === "string" && /^\d{4}-\d{2}-\d{2}(?:[ T]\d|$)/.test(cell.trim())) return formatDateLabel(cell)
    // Every time reads the same, 24 h: "9:17:02 AM" and "09:17" both show "09:17"
    const time = typeof cell === "string" ? cell.trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*([ap])\.?\s*m\.?$/i) : null
    if (time) {
      const hours = (Number(time[1]) % 12) + (time[3].toLowerCase() === "p" ? 12 : 0)
      return `${String(hours).padStart(2, "0")}:${time[2]}`
    }
    // Payment status, shorter in the table ("Por verificar")
    if (section === "pedidos" && rowCellIndex === 8 && typeof cell === "string") return panelPaymentLabel(cell)
    if (section === "proveedores" && rowCellIndex === 1 && row && isNaturalSupplier(row[15])) {
      return supplierDocument(row)
    }
    if (section === "producto" && rowCellIndex === 2 && !(Number(cell) > 0)) {
      return "Sin precio"
    }
    // A neighbourhood with no rate: its clients can't order delivery until it has one
    if (section === "domicilios" && rowCellIndex === 3 && cell === "") return "Sin tarifa · por confirmar"
    // Money columns as $13.000: product price, purchase total, delivery cost
    if (
      cell !== "" && Number.isFinite(Number(cell)) &&
      ((section === "producto" && rowCellIndex === 2) || (section === "compras" && rowCellIndex === 4) || (section === "domicilios" && rowCellIndex === 3))
    ) {
      return fmt(Number(cell))
    }
    // A purchase shows what was bought (in the old "Subtotal" place): "Leche", "Leche + Queso", "Leche + Queso cre…"
    if (section === "compras" && row && rowCellIndex === 3) {
      const names = [...new Set(parsePurchaseLines(row[6]).map((line) => line.name))]
      if (names.length <= 1) return names[0] ?? "—"
      const second = names.length > 2 && names[1].length > 10 ? `${names[1].slice(0, 10).trimEnd()}…` : names[1]
      return `${names[0]} + ${second}${names.length > 2 && !second.endsWith("…") ? "…" : ""}`
    }
    // Creation time from the history: older rows rewrote [5] at every state change
    if (section === "produccion" && row && rowCellIndex === 5) return productionTimes(row).created.time || "—"
    // Big orders: the first 2 products with how many extras each carries, then «y N más» (full list in the detail)
    if (section === "produccion" && row && rowCellIndex === 1) {
      try {
        const items = JSON.parse(String(row[13] || "[]")) as { id?: string; name: string; quantity: number; parentId?: string }[]
        const mains = items.filter((i) => !i.parentId)
        if (mains.length) {
          const shown = mains.slice(0, 2).map((m) => {
            const extras = items.filter((i) => i.parentId && i.parentId === m.id).length
            return `${m.quantity} × ${m.name}${extras ? ` (+${extras})` : ""}`
          })
          return shown.join(", ") + (mains.length > 2 ? ` y ${mains.length - 2} más` : "")
        }
      } catch { /* old rows without items: shows the saved text */ }
    }
    // A package shows what it holds: "paq · 100 g"
    if (section === "insumos" && row && rowCellIndex === 2 && cell === "paq" && Number(row[6]) > 0) return `paq · ${Number(row[6]).toLocaleString("es-CO")} ${String(row[14] || "und")}`
    // Its unit and how it comes: "und · paq. de 20", "g · caja de 250"
    if (section === "insumos" && row && rowCellIndex === 2 && packOf(row)) {
      const pack = packOf(row)!
      return `${cell} · ${pack.kind === "Paquete" ? "paq." : pack.kind.toLowerCase()} de ${pack.size.toLocaleString("es-CO")}`
    }
    if (section === "insumos" && row && rowCellIndex === 3) return Number(cell) > 0 ? fmt(Number(cell)) : "Sin compras"
    if (section === "insumos" && row && rowCellIndex === 4) return qtyLabel(Number(cell) || 0, String(row[2] ?? ""), packOf(row))
    if (section === "pedidos" && rowCellIndex === 6) return Number.isFinite(Number(cell)) && cell !== "" ? fmt(Number(cell)) : "—"
    if (section === "devoluciones" && rowCellIndex === 8) return Number(cell) > 0 ? fmt(Number(cell)) : "—"
    if (section !== "ventas") return cell
    if (rowCellIndex === 3) return formatSalesDate(cell)
    if (rowCellIndex === 7) {
      const total = Number(cell)
      return Number.isFinite(total) ? fmt(total) : "—"
    }
    return cell
  }

  // Product categories: how many products belong to each one (in place of the old description)
  // A soda's price cell: sale price, plus what it cost to buy and its stock (purchases move those, not the price)
  const renderSodaPrice = (row: Row) => {
    const price = Number(row[2]) || 0
    const cost = Number(row[13]) || 0
    return (
      <div className="flex flex-col gap-0.5">
        <span style={{ color: t.text }}>{price > 0 ? fmt(price) : "Sin precio"}</span>
        <span className="text-[10px]" style={{ color: t.muted }}>
          {cost ? `Costo ${fmt(cost)}` : "Sin compras"} · {Number(row[12]) || 0} und
        </span>
        {cost > 0 && cost >= price && (
          <span className="text-[10px] font-semibold" style={{ color: C.red }}>
            ⚠ Se vende {price === cost ? "a lo mismo que" : "por debajo de lo que"} cuesta
          </span>
        )}
      </div>
    )
  }

  const renderCategoryProductCount = (row: Row) => {
    const count = getCategoryRecords("cat-producto", String(row[0] ?? "")).length
    return (
      <span className="inline-flex items-center gap-2">
        <span
          className="inline-flex h-6 min-w-6 items-center justify-center rounded-full px-2 text-[11px] font-semibold"
          style={count ? { background: `${C.mustard}18`, color: C.mustard } : { background: t.input, color: t.muted }}
        >
          {count}
        </span>
        <span style={{ color: t.muted }}>
          {count === 0 ? "Ningún producto en esta categoría" : count === 1 ? "producto en esta categoría" : "productos en esta categoría"}
        </span>
      </span>
    )
  }

  // Small labels under the record's name (not by color alone)
  const chip = "mt-1 mr-1 inline-block rounded-full px-2 py-0.5 text-[9px] font-bold"
  const renderNameChips = (row: Row, isLow: boolean, isSupplyProduct: boolean, isLocalClient: boolean, isSuperAdmin: boolean) => {
    const usedBy = section === "cat-insumos" ? getCategoryRecords("cat-insumos", String(row[0] ?? "")).length : 0
    return (
      <div>
        {section === "pedidos" && pendingReturnOrders.some((request) => request.id === String(row[0])) && (
          <span className={chip} style={{ background: `${C.red}18`, color: C.red }}>Devolución solicitada</span>
        )}
        {(isSupplyProduct || isLocalClient || isSuperAdmin) && (
          <span className={chip} style={{ background: `${C.mustard}18`, color: C.mustard }}>
            {isSuperAdmin ? "Superadministrador" : isLocalClient ? "Cliente de local" : "Lo preparamos nosotros"}
          </span>
        )}
        {section === "producto" && isSupplyProductRow(row) && (
          // What was prepared in production and is in stock (the same stock as in Insumos)
          <span className={chip} style={{ background: t.input, color: t.text }}>
            Stock: {Number(row[12]) || 0}
          </span>
        )}
        {isLow && (
          <span className={chip} style={{ background: `${C.red}18`, color: C.red }}>
            ⚠ Stock bajo
          </span>
        )}
        {section === "cat-insumos" && (
          <span className={chip} style={usedBy ? { background: `${C.mustard}18`, color: C.mustard } : { background: t.input, color: t.muted }}>
            {usedBy === 1 ? "1 insumo" : `${usedBy} insumos`}
          </span>
        )}
      </div>
    )
  }

  const renderStatusControl = (rowIndex: number, rowCellIndex: number) => {
    if (cfg.statusIndex === undefined || rowCellIndex !== cfg.statusIndex) {
      return null
    }
    if (section === "produccion") {
      return <ProductionStatusSelect rowIndex={rowIndex} />
    }
    // Only the word; anular / reactivar is with the row's actions
    const row = rows[section]?.[rowIndex]
    // A record saved without state counts as active
    const value = String(row?.[cfg.statusIndex] || "Activo")
    const active = isStatusActive(value)
    return (
      <span
        className="inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold"
        style={active ? { background: activeBadge.bg, color: activeBadge.color } : { background: `${C.red}12`, color: C.red }}
      >
        {value}
      </span>
    )
  }

  const renderActions = (rowIndex: number, isAnulled: boolean) => {
    if (rowIndex < 0) return null
    const orderRow = section === "pedidos" ? rows.pedidos?.[rowIndex] : undefined
    const needsPaymentReview =
      !!orderRow &&
      isTransferPaymentMethod(String(orderRow[4] ?? "")) &&
      String(orderRow[8]) === "Pendiente de verificación"
    const detailActionLabel = needsPaymentReview
      ? "Revisar transferencia"
      : section === "compras"
        ? "Ver compra"
        : "Ver detalle"
    const deleteAssessment = getDeleteAssessment(
      section,
      rows[section]?.[rowIndex],
    )
    const isPrincipalAdmin = isSuperAdminRow(
      section,
      rows[section]?.[rowIndex],
    )
    const deleteBlocked = !deleteAssessment.allowed
    const disabledAction = (label: string, icon: ReactNode) => (
      <button
        type="button"
        title={`${label} · Anulado o no disponible`}
        aria-label={`${label} no disponible`}
        disabled
        className="flex h-7 w-7 cursor-not-allowed items-center justify-center rounded-lg opacity-40"
        style={{ color: t.muted, background: t.input }}
      >
        {icon}
      </button>
    )
    const deleteButton = (
      <button
        type="button"
        title={`${deleteBlocked ? "No se puede eliminar" : "Se puede eliminar"}: ${deleteAssessment.reason}`}
        aria-label={
          deleteBlocked
            ? "Ver motivo por el que no se puede eliminar"
            : "Eliminar registro"
        }
        aria-haspopup="dialog"
        onClick={() => setDelTarget({ section, idx: rowIndex, row: rows[section]?.[rowIndex] })}
        className={`flex h-7 w-7 items-center justify-center rounded-lg ${
          deleteBlocked
            ? "cursor-help opacity-60 hover:opacity-100"
            : "cursor-pointer hover:opacity-80"
        }`}
        style={{ color: C.red, background: `${C.red}12` }}
      >
        {deleteBlocked ? Ico.alert : Ico.trash}
      </button>
    )

    // A producto de insumo is managed in Insumos (ficha técnica, stock, status): here it is only seen
    const fromSupply = section === "producto" && isSupplyProductRow(rows.producto?.[rowIndex])
    const supplyOnly = (label: string, icon: ReactNode) => (
      <button
        type="button"
        title={`${label}: se gestiona en el módulo Insumos`}
        aria-label={`${label} no disponible: se gestiona en Insumos`}
        disabled
        className="flex h-7 w-7 cursor-not-allowed items-center justify-center rounded-lg opacity-40"
        style={{ color: t.muted, background: t.input }}
      >
        {icon}
      </button>
    )
    if (fromSupply)
      return (
        <div className="admin-row-actions flex flex-shrink-0 flex-nowrap items-center justify-end gap-1">
          {canDo(section, "VER") ? (
            <button
              type="button"
              title="Ver detalle"
              aria-label="Ver detalle"
              onClick={() => openView(section, rowIndex)}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg hover:opacity-80"
              style={{ color: C.amber, background: `${C.amber}15` }}
            >
              {Ico.eye}
            </button>
          ) : disabledAction("Ver detalle", Ico.eye)}
          {supplyOnly("Editar", Ico.edit)}
          {supplyOnly("Anular", Ico.ban)}
          {supplyOnly("Eliminar", Ico.trash)}
        </div>
      )
    return (
      <div className="admin-row-actions flex flex-shrink-0 flex-nowrap items-center justify-end gap-1">
        {canDo(section, "VER") ? (
          <button
            type="button"
            title={detailActionLabel}
            aria-label={detailActionLabel}
            onClick={() => openView(section, rowIndex)}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg hover:opacity-80"
            style={{ color: C.amber, background: `${C.amber}15` }}
          >
            {Ico.eye}
          </button>
        ) : disabledAction("Ver detalle", Ico.eye)}
        {/* A sale comes from its order or is annulled; it isn't edited (no edit icon at all). An order isn't edited
            from the panel either: it moves through its status and is seen in its detail */}
        {section === "ventas" || section === "devoluciones" || section === "pedidos" ? null : !isAnulled &&
        canDo(section, "EDITAR") &&
        !(section === "perdidas" && isReturnedLoss(rows.perdidas?.[rowIndex])) &&
        // An annulled purchase is history: not editable (its stock was already taken back)
        !(section === "compras" && !isStatusActive(rows.compras?.[rowIndex]?.[5])) &&
        !(section === "produccion" && isProductionEditLocked(rows.produccion?.[rowIndex])) &&
        // The administrator role always has every permission: nothing to edit
        !(section === "roles" && isAdminRole(rows.roles?.[rowIndex]?.[0])) ? (
          <button
            type="button"
            title="Editar"
            aria-label="Editar"
            onClick={() => openEdit(section, rowIndex)}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg hover:opacity-80"
            style={{ color: C.mustard, background: `${C.mustard}15` }}
          >
            {Ico.edit}
          </button>
        ) : section === "produccion" && isProductionEditLocked(rows.produccion?.[rowIndex]) ? null : (
          // A production order that can't be edited anymore shows no edit button at all
          disabledAction("Editar", Ico.edit)
        )}
        {/* Orders are annulled (state «Cancelado»), never deleted */}
        {section === "pedidos" && (() => {
          const status = String(orderRow?.[7] ?? "")
          if (!canDo(section, "EDITAR") || ["Entregado", "Cancelado"].includes(status)) return disabledAction("Anular", Ico.ban)
          return (
            <button
              type="button"
              title="Anular (queda «Cancelado»)"
              aria-label={`Anular pedido ${String(orderRow?.[0] ?? "")}`}
              aria-haspopup="dialog"
              onClick={() => cancelOrder(rowIndex)}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg hover:opacity-80"
              style={{ color: C.red, background: `${C.red}15` }}
            >
              {Ico.ban}
            </button>
          )
        })()}
        {section === "perdidas" && (() => {
          const lossRow = rows.perdidas?.[rowIndex]
          const canReturn =
            canDo(section, "EDITAR") &&
            String(lossRow?.[5] ?? "").startsWith("Compra a ") &&
            !isReturnedLoss(lossRow) &&
            !isLossPurchaseAnnulled(lossRow)
          if (!canReturn) return disabledAction("Devolver a compra", Ico.undo)
          return (
            <button
              type="button"
              title="Devolver a compra"
              aria-label={`Devolver a compra ${String(lossRow?.[0] ?? "")}`}
              aria-haspopup="dialog"
              onClick={() => {
                openView(section, rowIndex)
                setLossReturnError("")
                setLossReturnQty(String(parseFloat(String(lossRow?.[1] ?? "")) || ""))
                setLossReturnReason("")
              }}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg hover:opacity-80"
              style={{ color: "#2E7D60", background: "rgba(46,125,96,0.12)" }}
            >
              {Ico.undo}
            </button>
          )
        })()}
        {cfg.statusIndex !== undefined && section !== "produccion" && (() => {
          const statusRow = rows[section]?.[rowIndex]
          const entity = String(statusRow?.[0] ?? "registro")
          const active = isStatusActive(statusRow?.[cfg.statusIndex!] ?? "Activo")
          if (!canDo(section, "ELIMINAR")) {
            return disabledAction(active ? "Anular" : "Reactivar", active ? Ico.ban : Ico.undo)
          }
          // Protected (administrador role, superadmin): the window explains why
          const locked = !!statusRow && (isStatusLocked(section, statusRow) || isPrincipalAdmin)
          // Audit rule: an annulled purchase or sale is never reactivated (a new one is created instead)
          if (!active && !locked && ["compras", "ventas", "devoluciones"].includes(section)) return null
          return active || locked ? (
            <button
              type="button"
              title={locked ? "No se puede anular: ver motivo" : "Anular"}
              aria-label={locked ? `Ver por qué no se puede anular ${entity}` : `Anular ${entity}`}
              aria-haspopup="dialog"
              onClick={() => setAnulTarget({ section, idx: rowIndex })}
              className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                locked ? "cursor-help opacity-50 hover:opacity-90" : "cursor-pointer hover:opacity-80"
              }`}
              style={{ color: C.red, background: `${C.red}12` }}
            >
              {Ico.ban}
            </button>
          ) : (
            <button
              type="button"
              title="Reactivar"
              aria-label={`Reactivar ${entity}`}
              onClick={() =>
                section === "usuarios"
                  ? setAnulTarget({ section, idx: rowIndex, reactivate: true })
                  : toggleStatus(section, rowIndex, cfg.statusIndex!)
              }
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg hover:opacity-80"
              style={{ color: "#2E7D60", background: "rgba(46,125,96,0.12)" }}
            >
              {Ico.undo}
            </button>
          )
        })()}
        {cfg.statusIndex !== undefined ? (
          section === "producto" ? (
            canDo(section, "ELIMINAR") ? deleteButton : disabledAction("Eliminar", Ico.trash)
          ) : // Production orders aren't deleted (no button at all)
            ["ventas", "compras", "devoluciones", "produccion"].includes(section) ? null : (
            canDo(section, "ELIMINAR") &&
            !isPrincipalAdmin &&
            !noDelete
              ? deleteButton
              : disabledAction("Eliminar", Ico.trash)
          )
        ) : section === "perdidas" || section === "pedidos" ? null : noDelete ? (
          canDo(section, "ELIMINAR") ? (
            isAnulled ? (
              <button
                type="button"
                title="Reactivar"
                aria-label="Reactivar"
                onClick={() => reactivate(section, rowIndex)}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg hover:opacity-80"
                style={{ color: "#2E7D60", background: "rgba(46,125,96,0.12)" }}
              >
                {Ico.undo}
              </button>
            ) : (
              <button
                type="button"
                title="Anular"
                aria-label="Anular"
                aria-haspopup="dialog"
                onClick={() => setAnulTarget({ section, idx: rowIndex })}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg hover:opacity-80"
                style={{ color: C.red, background: `${C.red}12` }}
              >
                {Ico.ban}
              </button>
            )
          ) : disabledAction(isAnulled ? "Reactivar" : "Anular", isAnulled ? Ico.undo : Ico.ban)
        ) : canDo(section, "ELIMINAR") && !isPrincipalAdmin ? (
          deleteButton
        ) : (
          disabledAction("Eliminar", Ico.trash)
        )}
      </div>
    )
  }

  return (
    <div className="min-w-0">
      <div className="mb-4 flex min-w-0 flex-wrap items-center gap-2">
        <div
          className="search-control flex w-full min-w-0 items-center gap-2 rounded-full px-3 py-2 sm:w-72"
        >
          <span className="flex-shrink-0">
            {Ico.search}
          </span>
          <input
            ref={searchInputRef}
            key={`search-${section}`}
            placeholder="Buscar..."
            value={search[section] || ""}
            onChange={(event) => {
              setSearch((current) => ({
                ...current,
                [section]: event.target.value,
              }))
              setP(0)
            }}
            className="min-w-0 flex-1 bg-transparent text-xs outline-none"
          />
          {search[section] && (
            <button
              type="button"
              aria-label="Limpiar búsqueda"
              onClick={() => {
                setSearch((current) => ({ ...current, [section]: "" }))
                setP(0)
              }}
              className="search-clear flex-shrink-0 cursor-pointer"
            >
              ×
            </button>
          )}
        </div>
        {filterGroups.length > 0 && (
          <select
            value={filterValue}
            onChange={(event) => {
              setTableFilter((current) => ({ ...current, [section]: event.target.value }))
              setP(0)
            }}
            aria-label="Filtrar la lista"
            data-filtered={Boolean(filterValue)}
            className="admin-filter-control h-[38px] cursor-pointer px-3 text-xs outline-none"
          >
            <option value="">Filtrar: todos</option>
            {section === "insumos" && <option value="low::1">⚠ Solo stock bajo</option>}
            {filterGroups.map((group) => (
              <optgroup key={group.index} label={group.label}>
                {group.values.map((value) => (
                  <option key={value} value={`${group.index}::${value}`}>
                    {value}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        )}
        {isProductionList && (
          <div
            className="flex items-center gap-1.5 rounded-xl px-3 py-1.5"
            style={{ background: prodDay ? `${C.mustard}18` : t.input, border: `1px solid ${prodDay ? C.mustard : t.inputB}` }}
          >
            <label htmlFor="production-day" className="text-xs font-semibold" style={{ color: prodDay ? C.mustard : t.muted }}>
              Día
            </label>
            <input
              id="production-day"
              type="date"
              value={prodDay}
              max={getCurrentDateTimeParts().date}
              onChange={(event) => {
                const today = getCurrentDateTimeParts().date
                setProdDay(event.target.value > today ? today : event.target.value)
                setP(0)
              }}
              className="cursor-pointer bg-transparent text-xs outline-none"
              style={{ color: t.text }}
            />
            {prodDay !== getCurrentDateTimeParts().date && (
              <button
                type="button"
                onClick={() => {
                  setProdDay(getCurrentDateTimeParts().date)
                  setP(0)
                }}
                className="cursor-pointer rounded-lg px-2 py-0.5 text-[11px] font-bold"
                style={{ background: `${C.mustard}18`, color: C.mustard }}
              >
                Hoy
              </button>
            )}
            {prodDay && (
              <button
                type="button"
                aria-label="Ver todos los días"
                title="Ver todos los días"
                onClick={() => {
                  setProdDay("")
                  setP(0)
                }}
                className="cursor-pointer px-1 text-sm"
                style={{ color: t.muted }}
              >
                ×
              </button>
            )}
          </div>
        )}
        {/* Short search on the left, action buttons pushed to the right */}
        <div className="hidden sm:block sm:flex-1" />
        {section === "perdidas" && (
          <span
            className="rounded-xl px-3 py-2 text-xs font-semibold"
            style={{ background: `${C.red}10`, color: C.red }}
            title="Cantidad perdida × costo unitario actual de cada insumo (sin lo devuelto a compra)"
          >
            Valor perdido: {fmt(Math.round(filtered.reduce((sum, { row }) => sum + lossValue(row), 0)))}
          </span>
        )}
        {section === "insumos" && <PurchaseProjection t={t} />}
        {!noExp && (
          <button
            type="button"
            onClick={exportRows}
            className="flex h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-medium cursor-pointer"
            style={{
              background: t.card,
              border: `1px solid ${t.inputB}`,
              color: t.text,
            }}
          >
            {Ico.download} Exportar
          </button>
        )}
        {canDo(section, "CREAR") && (
          <button
            type="button"
            onClick={() => openAdd(section)}
            className="flex h-[38px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold cursor-pointer hover:opacity-90"
            style={{ background: "var(--brand-gold-gradient)", color: "var(--brand-gold-ink)" }}
          >
            {Ico.plus} Nuevo
          </button>
        )}
      </div>
      {section === "devoluciones" && canDo("pedidos", "VER") && pendingReturnOrders.length > 0 && (
        <section className="mb-4 space-y-2 rounded-xl border p-3" style={{ borderColor: t.border, background: t.card }}>
          <h3 className="text-sm font-bold" style={{ color: t.text }}>Solicitudes de clientes pendientes</h3>
          {pendingReturnOrders.map((request) => {
            const orderIndex = (rows.pedidos || []).findIndex((row) => String(row[0]) === request.id)
            const sale = (rows.ventas || []).find((row) => String(row[9]) === request.id && !saleReturnBlock(row))
            return (
              <div key={request.id} className="flex flex-wrap items-start justify-between gap-2 border-t py-2 text-sm" style={{ borderColor: t.border, color: t.text }}>
                <div className="min-w-0 break-words">
                  <div className="font-semibold">{request.id} · {request.client}</div>
                  <div className="text-xs" style={{ color: t.muted }}>{request.reason}</div>
                  {request.exchange && <div className="text-xs font-semibold">Cambio por {request.exchange.product} · crédito {fmt(request.exchange.credit)} · cobrar {fmt(request.exchange.difference)}</div>}
                  {request.products?.map((line) => <div key={line.lineId} className="text-xs">{line.quantity} × {line.name}{line.note ? ` · ${line.note}` : ""}</div>)}
                </div>
                <div className="flex flex-wrap gap-3">
                  {orderIndex >= 0 && (
                    <button type="button" className="cursor-pointer text-xs font-semibold underline" onClick={() => openView("pedidos", orderIndex)}>
                      Ver pedido
                    </button>
                  )}
                  {request.exchange && canDo("pedidos", "EDITAR") && canDo("devoluciones", "CREAR") && (
                    <button type="button" className="cursor-pointer text-xs font-semibold underline" onClick={() => approveReturnExchange(request.id, request.exchange!.difference)}>
                      Aprobar cambio
                    </button>
                  )}
                  {!request.exchange && sale && canDo("devoluciones", "CREAR") && (
                    <button
                      type="button"
                      className="cursor-pointer text-xs font-semibold underline"
                      style={{ color: C.mustard }}
                      onClick={() => {
                        openAdd("devoluciones")
                        setFormData((current) => ({ ...current, "1": String(sale[0]), "3": request.reason }))
                      }}
                    >
                      Registrar devolución
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </section>
      )}
      {quickTabs.length > 0 && (
        <div role="radiogroup" aria-label="Filtro rápido" className="-mt-1 mb-4 flex flex-wrap gap-1.5">
          {[{ label: "Todos", test: () => true }, ...quickTabs].map((tab) => {
            const on = (quickTab?.label ?? "Todos") === tab.label
            const count = beforeStatus.filter(({ row }) => tab.test(row)).length
            return (
              <button
                key={tab.label}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => {
                  setQuickFilter((current) => ({ ...current, [section]: tab.label === "Todos" ? "" : tab.label }))
                  setP(0)
                }}
                className="flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
                style={
                  on
                    ? { background: "var(--brand-gold-gradient)", color: "var(--brand-gold-ink)", border: `1px solid ${C.mustard}` }
                    : { background: t.input, color: t.muted, border: `1px solid ${t.inputB}` }
                }
              >
                {tab.label}
                <span className="rounded-full px-1.5 text-[10px] font-bold" style={{ background: on ? "rgba(255,255,255,0.25)" : t.card }}>
                  {count}
                </span>
              </button>
            )
          })}
        </div>
      )}
      {isProductionList && (
        // One button per status with how many orders it has (for the search and day chosen)
        <div role="radiogroup" aria-label="Filtrar por estado" className="-mt-1 mb-4 flex flex-wrap gap-1.5">
          {[["", "Todos"] as const, ...PRODUCTION_STATUSES.map((status) => [status, status] as const)].map(([value, label]) => {
            const on = prodStatus === value
            const count = value ? beforeStatus.filter(({ row }) => orderStatus(row) === value).length : beforeStatus.length
            const badge = value ? badgeSt(value) : null
            return (
              <button
                key={label}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => {
                  setProdStatus(value)
                  setP(0)
                }}
                className="flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
                style={
                  on
                    ? { background: "var(--brand-gold-gradient)", color: "var(--brand-gold-ink)", border: `1px solid ${C.mustard}` }
                    : { background: t.input, color: t.muted, border: `1px solid ${t.inputB}` }
                }
              >
                {badge && !on && <span className="h-2 w-2 rounded-full" style={{ background: badge.color }} />}
                {label}
                <span className="rounded-full px-1.5 text-[10px] font-bold" style={{ background: on ? "rgba(255,255,255,0.25)" : t.card }}>
                  {count}
                </span>
              </button>
            )
          })}
        </div>
      )}

      <div
        className="min-w-0 overflow-hidden rounded-2xl"
        style={{ background: t.card, border: `1px solid ${t.border}` }}
      >
        <div className="hidden min-[1180px]:block">
          <table className="w-full table-auto text-xs tabular-nums">
            <colgroup>
              {isProducto && <col style={{ width: "60px" }} />}
              {Array.from({ length: columnCount }, (_, index) => (
                <col key={index} />
              ))}
              {/* Ver, Editar, (Anular), Eliminar: 32 px per button so they fit in one row */}
              <col style={{ width: cfg.statusIndex !== undefined && section !== "produccion" ? "140px" : "108px" }} />
            </colgroup>
            <thead style={{ color: "var(--admin-heading-gold)" }}>
              <tr
                style={{
                  borderBottom: `1px solid ${t.border}`,
                  background: t.cardAlt,
                }}
              >
                {isProducto && (
                  <th
                    scope="col"
                    className="px-2 py-3 text-left text-[10px] font-bold uppercase tracking-wide"
                  >
                    Img
                  </th>
                )}
                {Array.from({ length: columnCount }, (_, index) => (
                  <th
                    key={index}
                    scope="col"
                    className="px-2 py-3 text-left align-top text-[10px] font-bold uppercase leading-tight tracking-wide break-words [overflow-wrap:anywhere]"
                  >
                    {visibleColumns[index] || `Dato ${index + 1}`}
                  </th>
                ))}
                <th
                  scope="col"
                  className="px-2 py-3 text-right text-[10px] font-bold uppercase tracking-wide"
                >
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody>
              {/* Still reading this module from the backend: grey shimmering rows instead of "Sin registros" */}
              {pageRows.length === 0 && !loadedSections.has(section) && syncIdIndex(section) !== undefined &&
                Array.from({ length: 5 }, (_, i) => (
                  <tr key={`skeleton-${i}`} aria-hidden="true" style={{ borderBottom: `1px solid ${t.border}` }}>
                    <td colSpan={columnCount + (isProducto ? 2 : 1)} className="px-4 py-3.5">
                      <div className="flex items-center gap-4">
                        {[38, 22, 16, 12].map((w, j) => (
                          <div key={j} className="admin-skeleton h-3 rounded-full" style={{ width: `${w - i * 2}%` }} />
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              {pageRows.length === 0 && (loadedSections.has(section) || syncIdIndex(section) === undefined) && (
                <tr>
                  <td
                    colSpan={columnCount + (isProducto ? 2 : 1)}
                    className="px-4 py-12 text-center text-sm"
                    style={{ color: t.subtle }}
                  >
                    {emptyState}
                  </td>
                </tr>
              )}
              {pageRows.map(({ row, index: originalIndex }, rowIndex) => {
                // Voided: marked in this session, or saved as «Anulado/Anulada» in its status (stays after reloading)
                const isAnulled = anulSet.has(originalIndex) || (cfg.statusIndex !== undefined && ["Anulado", "Anulada"].includes(String(row[cfg.statusIndex] ?? "")))
                const isPrincipalAdmin =
                  section === "usuarios" && String(row[8] ?? "") === "Principal"
                const isLow =
                  section === "insumos" &&
                  Number(row[4]) <= Number(row[5])
                const isSupplyProduct =
                  (section === "insumos" && String(row[7]).toLowerCase() === "sí") ||
                  (section === "producto" && isSupplyProductRow(row))
                const isLocalClient =
                  section === "clientes" &&
                  String(row[6]).toLowerCase() === "sí"
                const isSuperAdmin = isSuperAdminRow(section, row)
                const displayCellIndexes = getDisplayCellIndexes(row)
                const displayCells = getDisplayCells(row)
                return (
                  <tr
                    key={originalIndex}
                    className={
                      savedHighlight?.section === section && savedHighlight.key && String(row[0] ?? "") === savedHighlight.key
                        ? "admin-row-saved"
                        : undefined
                    }
                    style={{
                      borderBottom:
                        rowIndex < pageRows.length - 1
                          ? `1px solid ${t.border}`
                          : "none",
                      opacity: isAnulled ? 0.45 : 1,
                      background: isLow ? "rgba(165,65,49,0.06)" : "transparent",
                      boxShadow: isLow ? `inset 3px 0 0 ${C.red}` : undefined,
                    }}
                    onMouseEnter={(event) =>
                      (event.currentTarget.style.background = isLow
                        ? "rgba(165,65,49,0.12)"
                        : t.hover)
                    }
                    onMouseLeave={(event) =>
                      (event.currentTarget.style.background = isLow
                        ? "rgba(165,65,49,0.06)"
                        : "transparent")
                    }
                  >
                    {isProducto && (
                      <td className="px-2 py-3 align-top">
                        <div
                          className="h-10 w-10 flex-shrink-0 overflow-hidden rounded-lg"
                          style={{ background: t.input }}
                        >
                          {renderProductImage(originalIndex, row)}
                        </div>
                      </td>
                    )}
                    {displayCells.map((cell, cellIndex) => {
                      const rowCellIndex = displayCellIndexes[cellIndex]
                      const displayCell = formatDisplayCell(cell, rowCellIndex, row)
                      return (
                        <td
                          key={rowCellIndex}
                          className="min-w-0 px-2 py-3 align-top text-xs leading-snug break-words [overflow-wrap:anywhere]"
                        >
                          {rowCellIndex === cfg.statusIndex && !isPrincipalAdmin ? (
                            renderStatusControl(originalIndex, rowCellIndex)
                          ) : isProducto && rowCellIndex === 2 && isSodaName(row[0]) ? (
                            renderSodaPrice(row)
                          ) : section === "cat-producto" && rowCellIndex === 1 ? (
                            renderCategoryProductCount(row)
                          ) : cellIndex === 0 && (isSupplyProduct || isLocalClient || isSuperAdmin || isLow || section === "cat-insumos") ? (
                            <div className="min-w-0">
                              {renderCellValue(cell, true, isLow)}
                              {renderNameChips(row, isLow, isSupplyProduct, isLocalClient, isSuperAdmin)}
                            </div>
                          ) : (
                            renderCellValue(
                              displayCell,
                              cellIndex === 0,
                              isLow,
                              section === "usuarios" && rowCellIndex === 0 && isPrincipalAdmin,
                            )
                          )}
                        </td>
                      )
                    })}
                    <td className="px-2 py-3 align-top">
                      {renderActions(originalIndex, isAnulled)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <div className="min-[1180px]:hidden">
          {pageRows.length === 0 ? (
            <div
              className="px-4 py-12 text-center text-sm"
              style={{ color: t.subtle }}
            >
              {emptyState}
            </div>
          ) : (
            pageRows.map(({ row, index: originalIndex }, rowIndex) => {
              // Voided: marked in this session, or saved as «Anulado/Anulada» in its status (stays after reloading)
              const isAnulled = anulSet.has(originalIndex) || (cfg.statusIndex !== undefined && ["Anulado", "Anulada"].includes(String(row[cfg.statusIndex] ?? "")))
              const isPrincipalAdmin =
                section === "usuarios" && String(row[8] ?? "") === "Principal"
              const isLow =
                section === "insumos" &&
                Number(row[4]) <= Number(row[5])
              const isSupplyProduct =
                (section === "insumos" && String(row[7]).toLowerCase() === "sí") ||
                (section === "producto" && isSupplyProductRow(row))
              const isLocalClient =
                section === "clientes" &&
                String(row[6]).toLowerCase() === "sí"
              const isSuperAdmin = isSuperAdminRow(section, row)
              const displayCellIndexes = getDisplayCellIndexes(row)
              const displayCells = getDisplayCells(row)
              return (
                <article
                  key={originalIndex}
                  className="min-w-0 p-3 sm:p-4"
                  style={{
                    borderBottom:
                      rowIndex < pageRows.length - 1
                        ? `1px solid ${t.border}`
                        : "none",
                    opacity: isAnulled ? 0.45 : 1,
                    background: isLow ? "rgba(165,65,49,0.06)" : "transparent",
                    boxShadow: isLow ? `inset 3px 0 0 ${C.red}` : undefined,
                  }}
                >
                  <div className="flex min-w-0 items-start gap-2">
                    {isProducto && (
                      <div
                        className="h-11 w-11 flex-shrink-0 overflow-hidden rounded-xl"
                        style={{ background: t.input }}
                      >
                        {renderProductImage(originalIndex, row)}
                      </div>
                    )}
                    <div className="min-w-0 flex-1 text-sm font-semibold leading-snug break-words [overflow-wrap:anywhere]">
                      {renderCellValue(displayCells[0] ?? "—", true, isLow)}
                      {renderNameChips(row, isLow, isSupplyProduct, isLocalClient, isSuperAdmin)}
                    </div>
                    {renderActions(originalIndex, isAnulled)}
                  </div>
                  <dl className="mt-3 grid min-w-0 grid-cols-[minmax(0,6.5rem)_minmax(0,1fr)] gap-x-3 gap-y-2">
                    {displayCells.slice(1).map((cell, cellIndex) => {
                      const visibleIndex = cellIndex + 1
                      const rowCellIndex = displayCellIndexes[visibleIndex]
                      return (
                        <div key={rowCellIndex} className="contents">
                          <dt
                            className="min-w-0 text-[11px] font-semibold leading-snug break-words [overflow-wrap:anywhere]"
                            style={{ color: t.subtle }}
                          >
                            {visibleColumns[visibleIndex] ||
                              `Dato ${visibleIndex + 1}`}
                          </dt>
                          <dd
                            className="min-w-0 text-xs leading-snug break-words [overflow-wrap:anywhere]"
                            style={{ fontWeight: 500 }}
                          >
                            {rowCellIndex === cfg.statusIndex && !isPrincipalAdmin ? (
                              renderStatusControl(originalIndex, rowCellIndex)
                            ) : isProducto && rowCellIndex === 2 && isSodaName(row[0]) ? (
                              renderSodaPrice(row)
                            ) : section === "cat-producto" && rowCellIndex === 1 ? (
                              renderCategoryProductCount(row)
                            ) : (
                              renderCellValue(
                                formatDisplayCell(cell, rowCellIndex, row),
                              )
                            )}
                          </dd>
                        </div>
                      )
                    })}
                  </dl>
                </article>
              )
            })
          )}
        </div>

        <div
          className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
          style={{ borderTop: `1px solid ${t.border}` }}
        >
          <span className="text-xs" style={{ color: t.muted }}>
            {filtered.length} {filtered.length === 1 ? "registro" : "registros"} · Página {cur + 1} de {totalPages}
          </span>
          <div className="flex flex-wrap justify-end gap-1">
            <button
              type="button"
              disabled={cur === 0}
              onClick={() => setP(cur - 1)}
              className="pagination-control h-8 w-8 rounded-full text-xs cursor-pointer disabled:cursor-default disabled:opacity-30"
              style={{ background: t.input, color: t.muted }}
            >
              ←
            </button>
            {visiblePages.map((index) => (
              <button
                key={index}
                type="button"
                onClick={() => setP(index)}
                className="pagination-control h-8 w-8 rounded-full text-xs font-semibold cursor-pointer"
                aria-current={index === cur ? "page" : undefined}
                style={{
                  background: index === cur ? "var(--brand-gold-gradient)" : "transparent",
                  color: index === cur ? "var(--brand-gold-ink)" : t.muted,
                }}
              >
                {index + 1}
              </button>
            ))}
            <button
              type="button"
              disabled={cur >= totalPages - 1}
              onClick={() => setP(cur + 1)}
              className="pagination-control h-8 w-8 rounded-full text-xs cursor-pointer disabled:cursor-default disabled:opacity-30"
              style={{ background: t.input, color: t.muted }}
            >
              →
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
