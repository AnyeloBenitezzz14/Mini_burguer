import { Fragment } from "react"
import { MOD_CFG, NATURAL_SUPPLIER_KEYS, PAGE_VIEWS, NATURAL_SUPPLIER_VIEW_KEYS, nextPaymentStatus, PURCHASE_ENTITIES, RETURNED_LOSS, STOCK_ORIGIN } from "@/features/admin/config/modules"
import { DB_SYNC } from "@/features/admin/services/sync.service"
import { derivePedidoPayment, isActiveStatus, isAdminRole, isSupplyProductRow, productionTimes, isCounterClientRow, isNaturalSupplier, isReturnedLoss, isStaffRole, parseMainSupplies, parseMixedPurchasePack, parsePurchaseLines, saleTypeOf, supplierDocument } from "@/features/admin/utils/rows"
import { ADDITION_PRODUCT, PRODUCTS, SAUCES, SODA_PRODUCT, SODA_RE, allMenuProducts, currentCategory, isHitDrink, isSodaName, isStockedExtra, sodaImage } from "@/features/menu/data/products"
import { loadOrders, proofSrc } from "@/features/orders/services/orders.service"
import { APPROVAL_MIN, ORDER_STEPS, isSplitModality, isTransferPaymentMethod, panelPaymentLabel } from "@/features/orders/utils/orders"
import FieldError from "@/shared/components/FieldError"
import UserHistory from "@/features/admin/components/UserHistory"
import ProductCategoryIcon from "@/features/admin/components/ProductCategoryIcon"
import SuggestInput from "@/features/admin/components/SuggestInput"
import { Ico } from "@/shared/components/icons"
import ZoomableImage from "@/shared/components/ZoomableImage"
import ProofImage from "@/features/orders/components/ProofImage"
// A payment proof, zoomed: as big as the screen allows, so its reference and amount can be read
const PROOF_ZOOM = "h-[90vh] w-[94vw] object-contain"
import { FIRST_DAY, MAX_PRICE } from "@/shared/constants"
import { C, badgeSt } from "@/shared/styles/theme"
import type { AddressParts, AdminOrderLine, FieldType, ProductionItem, Row, TechnicalIngredient } from "@/shared/types"
import { ADDRESS_VIAS, HOUSING, composeAddress } from "@/shared/utils/address"
import { fmt, formatDateLabel, normalizeName, splitNames, toDecimal } from "@/shared/utils/format"
import { convertQty, convertibleUnits, packOf, qtyLabel } from "@/shared/utils/units"
import { downloadCsv } from "@/shared/utils/csv"
import { normalizeDocumentInput, normalizePhoneInput } from "@/shared/utils/validation"
import type { AdminPanelState } from "@/features/admin/types"
import type { ReactNode } from "react"

// Called as a plain function ({CRUDModal()}), not <CRUDModal />: a component
// declared inside AdminPanel is a new type on every render, which remounted the
// form on each keystroke and dropped input focus. Keep hooks out of here.
// inline: the order form (new / edit pedido) is a page inside the module, not a floating window
export default function CRUDModal(adminState: AdminPanelState, inline = false): ReactNode {
  const {
    ORDER_TO_PRODUCTION,
    PNC_UNITS,
    RolesPermMatrix,
    anulled,
    approveOrderForProduction,
    isCourier,
    canCollectAtDoor,
    isHomeDelivery,
    collectedAtDoor,
    amountDue,
    courierCash,
    setCourierCash,
    deliverOrder,
    markPaidAtShop,
    canDo,
    clientFormError,
    closeModal,
    openView,
    requestCloseModal,
    discardAsk,
    setDiscardAsk,
    costOf,
    fileInputRef,
    formData,
    formFieldErrors,
    formReturn,
    formValidationAttempted,
    getAdminOrderLines,
    getAutoTechVersion,
    getAvailableInsumos,
    getAvailableProductos,
    productBlock,
    getCurrentDateTimeParts,
    getNonconformingItemUnit,
    getNonconformingItems,
    getNonconformingProductOptions,
    getPreparationSteps,
    getProductRecipe,
    getProductionOrderItems,
    getRequiredFormKeys,
    getSaleOrderLines,
    getSupplierPurchases,
    handleFile,
    imgPreview,
    isLossOfPurchase,
    isLossPurchaseAnnulled,
    isRequiredField,
    isStatusActive,
    lossDraft,
    lossError,
    lossPickerOpen,
    lossPickerQuery,
    lossReturnError,
    lossReturnQty,
    lossReturnReason,
    lossReturnSaving,
    lossValue,
    modal,
    openAdd,
    openChildForm,
    openEdit,
    openProductionPnc,
    orderDetailOpen,
    parseProductionHistory,
    parsePurchaseItems,
    paymentProofDraft,
    receivedAmount,
    proofOf,
    pedidoAdditionsFor,
    pedidoOrderLines,
    pedidoProductCategory,
    pedidoProductQuantity,
    pedidoProductSearch,
    prodImgs,
    pedidoProductoSelect,
    pedidoSearchOpen,
    pncManual,
    pncOrderPick,
    productionAdditionParentId,
    productionFormError,
    productionItemEdit,
    productionItemQuantity,
    productionItemUnit,
    productionItems,
    productionKind,
    productionProductSelect,
    productionSearch,
    productionSelectedSauces,
    purchaseConfirmOpen,
    purchaseFormError,
    purchaseItemEdit,
    purchaseItemPrice,
    purchaseItemQty,
    purchaseItemPack,
    purchaseFlavors,
    purchaseMixedEdit,
    purchaseItemSelect,
    purchaseLabel,
    purchaseLossMax,
    purchaseNotice,
    purchaseSupplySearch,
    returnLossToPurchase,
    rows,
    tableOrder,
    viewStep,
    saleReturnBlock,
    saveModal,
    saveError,
    saving,
    sellerName,
    setClientOrderStatus,
    setFormData,
    setFormFieldErrors,
    setImgPreview,
    setLossDraft,
    setLossError,
    setLossPickerOpen,
    setLossPickerQuery,
    setLossReturnError,
    setLossReturnQty,
    setLossReturnReason,
    setModal,
    setOrderDetailOpen,
    setOrderPayment,
    setPaymentProofDraft,
    setPaymentRejectionError,
    setPaymentRejectionReason,
    setPaymentRejectionTarget,
    setPedidoAdditionsFor,
    setPedidoOrderLines,
    setPedidoProductCategory,
    setPedidoProductQuantity,
    setPedidoProductSearch,
    setPedidoProductoSelect,
    setPedidoSearchOpen,
    setPncManual,
    setPncOrderPick,
    setProductionAdditionParentId,
    setProductionFormError,
    setProductionItemEdit,
    setProductionItemQuantity,
    setProductionItemUnit,
    setProductionItems,
    setProductionKind,
    setProductionProductSelect,
    setProductionSearch,
    setProductionSelectedSauces,
    setPurchaseConfirmOpen,
    setPurchaseFormError,
    setPurchaseItemEdit,
    setPurchaseItemPrice,
    setPurchaseItemPack,
    setPurchaseFlavors,
    setPurchaseMixedEdit,
    setSupplyPriceDraft,
    saveSupplySalePrice,
    supplyPriceDraft,
    setPurchaseItemQty,
    setPurchaseItemSelect,
    setPurchaseNotice,
    setPurchaseSupplySearch,
    setQuickClientError,
    setQuickClientErrors,
    setQuickClientForm,
    setQuickClientOpen,
    setRows,
    setSection,
    setSupplierPickerOpen,
    setSupplierPickerQuery,
    setSupplierSupplyOpen,
    setSupplierSupplySearch,
    setSupplyFormError,
    setSupplySuppliers,
    setTechnicalIngredientQuantity,
    setTechnicalIngredientSearch,
    setTechnicalIngredientSelect,
    setTechnicalIngredientUnit,
    setTechnicalIngredients,
    setTechnicalSheetError,
    setTechnicalSheetOpen,
    setTechnicalStepDraft,
    setTechnicalStepEdit,
    setTechnicalSteps,
    shownFieldError,
    sodaOptions,
    sodaProductRow,
    stockMoves,
    stockOf,
    supplierPickerOpen,
    supplierPickerQuery,
    supplierSupplyOpen,
    supplierSupplySearch,
    supplyDetail,
    supplySuppliers,
    syncRow,
    t,
    technicalIngredientQuantity,
    technicalIngredientSearch,
    technicalIngredientSelect,
    technicalIngredientUnit,
    technicalIngredients,
    technicalSheetError,
    technicalSheetOpen,
    technicalStepDraft,
    technicalStepEdit,
    technicalSteps,
    updateAdminField,
    user,
    validateManagedForm,
  } = adminState
  if (!modal.mode) return null
  // Big forms (new / edit) open as a page in their module (AdminLayout shows it where the table goes), with
  // «← Módulo» to go back and the save bar fixed at the bottom; details and small forms stay floating
  const PAGE_FORMS: Record<string, string> = {
    pedidos: "Pedidos",
    producto: "Productos",
    compras: "Compras",
    produccion: "Órdenes de producción",
    insumos: "Insumos",
    proveedores: "Proveedores",
  }
  const choosingSupplierType = modal.section === "proveedores" && modal.mode === "add" && !formData["15"]
  const asPage = !!PAGE_FORMS[modal.section] && (modal.mode !== "view" || PAGE_VIEWS.includes(modal.section)) && !choosingSupplierType
  if (asPage !== inline) return null
  const cfg = MOD_CFG[modal.section]
  if (!cfg) return null
  const isView = modal.mode === "view"
  const isRoles = modal.section === "roles"
  const isProduct = modal.section === "producto"
  const isProductCategory = modal.section === "cat-producto"
  const isPedido = modal.section === "pedidos"
  const isPurchase = modal.section === "compras"
  const isSupply = modal.section === "insumos"
  // "Lo preparamos nosotros" checked: on wide screens the ficha técnica goes beside the insumo's fields (no long scroll)
  const sheetBeside = isSupply && modal.mode !== "view" && String(formData["7"] ?? "").toLowerCase() === "sí"
  const isProduction = modal.section === "produccion"
  const isPnc = modal.section === "producto-no-conforme"
  const isSales = modal.section === "ventas"
  // Order and sale details open as a side panel: the list stays in view and ↑ ↓ go to the next one
  // A sale's detail is a centered window like every other detail; its body scrolls inside it
  const isSaleView = modal.mode === "view" && isSales
  // «1 de 8 ↑ ↓»: step through the list without closing (orders in their centered window, sales in the side panel)
  const hasStepper = modal.mode === "view" && (modal.section === "pedidos" || isSales)
  const sideOrder = hasStepper ? tableOrder.current[modal.section] ?? [] : []
  const sidePosition = modal.idx === null ? -1 : sideOrder.indexOf(modal.idx)
  const isReturns = modal.section === "devoluciones"
  const isClient = modal.section === "clientes"
  const isSupplier = modal.section === "proveedores"
  const isUser = modal.section === "usuarios"
  const row = modal.idx !== null ? rows[modal.section]?.[modal.idx] : null
  const fallbackProductPhoto =
    isView && row
      ? (() => {
          const normalizedRowName = normalizeName(String(row[0] ?? ""))
          const shortName = normalizedRowName
            .replace(/^hamburguesa\s+/, "")
            .replace(/^perro\s+/, "")
            .replace(/^perra\s+/, "")
          const catalogMatch =
            allMenuProducts().find((product) => normalizeName(product.name) === normalizedRowName) ??
            allMenuProducts().find((product) => normalizeName(product.name) === shortName) ??
            allMenuProducts().find((product) => normalizeName(`Hamburguesa ${product.name}`) === normalizedRowName)
          if (catalogMatch?.img) return catalogMatch.img
          const match =
            PRODUCTS.find((product) => normalizeName(product.name) === shortName) ??
            PRODUCTS.find((product) => {
              const catalogName = normalizeName(product.name)
              return catalogName.length > 3 && (normalizedRowName.includes(catalogName) || catalogName.includes(shortName))
            })
          return match?.img ?? ""
        })()
      : ""
  const isPrincipalAdminUser =
    isUser && String(row?.[8] ?? "") === "Principal"
  // The Administrador role keeps every permission: its name can't change, so its matrix can't be unlocked by renaming it
  const isAdminRoleRow = isRoles && isAdminRole(row?.[0])
  const orderDetails = isPedido ? getAdminOrderLines(row || undefined) : []
  const saleOrderLines = getSaleOrderLines(isSales ? row : null)
  const saleOrderIndex = isSales
    ? rows.pedidos?.findIndex((order) => order[0] === row?.[9]) ?? -1
    : -1
  // Purchase module (Compras) gets a compact 2-column form and a formatted detail view
  // Modules with the compact form: narrow 2-column modal, titled by entity,
  // formatted detail view ("isPurchaseModule" started with Compras, now shared)
  const purchaseEntity = PURCHASE_ENTITIES[modal.section]
  // Title noun for modules outside PURCHASE_ENTITIES («Detalle del producto», not «Ver detalle»)
  const entityName = ({ producto: "producto", usuarios: "usuario" } as Record<string, string>)[modal.section] ?? "registro"
  const isPurchaseModule = !!purchaseEntity
  // Sellers: active staff users (from the backend) plus whoever is logged in
  const sellerOptions = [
    ...new Set([
      sellerName,
      ...(rows.usuarios || []).filter((r) => isActiveStatus(r[5]) && isStaffRole(r[3])).map((r) => String(r[0])),
    ]),
  ].filter(Boolean)
  // Loss responsible: active staff (not clients), plus whoever is logged in and the saved value
  const staffOptions = [
    ...new Set([
      sellerName,
      ...(rows.usuarios || []).filter((r) => isStaffRole(r[3]) && isActiveStatus(r[5])).map((r) => String(r[0])),
      String(formData["3"] ?? ""),
    ]),
  ].filter(Boolean)
  const namesOf = (sec: string) =>
    (rows[sec] || []).map((r) => String(r[0] ?? "")).filter(Boolean)
  // Sections whose first field is a name/main choice that reads better full width
  const WIDE_FIRST_FIELD = ["cat-insumos", "proveedores", "compras", "perdidas", "cat-producto", "clientes", "pedidos"]
  const isWideField = (f: FieldType) =>
    // A purchase's supplier shares its row with the date (shorter fields, less scrolling)
    (f.key === "0" && !isPurchase && (WIDE_FIRST_FIELD.includes(modal.section) || !isSupplier)) ||
    f.type === "textarea" ||
    (isSales && f.key === "8") ||
    f.type === "checkbox" ||
    (modal.section === "proveedores" && (f.key === "5" || f.key === "7")) ||
    (modal.section === "perdidas" && f.key === "10") ||
    (modal.section === "clientes" && f.key === "5")
  const splitList = (value: string) =>
    value.split(",").map((item) => item.trim()).filter(Boolean)
  const supplyInfo = (name: string) =>
    (rows.insumos || []).find((supply) => String(supply[0]) === name)
  const allSauces = () => [...new Set([
    ...SAUCES,
    ...(rows.producto || [])
      .filter((product) => normalizeName(String(product[1] ?? "")) === "salsas" && isActiveStatus(product[4]))
      .map((product) => String(product[0])),
  ])]
  // Insumos the supplier sells (supplier row[7]), limited to insumos that still exist
  const supplierSupplies = (supplierName: string) => {
    const supplier = (rows.proveedores || []).find((p) => String(p[0]) === supplierName)
    // A soda can be bought before it exists as an insumo (the purchase creates it)
    return splitList(String(supplier?.[7] ?? "")).filter(
      (name) => supplyInfo(name) || isStockedExtra(name),
    )
  }
  // Categories a supplier sells: those of the insumos it already has (from its purchases or its card)
  const supplierCategories = (supplierName: string) =>
    [...new Set(supplierSupplies(supplierName).map((name) => currentCategory(String(supplyInfo(name)?.[1] ?? "").trim())).filter(Boolean))]
  // What a purchase can buy: the active insumos of the supplier's categories (all of them for a new supplier),
  // plus the sodas it already sells
  const purchaseSupplies = (supplierName: string) => {
    const categories = supplierCategories(supplierName)
    return [...new Set([
      ...(rows.insumos || [])
        .filter((i) => isActiveStatus(i[12]) && (!categories.length || categories.includes(currentCategory(String(i[1] ?? "").trim()))))
        .map((i) => String(i[0])),
      ...supplierSupplies(supplierName).filter(isStockedExtra),
    ])].sort((a, b) => a.localeCompare(b, "es"))
  }
  const renderSupplyGroups = (names: string[], className: string, onRemove?: (name: string) => void, locked: string[] = []) => {
    const groups = new Map<string, string[]>()
    names.forEach((name) => {
      const category = currentCategory(String(supplyInfo(name)?.[1] ?? "").trim()) || (isSodaName(name) ? "Bebidas" : isStockedExtra(name) ? ADDITION_PRODUCT : "Sin categoría")
      groups.set(category, [...(groups.get(category) || []), name])
    })
    return (
      <div className={`grid gap-2 ${className}`}>
        {[...groups].sort(([a], [b]) => a.localeCompare(b)).map(([category, list]) => (
          <div key={category} className="min-w-0 rounded-xl px-3 py-2" style={{ background: t.input, border: `1px solid ${t.border}` }}>
            <div className="mb-1.5 flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wide" style={{ color: t.muted }}>
              <span className="min-w-0 truncate">{category}</span>
              <span>{list.length}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {list.sort((a, b) => a.localeCompare(b)).map((name) =>
                onRemove && locked.includes(name) ? (
                  <span
                    key={name}
                    title="Ya tiene compras a este proveedor: no se puede quitar"
                    className="flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                    style={{ background: `${C.mustard}18`, color: C.mustard }}
                  >
                    {name} <span aria-label="Con compras">🔒</span>
                  </span>
                ) : onRemove ? (
                  <button
                    key={name}
                    type="button"
                    onClick={() => onRemove(name)}
                    aria-label={`Quitar ${name}`}
                    className="flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                    style={{ background: `${C.mustard}18`, color: C.mustard }}
                  >
                    {name} <span aria-hidden="true">×</span>
                  </button>
                ) : (
                  <span key={name} className="rounded-full px-2.5 py-0.5 text-xs font-semibold" style={{ background: `${C.mustard}18`, color: C.mustard }}>
                    {name}
                  </span>
                ),
              )}
            </div>
          </div>
        ))}
      </div>
    )
  }
  const supplierDetail = (r: Row) => {
    const v = (i: number) => String(r[i] ?? "").trim() || "—"
    const natural = isNaturalSupplier(r[15])
    const supplies = splitList(String(r[7] ?? ""))
    const status = String(r[6] ?? "")
    const doc = supplierDocument(r)
    // Any purchase (even annulled) keeps the supplier from being deleted
    const purchases = getSupplierPurchases(String(r[0] ?? ""))
    const purchasesTotal = purchases.reduce((sum, p) => sum + (Number(p[4]) || 0), 0)
    const sectionTitle = (title: string) => (
      <h4 className="mb-2.5 text-[10px] font-bold uppercase tracking-wider" style={{ color: C.mustard, fontFamily: "League Spartan, sans-serif" }}>
        {title}
      </h4>
    )
    const purchasesNote = purchases.length
      ? "Como tiene compras registradas, este proveedor no se puede eliminar."
      : "No tiene compras registradas: se puede eliminar si ya no lo necesitas."
    const statusBadge = status && (
      <span
        className="rounded-full px-2.5 py-1 text-[10px] font-semibold"
        style={{ background: badgeSt(status)?.bg ?? t.input, color: badgeSt(status)?.color ?? t.muted }}
      >
        {status}
      </span>
    )
    if (!natural) {
      const iconTile = (icon: React.ReactNode, size = "h-8 w-8") => (
        <span
          className={`flex ${size} flex-shrink-0 items-center justify-center rounded-lg`}
          style={{ background: `${C.mustard}14`, color: C.mustard }}
        >
          {icon}
        </span>
      )
      const line = (icon: React.ReactNode, label: string, value: string) => (
        <div className="flex min-w-0 items-center gap-3">
          {iconTile(icon)}
          <div className="min-w-0">
            <div className="text-[11px]" style={{ color: t.muted }}>{label}</div>
            <div className="truncate text-sm" title={value} style={{ color: value === "—" ? t.muted : t.text }}>{value}</div>
          </div>
        </div>
      )
      const card = (title: string, children: React.ReactNode) => (
        <div className="flex min-w-0 flex-col gap-2.5 rounded-xl px-4 py-3" style={{ border: `1px solid ${t.border}` }}>
          {sectionTitle(title)}
          {children}
        </div>
      )
      const contactInitials =
        v(4) === "—" ? "?" : v(4).split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase()
      return (
        <div className="flex min-w-0 flex-col gap-3 sm:col-span-2 lg:col-span-4">
          <div className="flex flex-wrap items-center gap-3 rounded-xl px-4 py-3" style={{ background: t.cardAlt }}>
            {iconTile(Ico.shopping, "h-11 w-11")}
            <div className="min-w-0 flex-1">
              <div className="break-words text-base font-semibold" style={{ color: t.text }}>{v(0)}</div>
              <div className="text-xs" style={{ color: t.muted }}>
                Persona jurídica · NIT <span style={{ color: t.text }}>{v(1)}</span>
              </div>
            </div>
            {statusBadge}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {card("Datos de la empresa", (
              <>
                {line(Ico.phone, "Teléfono", v(3))}
                {line(Ico.mail, "Correo", v(2))}
                {line(Ico.mapPin, "Dirección", v(5))}
              </>
            ))}
            {card("Persona de contacto", (
              <>
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-xs font-semibold"
                    style={{ background: "var(--brand-gold-gradient)", color: "var(--brand-gold-ink)" }}
                  >
                    {contactInitials}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-sm" style={{ color: t.text }}>{v(4)}</div>
                    <div className="truncate text-[11px]" style={{ color: t.muted }}>
                      {v(14) === "—" ? "Sin cargo" : v(14)} · {doc}
                    </div>
                  </div>
                </div>
                {line(Ico.phone, "Teléfono", v(12))}
                {line(Ico.mail, "Correo", v(13))}
              </>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="min-w-0 rounded-xl px-4 py-3 sm:col-span-2" style={{ border: `1px solid ${t.border}` }}>
              {sectionTitle(`Insumos que suministra (${supplies.length})`)}
              {supplies.length ? (
                renderSupplyGroups(supplies, "sm:grid-cols-2")
              ) : (
                <span className="text-sm" style={{ color: t.muted }}>Sin insumos asignados.</span>
              )}
            </div>
            {card("Compras", (
              <>
                {line(Ico.cart, "Compras registradas", String(purchases.length))}
                <div className="flex min-w-0 items-center gap-3">
                  {iconTile(Ico.cash)}
                  <div className="min-w-0">
                    <div className="text-[11px]" style={{ color: t.muted }}>Total comprado</div>
                    <div className="truncate text-base font-semibold" style={{ color: C.mustard }}>{fmt(purchasesTotal)}</div>
                  </div>
                </div>
                <p className="mt-auto border-t pt-2 text-[11px] leading-snug" style={{ color: t.muted, borderColor: t.border }}>
                  {purchasesNote}
                </p>
              </>
            ))}
          </div>
        </div>
      )
    }
    // Label above value, two per row: light and easy to scan
    const block = (title: string, items: [string, string][]) => (
      <div className="min-w-0 rounded-xl px-4 py-3" style={{ border: `1px solid ${t.border}` }}>
        {sectionTitle(title)}
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5">
          {items.map(([label, value]) => (
            <div key={label} className={`min-w-0 ${label === "Dirección" || label === "Correo" ? "col-span-2" : ""}`}>
              <dt className="text-[11px]" style={{ color: t.muted }}>{label}</dt>
              <dd className="break-words text-sm" style={{ color: value === "—" ? t.muted : t.text }}>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    )
    return (
      <div className="flex min-w-0 flex-col gap-3 sm:col-span-2 lg:col-span-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-3" style={{ background: t.cardAlt }}>
          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-wider" style={{ color: t.muted }}>
              Persona natural
            </div>
            <div className="break-words text-base font-semibold" style={{ color: t.text }}>{v(0)}</div>
          </div>
          {statusBadge}
        </div>
        {block("Datos de la persona", [
          ["Documento", doc],
          ["Teléfono", v(3)],
          ["Correo", v(2)],
          ["Dirección", v(5)],
        ])}
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="min-w-0 rounded-xl px-4 py-3 sm:col-span-2" style={{ border: `1px solid ${t.border}` }}>
            {sectionTitle(`Insumos que suministra (${supplies.length})`)}
            {supplies.length ? (
              renderSupplyGroups(supplies, "")
            ) : (
              <span className="text-sm" style={{ color: t.muted }}>Sin insumos asignados.</span>
            )}
          </div>
          <div className="grid content-start grid-cols-2 gap-3 rounded-xl px-4 py-3 text-sm" style={{ background: t.input }}>
            <div>
              <div className="text-xs font-semibold" style={{ color: t.muted }}>Compras registradas</div>
              <div className="text-lg font-bold" style={{ color: t.text }}>{purchases.length}</div>
            </div>
            <div>
              <div className="text-xs font-semibold" style={{ color: t.muted }}>Total comprado</div>
              <div className="text-lg font-bold" style={{ color: C.mustard }}>{fmt(purchasesTotal)}</div>
            </div>
            <div className="col-span-2 text-xs" style={{ color: t.muted }}>
              {purchasesNote}
            </div>
          </div>
        </div>
      </div>
    )
  }
  // Profit of one unit of a product: its price minus what its insumos cost
  const renderProfit = (price: number, cost: number) => {
    const profit = price - cost
    const margin = price > 0 ? Math.round((profit / price) * 100) : 0
    const good = profit > 0
    return (
      <div className="rounded-xl px-3 py-3" style={{ background: good ? "rgba(46,125,96,0.08)" : `${C.red}0d`, border: `1px solid ${good ? "rgba(46,125,96,0.25)" : `${C.red}30`}` }}>
        <div className="mb-2 text-[10px] font-bold uppercase tracking-wider" style={{ color: good ? "#2E7D60" : C.red, fontFamily: "League Spartan, sans-serif" }}>
          Ganancias por unidad
        </div>
        {price > 0 ? (
          <div className="grid grid-cols-3 gap-2 text-center">
            {([
              ["Precio de venta", fmt(price), t.text],
              ["Costo de insumos", fmt(Math.round(cost)), t.text],
              ["Ganancia", `${fmt(Math.round(profit))} (${margin}%)`, good ? "#2E7D60" : C.red],
            ] as const).map(([label, value, color]) => (
              <div key={label} className="min-w-0">
                <div className="text-[11px]" style={{ color: t.muted }}>{label}</div>
                <div className="break-words text-sm font-semibold" style={{ color }}>{value}</div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs" style={{ color: t.muted }}>Ponle precio al producto para ver la ganancia.</p>
        )}
        {price > 0 && !good && (
          <p className="mt-2 text-[11px]" style={{ color: C.red }}>El precio no cubre el costo de los insumos.</p>
        )}
      </div>
    )
  }
  const formatViewValue = (f: FieldType, raw: string) => {
    if (!raw || raw === "—") return "—"
    // Same date format as the tables: "20 nov 2026"
    if (f.type === "date") return formatDateLabel(raw)
    if (f.type === "number" && /costo|subtotal|total/i.test(f.label)) return fmt(Number(raw))
    if (isSupply && f.key === "6") return `${Number(raw).toLocaleString("es-CO")} ${String(row?.[14] || "und")} por paquete`
    if (isSupply && ["4", "5"].includes(f.key))
      return `${Number(raw).toLocaleString("es-CO")} ${String(row?.[2] ?? "")}`.trim()
    return raw
  }
  const statusValue =
    cfg.statusIndex !== undefined && row ? String(row[cfg.statusIndex] ?? "") : ""
  const dataFields = cfg.fields.filter((f) => f.type !== "image")
  const isAdditionForm = isProduct && !isView && formData["1"] === ADDITION_PRODUCT
  const isSupplyProductView = isProduct && isView && isSupplyProductRow(row ?? undefined)
  // The insumo behind a producto de insumo shown in Productos (same record, managed in Insumos)
  const supplyRowOfProduct = isSupplyProductView ? (rows.insumos || []).find((r) => String(r[0]) === String(row?.[0])) : undefined
  const hideProductTechnicalSheet = isSupplyProductView
  const showSupplyTechnicalSheet =
    isSupply &&
    String(isView ? row?.[7] : formData["7"]).toLowerCase() === "sí"
  const supplierFieldKeys = !isSupplier || !isNaturalSupplier(isView ? row?.[15] : formData["15"])
    ? null
    : isView
      ? NATURAL_SUPPLIER_VIEW_KEYS
      : NATURAL_SUPPLIER_KEYS
  const naturalSupplierForm = !!supplierFieldKeys
  // A company supplier being written: six columns, company (left three) · contact (right three), three rows each
  const companySupplierForm = isSupplier && !isView && !!formData["15"] && !naturalSupplierForm
  const SUPPLIER_TYPES = [
    { value: "Persona jurídica", icon: Ico.shopping, hint: "Empresa con NIT y una persona de contacto" },
    { value: "Persona natural", icon: Ico.user, hint: "Una persona que vende con su documento de identidad" },
  ]
  const chosenSupplierType = isSupplier && !isView ? SUPPLIER_TYPES.find((type) => type.value === formData["15"]) : undefined
  const formDataFields = supplierFieldKeys
    ? supplierFieldKeys.map((key) => dataFields.find((field) => field.key === key)!)
    : isProduction
    ? dataFields.filter((field) => !["0", "1", "3", "4"].includes(field.key))
    : isPnc
      ? dataFields.filter((field) => !["0", "1", "2", "6"].includes(field.key))
    : isSupply
      ? dataFields.filter(
          (field) =>
            // "Stock actual" isn't entered when creating: it starts at 0
            !(modal.mode === "add" && field.key === "4") &&
            // How much its package brings (any unit); «14» (the package's unit) is always the insumo's own
            field.key !== "14" &&
            // The unit cost is set by each purchase (its unit price): only the detail shows it
            !(modal.mode !== "view" && field.key === "3") &&
            (!["8", "9", "10", "11", "15", "16"].includes(field.key) || showSupplyTechnicalSheet),
        )
    : isUser
      ? dataFields.filter(
          (field) =>
            // The new user receives a provisional password by e-mail (blank on edit = keep it)
            !(modal.mode === "add" && field.key === "6"),
        )
      : modal.section === "domicilios" && modal.mode === "edit"
        ? dataFields.filter((field) => field.key !== "0")
      : dataFields
  const productMainFields = isProduct
    ? dataFields.filter(
        (field) => ["0", "1", "2", "3", "10", ...(formData["1"] === SODA_PRODUCT ? ["14"] : [])].includes(field.key),
      )
    : dataFields
  // A drink (category «Bebidas») is a finished product: no ficha técnica, its own compact layout
  const isDrinkForm = isProduct && !isView && formData["1"] === SODA_PRODUCT
  const isDrinkView = isProduct && isView && row?.[1] === SODA_PRODUCT
  // The product form fields (name, category, price, description): left column, or right for a drink
  const renderProductFields = () => (
    <div className={isView ? "hidden" : `grid gap-3 sm:grid-cols-2 ${isAdditionForm || isDrinkForm ? "lg:grid-flow-row-dense lg:grid-cols-3" : ""}`}>
    {productMainFields.map((f) => {
      if (isView) return null
      const val = isView
        ? String(row ? (row[Number(f.key)] ?? "—") : "—")
        : formData[f.key] || ""
      // Categories come only from "Categ. Producto" (active), deduplicated
      // ignoring case/accents so the same category never appears twice
      const productFieldOptions =
        f.key === "1"
          ? [
              ...(rows["cat-producto"] || [])
                .filter((category) => String(category[2] ?? "Activa").toLowerCase() !== "inactiva")
                .map((category) => String(category[0] ?? "").trim())
                .filter(Boolean),
              "Producto de insumo",
            ]
              .filter(
                (name, index, all) =>
                  all.findIndex((other) => normalizeName(other) === normalizeName(name)) === index,
              )
              .sort((a, b) => a.localeCompare(b))
          : f.options
      return (
        <div
          key={f.key}
          className={`flex min-w-0 flex-col gap-1.5 ${
            f.key === "0" || f.key === "3"
              ? isAdditionForm ? "sm:col-span-2 lg:col-span-1" : isDrinkForm ? "sm:col-span-2 lg:col-span-3" : "sm:col-span-2"
              : ""
          }`}
        >
          <label
            className="text-xs font-semibold"
            style={{ color: shownFieldError(f.key) ? C.red : "var(--admin-heading-gold)" }}
          >
            {f.key === "0" && formData["1"] === SODA_PRODUCT && !isView ? "Nombre (sabor o marca si es gaseosa)" : f.label}
            {(isRequiredField(f.key) ||
              getRequiredFormKeys(modal.section, formData, modal.mode).includes(f.key)) && " *"}
          </label>
          {isView ? (
            <div
              className="w-full min-w-0 px-3.5 py-2.5 rounded-xl text-sm"
              style={{ background: t.input, color: t.text }}
            >
              {val}
            </div>
          ) : f.type === "select" ? (
            <select
              value={val}
              disabled={isPedido && f.key === "7"}
              onChange={(e) =>
                updateAdminField(modal.section, f.key, e.target.value)
              }
              onBlur={() =>
                getRequiredFormKeys(modal.section, formData, modal.mode).includes(f.key) &&
                setFormFieldErrors(validateManagedForm(modal.section, formData, modal.mode))
              }
              aria-invalid={!!formFieldErrors[f.key]}
              className="w-full min-w-0 px-3.5 py-2.5 rounded-xl text-sm outline-none cursor-pointer"
              title={
                isPedido && f.key === "7"
                  ? "El pago solo cambia al aprobar o rechazar el comprobante en el detalle del pedido."
                  : undefined
              }
              style={{
                background: t.input,
                border: `1.5px solid ${formFieldErrors[f.key] ? C.red : t.inputB}`,
                color: val ? t.text : t.muted,
                opacity: isPedido && f.key === "7" ? 0.7 : 1,
              }}
            >
              <option value="">Selecciona...</option>
              {productFieldOptions?.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          ) : f.type === "textarea" ? (
            <textarea
              value={val}
              onChange={(e) =>
                updateAdminField(modal.section, f.key, e.target.value)
              }
              onBlur={() =>
                getRequiredFormKeys(modal.section, formData, modal.mode).includes(f.key) &&
                setFormFieldErrors(validateManagedForm(modal.section, formData, modal.mode))
              }
              aria-invalid={!!formFieldErrors[f.key]}
              rows={isAdditionForm ? 4 : isPurchaseModule || isProduct ? 2 : 3}
              placeholder={isAdditionForm && f.key === "3" ? "Ingredientes, cantidad y cómo se sirve" : undefined}
              className="w-full min-w-0 px-3.5 py-2.5 rounded-xl text-sm outline-none resize-none"
              style={{
                background: t.input,
                border: `1.5px solid ${formFieldErrors[f.key] ? C.red : t.inputB}`,
                color: t.text,
              }}
            />
          ) : f.key === "2" && normalizeName(String(formData["1"] ?? "")) === "salsas" ? (
            // Sauces are always free: no price to type (saved as 0)
            <div
              className="w-full min-w-0 px-3.5 py-2.5 rounded-xl text-sm font-semibold"
              style={{ background: t.cardAlt, border: `1.5px dashed ${t.inputB}`, color: "#2E7D60" }}
              title="Las salsas no tienen costo para el cliente"
            >
              Gratis ($0)
            </div>
          ) : (
            <input
              type={f.type}
              value={val}
              onChange={(e) =>
                updateAdminField(modal.section, f.key, e.target.value)
              }
              onBlur={() =>
                getRequiredFormKeys(modal.section, formData, modal.mode).includes(f.key) &&
                setFormFieldErrors(validateManagedForm(modal.section, formData, modal.mode))
              }
              aria-invalid={!!formFieldErrors[f.key]}
              className="w-full min-w-0 px-3.5 py-2.5 rounded-xl text-sm outline-none"
              style={{
                background: t.input,
                border: `1.5px solid ${formFieldErrors[f.key] ? C.red : t.inputB}`,
                color: t.text,
              }}
            />
          )}
          <FieldError msg={shownFieldError(f.key) || formFieldErrors[f.key]} />
          {/* A soda is "Gaseosa <sabor> (<tamaño>)": its size goes right under the flavour */}
          {f.key === "0" && !isView && formData["1"] === SODA_PRODUCT && (
            <label className="mt-1 flex flex-col gap-1.5 text-xs font-semibold" style={{ color: formFieldErrors.sodaSize ? C.red : t.muted }}>
              Tamaño (solo gaseosas)
              <SuggestInput
                t={t}
                value={formData.sodaSize ?? ""}
                onChange={(v) => {
                  setFormData((current) => ({ ...current, sodaSize: v }))
                  setFormFieldErrors((current) => ({ ...current, sodaSize: "" }))
                }}
                options={[...new Set((rows.producto || []).flatMap((p) => (p[1] === SODA_PRODUCT ? [SODA_RE.exec(String(p[0]))?.[2] ?? ""] : [])))].filter(Boolean)}
                empty="Tamaño nuevo: se guarda tal cual"
                placeholder="Ej: Personal, 1.5 L, 3 L"
                className="w-full min-w-0 rounded-xl px-3.5 py-2.5 text-sm font-normal outline-none"
                style={{ background: t.input, border: `1.5px solid ${formFieldErrors.sodaSize ? C.red : t.inputB}`, color: t.text }}
              />
              <FieldError msg={formFieldErrors.sodaSize} />
              <span className="text-[11px] font-normal">
                {String(formData.sodaSize ?? "").trim()
                  ? `Se guarda como «Gaseosa ${String(formData["0"] || "sabor").trim()} (${String(formData.sodaSize).trim()})» y aparece en las gaseosas de la tienda.`
                  : "Sin tamaño se guarda tal cual (otra bebida) y no aparece en las gaseosas de la tienda."}
              </span>
            </label>
          )}
        </div>
      )
    })}
    {isAdditionForm && (
      <div
        className="flex items-start gap-3 rounded-xl px-4 py-3 text-xs sm:col-span-2 lg:col-span-3"
        style={{ background: `${C.mustard}0d`, border: `1px solid ${C.mustard}30`, color: t.muted }}
      >
        <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg" style={{ background: `${C.mustard}18`, color: C.mustard }}>
          {Ico.plus}
        </span>
        <span>
          <strong className="block text-sm" style={{ color: t.text }}>Una adición se suma a un plato y se cobra aparte</strong>
          Indica qué ingredientes incluye la adición, el tamaño de la porción y cómo se prepara o se sirve.
        </span>
      </div>
    )}
    </div>
  )
  const productTechFields = isProduct
    ? dataFields.filter((field) => ["5", "6", "7", "8"].includes(field.key))
    : []
  const rowOffset = cfg.autoId ? 1 : 0
  // A new order shows every product: the ones that can't be ordered now go last, with a red ribbon saying why
  const availableProductos = isPedido
    ? [...new Set((rows.producto || []).map((row) => String(row[0] ?? "").trim()).filter(Boolean))].sort(
        (a, b) =>
          Number(!!productBlock(rows.producto?.find((p) => p[0] === a))) - Number(!!productBlock(rows.producto?.find((p) => p[0] === b))) ||
          a.localeCompare(b),
      )
    : []
  const availableProductionProducts = isProduction
    ? getAvailableProductos()
    : []
  const availablePncDamagedItems = isPnc ? getNonconformingProductOptions() : []
  const availableItemOptions = isProduction
    ? availableProductionProducts
    : availablePncDamagedItems
  const clientOptions = [...(rows.clientes || [])]
    .filter((client) => isActiveStatus(client[7]))
    .sort((a, b) => Number(isCounterClientRow("clientes", b)) - Number(isCounterClientRow("clientes", a)))
    .map((client) => String(client[0] ?? ""))
    .filter(Boolean)
  // Client's document ("CC 1036…"), shown next to the name and searchable in the client search boxes
  const clientDocOf = (name: string) => {
    const c = (rows.clientes || []).find((r) => String(r[0] ?? "") === name)
    return c && String(c[2] ?? "").trim() ? `${String(c[1] ?? "").trim()} ${String(c[2]).trim()}`.trim() : ""
  }
  const clientSuggestions = (names: string[]) => names.map((name) => ({ value: name, hint: clientDocOf(name) || undefined }))

  const handleSupplyCheckboxToggle = () => {
    setFormData((current) => {
      const enabled =
        String(current["7"] ?? "No").toLowerCase() === "sí"
      if (enabled) {
        return {
          ...current,
          "7": "No",
          "8": "",
          "9": "",
          "10": "",
          "11": "",
        }
      }
      // Sheet name is filled from the insumo name on save if left empty
      return {
        ...current,
        "7": "Sí",
        "8": "",
        "9": "v1.0",
        "10": "",
        "11": "",
      }
    })
    setSupplyFormError("")
  }

  // Proof only matters for transfers (cash / pay at the store = contraentrega): in the order's right column
  const pedidoProof = isPedido && !isView && formData["3"] === "Transferencia" ? (
    <div className={"flex min-w-0 flex-col gap-2 sm:col-span-2 lg:order-5"}>
      {isView ? (
        paymentProofDraft ? (
          <ProofImage src={paymentProofDraft} alt="Comprobante de pago" className="max-h-64 w-full rounded-xl object-contain" />
        ) : (
          <div className="rounded-xl px-4 py-6 text-center text-xs" style={{ background: t.input, color: t.muted }}>El cliente todavía no ha subido un comprobante.</div>
        )
      ) : (
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border-2 border-dashed px-3 py-2" style={{ borderColor: t.inputB }}>
          {paymentProofDraft && <ProofImage src={paymentProofDraft} alt="Comprobante de pago" className="h-16 w-20 flex-shrink-0 rounded-lg object-cover" zoomClassName={PROOF_ZOOM} />}
          <button type="button" onClick={() => document.getElementById("payment-proof-input")?.click()} className="cursor-pointer text-xs font-semibold" style={{ color: C.mustard }}>{paymentProofDraft ? "Cambiar comprobante" : "Subir comprobante de pago (imagen o PDF)"}</button>
          <input id="payment-proof-input" type="file" accept="image/png,image/jpeg,image/webp,application/pdf" className="hidden" onChange={(event) => {
            const file = event.target.files?.[0]
            if (!file) return
            if (file.type === "application/pdf") {
              setPaymentProofDraft(URL.createObjectURL(file))
            } else {
              const reader = new FileReader()
              reader.onload = (loadEvent) => {
                if (loadEvent.target?.result) setPaymentProofDraft(String(loadEvent.target.result))
              }
              reader.readAsDataURL(file)
            }
          }} />
          {modal.mode !== "add" && <input type="url" placeholder="O pega una URL del comprobante" value={paymentProofDraft.startsWith("data:") ? "" : paymentProofDraft} onChange={(event) => setPaymentProofDraft(event.target.value)} className="min-w-0 flex-1 rounded-lg px-3 py-2 text-xs" style={{ background: t.input, border: `1px solid ${t.inputB}`, color: t.text }} />}
        </div>
      )}
    </div>
  ) : null

  // How an order is paid (order and sale details): each part (transfer / cash) with its amount and state, how much is
  // in and whether it's complete. A sale with no order was paid in full at the counter.
  const paymentSummary = (order: Row | undefined, sale?: Row) => {
    const shop = order ? loadOrders().find((o) => o.id === String(order[0])) : undefined
    const total = Number(order?.[6] ?? sale?.[7]) || 0
    const status = order ? String(order[8] || "Pendiente") : "Pagado"
    const modality = String(order?.[5] ?? "")
    const method = String(order?.[4] ?? sale?.[5] ?? "")
    const split = isSplitModality(modality)
    const mixed = modality === "Mixto" || String(sale?.[5]) === "Mixto"
    const bank = shop?.pago && shop.pago !== "Efectivo" ? shop.pago : "Transferencia"
    // What was really paid when it isn't the whole: the deposit, the transfer part, or what the client had paid when
    // the panel changed the products (store order: abono; panel order: cell 14)
    const deposited = Number(shop?.deposit) || Number(order?.[14]) || 0
    const transfer = split
      ? deposited || Math.ceil(total / 2)
      : isTransferPaymentMethod(method) || mixed ? deposited || total : 0
    const rest = Math.max(0, total - transfer)
    const paid = status === "Pagado" ? Math.max(total, deposited) : status === "Abonado" ? deposited || transfer : 0
    const stateColor = (state: string) => (["Verificada", "Cobrado"].includes(state) ? "#2E7D60" : state === "Rechazada" ? C.red : "var(--admin-heading-gold)")
    const parts = [
      ...(transfer > 0
        ? [{ label: `Por ${bank}`, amount: transfer, state: ["Abonado", "Pagado"].includes(status) ? "Verificada" : status === "Rechazado" ? "Rechazada" : status === "Pendiente de verificación" ? "Por verificar" : "Pendiente" }]
        : []),
      ...(rest > 0 ? [{ label: mixed || method === "Efectivo" ? "En efectivo" : "Saldo al recibir", amount: rest, state: status === "Pagado" ? "Cobrado" : "Al recibir" }] : []),
    ]
    const fill = total > 0 ? Math.round((paid / total) * 100) : 0
    return (
      <div className="rounded-2xl px-4 py-3" style={{ border: `1px solid ${t.border}` }}>
        <div className="mb-2 flex items-baseline justify-between gap-2">
          <h4 className="text-[10px] font-bold uppercase tracking-wider" style={{ color: C.mustard, fontFamily: "League Spartan, sans-serif" }}>Pago</h4>
          <span className="text-xs font-semibold" style={{ color: t.text }}>
            {mixed ? `Mixto: ${bank} + efectivo` : split ? `${bank} (abono) + saldo` : method || "—"}
          </span>
        </div>
        <div className="flex flex-col gap-1.5 text-sm">
          {parts.map((part) => (
            <div key={part.label} className="flex items-center justify-between gap-3">
              <span style={{ color: t.muted }}>{part.label}</span>
              <span className="flex items-center gap-2">
                <span className="font-semibold tabular-nums" style={{ color: t.text }}>{fmt(part.amount)}</span>
                <span className="rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ background: "color-mix(in srgb, currentColor 12%, transparent)", color: stateColor(part.state) }}>
                  {part.state}
                </span>
              </span>
            </div>
          ))}
        </div>
        <div className="mt-2.5 h-1.5 overflow-hidden rounded-full" style={{ background: t.input }}>
          <div className="h-full rounded-full" style={{ width: `${Math.min(100, fill)}%`, background: paid >= total ? "#2E7D60" : "var(--admin-heading-gold)" }} />
        </div>
        <div className="mt-1.5 flex items-baseline justify-between gap-2 text-xs">
          <span style={{ color: t.muted }}>Pagado {fmt(paid)} de {fmt(total)}</span>
          <span className="font-bold" style={{ color: paid === total ? "#2E7D60" : C.red }}>
            {paid > total ? `Devolver ${fmt(paid - total)} al cliente` : paid === total ? "✓ Pagado completo" : `Falta ${fmt(total - paid)}`}
          </span>
        </div>
      </div>
    )
  }
  // Insumo detail, right column: its stock moves and its purchases as sections that open and close; each header
  // sums up everything, the detail lists the latest 15 moves (the only list that scrolls) and the latest 6
  // purchases, and «Exportar historial» downloads all of them for Excel
  const supplyHistory = (row: Row, withPurchases: boolean) => {
    const unit = String(row[2] ?? "und")
    const stock = Number(row[4]) || 0
    const moves = stockMoves?.id === String(row[DB_SYNC.insumos.idIndex]) ? stockMoves.rows : null
    const name = normalizeName(row[0])
    const dateField = MOD_CFG.compras.fields.find((field) => field.key === "1")!
    const lines = (rows.compras || [])
      .flatMap((purchase) =>
        parsePurchaseItems(purchase[6])
          .filter((item) => normalizeName(item.name) === name)
          .map((item) => ({
            supplier: String(purchase[0] ?? ""),
            date: String(purchase[1] ?? ""),
            annulled: String(purchase[5]) === "Anulado",
            quantity: Number(item.quantity) || 0,
            unitPrice: Number(item.unitPrice) || 0,
            total: item.total,
          })),
      )
      .sort((x, y) => y.date.localeCompare(x.date))
    const bought = lines.filter((l) => !l.annulled)
    const n = (value: number) => value.toLocaleString("es-CO")
    const inQty = (moves ?? []).filter((m) => Number(m.cantidad) > 0).reduce((sum, m) => sum + Number(m.cantidad), 0)
    const outQty = (moves ?? []).filter((m) => Number(m.cantidad) < 0).reduce((sum, m) => sum + Math.abs(Number(m.cantidad)), 0)
    const balanced = !moves?.length || Math.abs(Number(moves[0].stock_resultante) - stock) < 0.001
    const section = (open: boolean, title: string, summary: ReactNode, badge: ReactNode, list: ReactNode) => (
      <details open={open} className="group overflow-hidden rounded-xl" style={{ background: t.input, border: `1px solid ${t.border}` }}>
        <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold" style={{ color: t.text }}>{title}</span>
            <span className="block truncate text-xs" style={{ color: t.muted }}>{summary}</span>
          </span>
          {badge}
          <span className="flex-shrink-0 transition-transform group-open:rotate-180" style={{ color: t.muted }}>{Ico.chevDown}</span>
        </summary>
        <div className="border-t" style={{ borderColor: t.border }}>{list}</div>
      </details>
    )
    const MOVES_SHOWN = 15
    const PURCHASES_SHOWN = 6
    const exportHistory = () =>
      downloadCsv(`historial-${String(row[0]).trim().replace(/[^\p{L}\p{N}]+/gu, "-").toLowerCase()}.csv`, [
        [`Historial de ${String(row[0])}`],
        [],
        ...(withPurchases
          ? [
              ["Compras"],
              ["Fecha", "Proveedor", "Cantidad", "Unidad", "Precio unitario", "Total", "Estado"],
              ...lines.map((l) => [l.date.slice(0, 10), l.supplier, l.quantity, unit, l.unitPrice, l.total, l.annulled ? "Anulada" : "Vigente"]),
              [],
            ]
          : []),
        ["Movimientos de stock"],
        ["Fecha", "Origen", "Referencia", "Cantidad", "Unidad", "Stock resultante"],
        ...(moves ?? []).map((m) => [String(m.fecha), STOCK_ORIGIN[String(m.origen)] ?? String(m.origen), String(m.referencia ?? ""), Number(m.cantidad), unit, Number(m.stock_resultante)]),
      ])
    // «compras» is feminine, «movimientos» masculine
    const moreNote = (shown: number, total: number, what: string, fem: boolean) =>
      total > shown ? (
        <p className="border-t px-4 py-2 text-[11px]" style={{ borderColor: t.border, color: t.muted }}>
          Se ven {fem ? "las" : "los"} {shown} más recientes de {n(total)} {what}.{" "}
          {total - shown === 1 ? (fem ? "La otra está" : "El otro está") : `${fem ? "Las otras" : "Los otros"} ${n(total - shown)} están`} en «Exportar historial».
        </p>
      ) : null
    return (
      <>
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: t.text, fontFamily: "League Spartan, sans-serif" }}>Historial</h4>
          <button
            type="button"
            onClick={exportHistory}
            disabled={moves === null && !lines.length}
            title="Descarga todas las compras y movimientos de este insumo para abrirlos en Excel"
            className="flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50"
            style={{ background: t.card, border: `1px solid ${t.inputB}`, color: t.text }}
          >
            {Ico.download} Exportar historial
          </button>
        </div>
        {section(
          // Open for a bought insumo; closed under the recipe of one made here (the header already sums it up)
          withPurchases,
          "Movimientos de stock",
          moves === null
            ? stockMoves?.error || "Cargando…"
            : moves.length === 0
              ? "Todavía no tiene movimientos"
              : `${n(moves.length)} ${moves.length === 1 ? "movimiento" : "movimientos"} · entró +${n(inQty)} ${unit} · salió −${n(outQty)} ${unit} · último ${String(moves[0].fecha).slice(0, 10)}`,
          moves && moves.length > 0 ? (
            <span
              className="flex-shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold"
              title={balanced ? "El último movimiento deja el stock que tiene" : `El historial dice ${n(Number(moves[0].stock_resultante))} ${unit}`}
              style={balanced ? { background: "rgba(46,125,96,0.12)", color: "#2E7D60" } : { background: `${C.red}14`, color: C.red }}
            >
              {balanced ? "✓ Cuadra" : "⚠ Descuadre"}
            </span>
          ) : null,
          moves && moves.length > 0 ? (
            <>
            <div className="max-h-72 overflow-y-auto px-4" style={{ scrollbarWidth: "thin" }}>
              {moves.slice(0, MOVES_SHOWN).map((m, i) => {
                const qty = Number(m.cantidad)
                return (
                  <div
                    key={String(m.id_movimiento)}
                    className={`flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 py-2 text-xs ${i ? "border-t" : ""}`}
                    style={{ borderColor: t.border }}
                  >
                    <span className="min-w-0" style={{ color: t.text }}>
                      <strong>{STOCK_ORIGIN[String(m.origen)] ?? String(m.origen)}</strong>
                      {m.referencia ? ` · ${String(m.referencia)}` : ""}
                      <span style={{ color: t.muted }}> · {String(m.fecha)}</span>
                    </span>
                    <span className="tabular-nums" style={{ color: t.muted }}>
                      <strong style={{ color: qty >= 0 ? "#2E7D60" : C.red }}>
                        {qty >= 0 ? "+" : "−"}{n(Math.abs(qty))} {unit}
                      </strong>{" "}
                      → {n(Number(m.stock_resultante))} {unit}
                    </span>
                  </div>
                )
              })}
            </div>
            {moreNote(MOVES_SHOWN, moves.length, "movimientos", false)}
            </>
          ) : (
            <p className="px-4 py-3 text-xs" style={{ color: t.muted }}>{moves === null ? stockMoves?.error || "Cargando…" : "Todavía no tiene movimientos."}</p>
          ),
        )}
        {withPurchases &&
          section(
            false,
            "Compras de este insumo",
            bought.length
              ? `${n(bought.length)} ${bought.length === 1 ? "compra" : "compras"} · ${n(bought.reduce((sum, l) => sum + l.quantity, 0))} ${unit} · última ${formatViewValue(dateField, bought[0].date)}`
              : "Aún no hay compras registradas",
            bought.length ? (
              <span className="flex-shrink-0 text-sm font-bold tabular-nums" style={{ color: "var(--admin-heading-gold)" }}>
                {fmt(bought.reduce((sum, l) => sum + l.total, 0))}
              </span>
            ) : null,
            lines.length ? (
              <>
              <div className="px-4">
                {lines.slice(0, PURCHASES_SHOWN).map((l, i) => (
                  <div
                    key={i}
                    className={`flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 py-1.5 text-xs ${i ? "border-t" : ""}`}
                    style={{ borderColor: t.border, opacity: l.annulled ? 0.55 : 1 }}
                  >
                    <span className="min-w-0" style={{ color: t.text }}>
                      <strong>{formatViewValue(dateField, l.date)}</strong> · {l.supplier}
                      {l.annulled && <span style={{ color: C.red }}> · Anulada</span>}
                    </span>
                    <span className="tabular-nums" style={{ color: t.muted }}>
                      {n(l.quantity)} {unit} × {fmt(l.unitPrice)} = <strong style={{ color: "var(--admin-heading-gold)" }}>{fmt(l.total)}</strong>
                    </span>
                  </div>
                ))}
              </div>
              {moreNote(PURCHASES_SHOWN, lines.length, "compras", true)}
              </>
            ) : (
              <p className="px-4 py-3 text-xs" style={{ color: t.muted }}>Aún no hay compras registradas de este insumo.</p>
            ),
          )}
      </>
    )
  }

  return (
    <div
      className={inline ? "min-w-0" : `fixed inset-0 z-[70] flex items-center justify-center px-4 py-3 ${isUser ? "lg:left-[72px]" : ""}`}
      style={inline ? undefined : { background: "rgba(0,0,0,0.65)" }}
      // Forms and details only close with their own buttons (X, Volver, Cancelar), never with a stray click outside
    >
      {discardAsk && (
        <div
          role="alertdialog"
          aria-label="Descartar cambios"
          className="fixed inset-0 z-[95] flex items-center justify-center px-4"
          style={{ background: "rgba(0,0,0,0.45)" }}
        >
          <div className="w-full max-w-sm rounded-2xl p-5" style={{ background: t.card, border: `1px solid ${t.border}` }}>
            <h4 className="text-base font-semibold" style={{ color: t.text }}>¿Descartar cambios?</h4>
            <p className="mt-1 text-sm" style={{ color: t.muted }}>
              Tienes cambios sin guardar en este formulario. Si sales, se pierden.
            </p>
            <div className="mt-4 flex gap-3">
              <button
                type="button"
                autoFocus
                onClick={() => setDiscardAsk(false)}
                className="flex-1 cursor-pointer rounded-xl py-2.5 text-sm font-semibold"
                style={{ background: t.input, color: t.text }}
              >
                Seguir editando
              </button>
              <button
                type="button"
                onClick={closeModal}
                className="flex-1 cursor-pointer rounded-xl py-2.5 text-sm font-bold"
                style={{ background: C.red, color: "#fff" }}
              >
                Descartar
              </button>
            </div>
          </div>
        </div>
      )}
      <div
        className={`flex min-w-0 w-full ${isRoles ? "max-w-4xl" : isPnc ? (modal.mode === "add" && !pncManual ? "max-w-xl" : "max-w-3xl") : isAdditionForm ? "max-w-md" : isSupplyProductView ? "max-w-[1400px]" : isDrinkForm || isDrinkView ? "max-w-4xl" : isProduct ? (isView ? "max-w-6xl" : "max-w-5xl") : isUser ? "max-w-2xl" : isSupplier ? (isView ? isNaturalSupplier(row?.[15]) : !formData["15"] || isNaturalSupplier(formData["15"])) ? "max-w-2xl" : "max-w-5xl" : modal.section === "cat-insumos" && isView ? "max-w-4xl" : isProductCategory || modal.section === "cat-insumos" ? "max-w-md" : isPedido ? (isView ? "max-w-6xl" : "max-w-5xl") : isSales ? "max-w-4xl" : isProduction ? (isView ? "max-w-6xl" : productionItems.length > 8 ? "max-w-6xl" : productionItems.length > 4 ? "max-w-4xl" : "max-w-3xl") : sheetBeside ? "max-w-5xl" : isSupply && isView ? (String(row?.[7]).toLowerCase() === "sí" ? "max-w-[1400px]" : "max-w-6xl") : isPurchaseModule ? "max-w-2xl" : "max-w-5xl"} flex-col overflow-hidden rounded-2xl`}
        style={{
          background: t.card,
          border: `1px solid ${t.border}`,
          maxHeight: isPurchaseModule || isProduct || isRoles || isUser ? "94vh" : "88vh",
          // As a page: as wide as its content needs (fields that span the whole screen are hard to read), lined up
          // with the module's title; it grows with its content and the page scrolls, the save bar stays at the bottom
          ...(inline
            ? {
                // Every page form uses the module's whole width; each lays its fields out to fill it
                maxWidth: "none",
                maxHeight: "none",
                overflow: "visible",
              }
            : {}),
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`flex items-center justify-between px-5 ${isUser || isRoles ? "py-3" : "py-4"}`}
          style={{ borderBottom: `1px solid ${t.border}` }}
        >
          <div className="flex min-w-0 items-center gap-2">
          {/* Back arrow on every form and page: same as «Cancelar» (also returns to the form that opened this one) */}
          {(!isView || inline) && (
            <button
              type="button"
              onClick={requestCloseModal}
              aria-label={inline ? `Volver a ${PAGE_FORMS[modal.section]}` : "Volver"}
              title={inline ? `Volver a ${PAGE_FORMS[modal.section]}` : "Volver"}
              className={`flex h-8 flex-shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl ${inline ? "px-3 text-xs font-semibold" : "w-8"}`}
              style={{ background: t.input, color: t.muted }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              {inline && PAGE_FORMS[modal.section]}
            </button>
          )}
          <h3 className="text-[15px] font-medium" style={{ color: t.text }}>
            {isRoles
              ? modal.mode === "add" ? "Nuevo rol" : modal.mode === "edit" ? "Editar rol" : "Detalle del rol"
              : isReturns
              ? modal.mode === "add" ? "Nueva devolución" : modal.mode === "edit" ? "Editar devolución" : "Detalle de la devolución"
              : purchaseEntity
              ? modal.mode === "add"
                ? `${purchaseEntity.fem ? "Nueva" : "Nuevo"} ${purchaseEntity.name}`
                : modal.mode === "edit"
                  ? `Editar ${purchaseEntity.name}`
                  : `Detalle ${purchaseEntity.fem ? "de la" : "del"} ${purchaseEntity.name}`
              : modal.mode === "add"
                ? `Nuevo ${entityName}`
                : modal.mode === "edit"
                  ? `Editar ${entityName}`
                  : `Detalle del ${entityName}`}
          </h3>
          {chosenSupplierType && (
            <span
              className="ml-1 flex min-w-0 items-center gap-2 rounded-xl p-0.5"
              style={{ background: `${C.mustard}10`, border: `1px solid ${C.mustard}35` }}
            >
              <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-lg" style={{ background: "var(--brand-gold-gradient)", color: "var(--brand-gold-ink)" }}>
                {chosenSupplierType.icon}
              </span>
              <span className="whitespace-nowrap text-xs font-semibold" style={{ color: t.text }}>{chosenSupplierType.value}</span>
              <span className="hidden truncate text-[11px] lg:inline" style={{ color: t.muted }}>{chosenSupplierType.hint}</span>
              <button
                type="button"
                onClick={() => updateAdminField("proveedores", "15", "")}
                className="flex flex-shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold"
                style={{ background: t.card, color: t.text, border: `1px solid ${t.inputB}` }}
              >
                <span className="rotate-90">{Ico.chevDown}</span> Cambiar tipo
              </button>
            </span>
          )}
          </div>
          <div className="flex items-center gap-1.5">
          {hasStepper && sidePosition >= 0 && (
            <>
              <span className="mr-1 text-xs tabular-nums" style={{ color: t.muted }}>
                {sidePosition + 1} de {sideOrder.length}
              </span>
              {([[-1, "Anterior", "m18 15-6-6-6 6"], [1, "Siguiente", "m6 9 6 6 6-6"]] as const).map(([dir, label, path]) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => viewStep(dir)}
                  disabled={!sideOrder[sidePosition + dir] && sideOrder[sidePosition + dir] !== 0}
                  aria-label={`${label} (flecha ${dir < 0 ? "arriba" : "abajo"})`}
                  title={`${label} (${dir < 0 ? "↑" : "↓"})`}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl disabled:cursor-not-allowed disabled:opacity-35"
                  style={{ background: t.input, color: t.muted }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d={path} />
                  </svg>
                </button>
              ))}
            </>
          )}
          {isSales && isView && (
            <button
              type="button"
              onClick={() => window.print()}
              className="flex h-8 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
              style={{ background: t.input, color: t.text }}
            >
              {Ico.download} Imprimir comprobante
            </button>
          )}
          <button
            onClick={requestCloseModal}
            aria-label="Cerrar"
            className="w-8 h-8 flex items-center justify-center rounded-xl cursor-pointer"
            style={{ background: t.input, color: t.muted }}
          >
            {Ico.x}
          </button>
          </div>
        </div>
        <div
          className={`${isSales && isView ? "print-receipt " : ""}min-w-0 ${inline ? "" : "overflow-x-hidden"} ${inline ? "" : isRoles || isUser || isSaleView || isProduct ? "min-h-0 flex-1 overflow-y-auto" : "overflow-y-auto"} px-4 ${isUser ? "py-2.5 sm:px-5" : "py-4 sm:px-5"} ${
            isUser
              ? "grid content-start grid-cols-2 gap-x-3 gap-y-2.5 sm:gap-x-4"
              : isRoles && !isView
              ? "grid content-start gap-x-4 gap-y-2.5 sm:grid-cols-2"
              : isPurchaseModule
                ? `grid min-h-0 flex-1 content-start gap-x-4 gap-y-3 ${
                    // Supplier: 4 columns on large screens — supplier data spans the left two,
                    // contact person goes two fields per row on the right (keeps "Cargo" in view)
                    isSupplier
                      ? `grid-cols-1 lg:grid-flow-row-dense ${companySupplierForm ? "lg:grid-cols-6 lg:gap-y-2" : "lg:grid-cols-4"}`
                      : sheetBeside
                        ? // three columns: data and stock · preparation and sale · the ficha
                          "lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.45fr)] lg:gap-x-6"
                        : isSupply && !isView
                          ? // two halves: what it is (left) · inventory (right); preparation across the bottom
                            "sm:grid-cols-2 lg:grid-flow-row-dense lg:grid-cols-4 lg:gap-x-6"
                        : isPedido && !isView ? "lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-x-6"
                        : isPurchase && !isView ? "sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:grid-rows-[auto_auto_1fr] lg:gap-x-6"
                        : isProduction && !isView ? "sm:grid-cols-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-6"
                        : (isProduction || isSales) && !isView ? "sm:grid-cols-3" : "sm:grid-cols-2"
                  }`
                : isProduct
                  ? "flex min-h-0 flex-1 flex-col gap-3"
                  : "flex flex-col gap-3"
          }`}
          style={{
            maxHeight: inline || isPurchaseModule || isProduct || isSaleView || (isPedido && isView) ? undefined : isRoles ? undefined : isUser ? "58vh" : "65vh",
            // A visible (thin) scrollbar tells the user there are more fields below
            scrollbarWidth: "thin",
          }}
        >
          {isView && (() => {
            const reasonIndex = MOD_CFG[modal.section]?.anulReasonIndex
            const reason = reasonIndex === undefined ? "" : String(row?.[reasonIndex] ?? "").trim()
            return reason ? (
              <div role="note" className="col-span-full rounded-xl px-3 py-2.5 text-xs" style={{ background: `${C.red}12`, border: `1px solid ${C.red}40`, color: t.text }}>
                <span className="font-bold" style={{ color: C.red }}>Motivo de la anulación: </span>
                {reason}
              </div>
            ) : null
          })()}
          {isSales && isView && (
            <div className="print-only mb-3 border-b pb-2 text-center">
              <p className="text-base font-bold">El Parche Mini Burguer</p>
              <p className="text-xs">Comprobante de venta {String(row?.[0] ?? "")} · impreso el {new Date().toLocaleString("es-CO")}</p>
            </div>
          )}
          {/* Purchase module detail header: record name + status */}
          {isView && isPurchaseModule && !isPurchase && !isSupply && !isSupplier && !isClient && !isPedido && !isSales &&
            modal.section !== "cat-insumos" && modal.section !== "perdidas" && row && (
            <div
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-3 sm:col-span-2"
              style={{ background: t.cardAlt, border: `1px solid ${t.border}` }}
            >
              <div className="flex min-w-0 items-center gap-3">
                {isProductCategory && (
                  <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-[color-mix(in_srgb,var(--brand-gold)_12%,transparent)] text-[var(--brand-gold)] [&>*]:size-6">
                    <ProductCategoryIcon category={String(row[0] ?? "")} />
                  </span>
                )}
                <div className="min-w-0">
                  <div className="text-[10px] font-semibold uppercase tracking-wide" style={{ color: t.muted }}>
                    {purchaseEntity.name}
                  </div>
                  <div className="text-base font-bold break-words" style={{ color: t.text }}>
                    {String(row[0] ?? "—")}
                  </div>
                </div>
              </div>
              {statusValue && (
                <span
                  className="rounded-full px-2.5 py-1 text-[10px] font-bold"
                  style={{ background: badgeSt(statusValue)?.bg ?? t.input, color: badgeSt(statusValue)?.color ?? t.muted }}
                >
                  {statusValue}
                </span>
              )}
            </div>
          )}
          {isSupplyProductView && row && supplyRowOfProduct ? (
            <div className="flex flex-col gap-3">
              <div
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 rounded-xl px-4 py-2 text-xs"
                style={{ background: `${C.mustard}10`, border: `1px solid ${C.mustard}35`, color: t.muted }}
              >
                <span>
                  <span className="font-bold" style={{ color: "var(--admin-heading-gold)" }}>Producto de insumo.</span> Aquí se consulta; su ficha técnica, stock y estado se manejan en Insumos.
                </span>
                <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
                        {canDo("insumos", "EDITAR") && (() => {
                          // Its sale price, right here: 0 = cortesía (free sauce), more = an addition that's charged
                          const name = String(row[0])
                          const draft = supplyPriceDraft?.name === name ? supplyPriceDraft : null
                          return (
                            <span className="flex flex-wrap items-center gap-2" style={{ color: t.text }}>
                              Precio de venta:
                              {draft ? (
                                <>
                                  <input
                                    type="number"
                                    min="0"
                                    autoFocus
                                    value={draft.value}
                                    onChange={(e) => setSupplyPriceDraft({ name, value: e.target.value })}
                                    onKeyDown={(e) => { if (e.key === "Enter") saveSupplySalePrice(name, draft.value) }}
                                    aria-label="Precio de venta (0 = cortesía)"
                                    className="w-28 rounded-lg px-2 py-1 text-xs outline-none"
                                    style={{ background: t.input, border: `1px solid ${t.inputB}`, color: t.text }}
                                  />
                                  <button type="button" disabled={draft.saving} onClick={() => saveSupplySalePrice(name, draft.value)}
                                    className="cursor-pointer rounded-lg px-2.5 py-1 text-xs font-bold disabled:opacity-60" style={{ background: "var(--brand-gold-gradient)", color: "var(--brand-gold-ink)" }}>
                                    {draft.saving ? "Guardando…" : "Guardar"}
                                  </button>
                                  <button type="button" onClick={() => setSupplyPriceDraft(null)}
                                    className="cursor-pointer rounded-lg px-2.5 py-1 text-xs" style={{ background: t.input, color: t.muted }}>
                                    Cancelar
                                  </button>
                                  <span className="basis-full text-[11px]" style={{ color: draft.error ? C.red : t.muted }}>
                                    {draft.error || "0 = cortesía: sale gratis en Salsas. Con precio sale en Adiciones y se cobra."}
                                  </span>
                                </>
                              ) : (
                                <>
                                  <strong>{Number(row[2]) > 0 ? fmt(Number(row[2])) : "Cortesía ($0)"}</strong>
                                  <button type="button" onClick={() => setSupplyPriceDraft({ name, value: String(Number(row[2]) || 0) })}
                                    className="cursor-pointer font-bold underline" style={{ color: C.mustard }}>
                                    Cambiar
                                  </button>
                                </>
                              )}
                            </span>
                          )
                        })()}
                        <button
                          type="button"
                          onClick={() => {
                            const idx = (rows.insumos || []).findIndex((r) => String(r[0]) === String(row[0]))
                            closeModal()
                            setSection("insumos")
                            if (idx >= 0) setTimeout(() => openView("insumos", idx), 0)
                          }}
                          className="cursor-pointer font-bold underline"
                          style={{ color: C.mustard }}
                        >
                          Abrir en Insumos →
                        </button>
                </span>
              </div>
              {supplyDetail(supplyRowOfProduct, supplyHistory(supplyRowOfProduct, false))}
            </div>
          ) : isProduct ? (
            <div className={`grid grid-cols-1 gap-6 ${isAdditionForm || isSupplyProductView ? "" : "lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"}`}>
              <div className="flex flex-col gap-3">
                {isView && row && (
                  <div className="flex flex-col gap-4">
                    {(fallbackProductPhoto || imgPreview) && (
                      <img
                        src={fallbackProductPhoto || imgPreview}
                        alt={String(row[0] ?? "")}
                        className="mx-auto block h-auto max-h-[300px] w-auto max-w-full rounded-3xl"
                      />
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold" style={{ background: `${C.mustard}14`, color: C.mustard }}>
                          <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center text-[var(--brand-gold)]"><ProductCategoryIcon category={String(row[1] ?? "")} /></span>
                          {String(row[1] || "Sin categoría")}
                        </span>
                        {statusValue && (
                          <span
                            className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                            style={{ background: badgeSt(statusValue)?.bg ?? t.input, color: badgeSt(statusValue)?.color ?? t.muted }}
                          >
                            {statusValue}
                          </span>
                        )}
                      </div>
                      <h4 className="mt-2 break-words text-lg font-semibold" style={{ color: t.text, fontFamily: "League Spartan, sans-serif" }}>
                        {String(row[0] ?? "—")}
                      </h4>
                      <div className="text-xl font-semibold" style={{ color: C.mustard }}>
                        {Number(row[2]) > 0 ? fmt(Number(row[2])) : isSupplyProductRow(row) ? "Cortesía ($0)" : "Sin precio"}
                      </div>
                    </div>
                    {isSupplyProductRow(row) && (
                      // Same record as in Insumos: its ficha técnica, stock and status are managed there
                      <div className="rounded-xl px-4 py-3 text-xs" style={{ background: `${C.mustard}10`, border: `1px solid ${C.mustard}35`, color: t.muted }}>
                        <span className="font-bold" style={{ color: C.mustard }}>Producto de insumo.</span> Aquí solo se consulta: su ficha técnica, stock y estado se manejan en Insumos.
                        {(() => {
                          const supply = (rows.insumos || []).find((r) => String(r[0]) === String(row[0]))
                          return supply ? (
                            <span className="mt-1.5 block" style={{ color: t.text }}>
                              Stock: <strong>{Number(supply[4]) || 0} {String(supply[2] ?? "")}</strong> · mínimo {Number(supply[5]) || 0} {String(supply[2] ?? "")}
                              {Number(supply[4]) <= Number(supply[5]) && <strong style={{ color: C.red }}> · stock bajo</strong>}
                            </span>
                          ) : null
                        })()}
                      </div>
                    )}
                    <div className="rounded-xl px-4 py-3" style={{ background: t.cardAlt }}>
                      <div className="mb-1 text-[11px]" style={{ color: t.muted }}>Descripción</div>
                      <p className="text-sm leading-relaxed" style={{ color: String(row[3] ?? "").trim() ? t.text : t.muted }}>
                        {String(row[3] ?? "").trim() || "Sin descripción."}
                      </p>
                    </div>
                    {(() => {
                      if (hideProductTechnicalSheet) return null
                      const recipe = getProductRecipe(row)
                      if (!recipe.length) return null
                      const cost = recipe.reduce((sum, ingredient) => {
                        const supply = rows.insumos?.find((item) => item[0] === ingredient.name)
                        const value = convertQty(ingredient.quantity, ingredient.unit, String(supply?.[2] ?? ingredient.unit), packOf(supply)) * Number(supply?.[3] || 0)
                        return sum + (Number.isFinite(value) ? value : 0)
                      }, 0)
                      return renderProfit(Number(row[2]) || 0, cost)
                    })()}
                  </div>
                )}
                {!isView && (
                  // Photo in the same place as in the detail; click (or drop) to change it
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-semibold" style={{ color: formFieldErrors.img ? C.red : t.muted }}>
                      Foto del producto{modal.mode === "add" && !isAdditionForm && !sodaImage(formData["0"]) && " *"}
                    </label>
                    <div
                      role="button"
                      tabIndex={0}
                      aria-label={imgPreview ? "Cambiar foto del producto" : "Subir foto del producto"}
                      aria-invalid={!!formFieldErrors.img}
                      className="group relative cursor-pointer overflow-hidden rounded-2xl"
                      onClick={() => fileInputRef.current?.click()}
                      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && fileInputRef.current?.click()}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault()
                        const file = e.dataTransfer.files[0]
                        if (file) handleFile(file)
                      }}
                    >
                      {(() => {
                        // A soda without its own photo shows its bundled bottle (only shown, not saved)
                        const bottle = isDrinkForm && !imgPreview
                          ? sodaImage(`Gaseosa ${String(formData["0"] ?? "").trim().replace(/^gaseosa\s+/i, "")} (${String(formData.sodaSize ?? "").trim()})`)
                          : undefined
                        const shown = imgPreview || bottle
                        return shown ? (
                          <>
                            <img
                              src={shown}
                              alt=""
                              className={`w-full rounded-2xl ${isDrinkForm ? "h-60 object-contain" : "h-[6.5rem] object-cover"}`}
                              style={isDrinkForm ? { background: "#fff" } : undefined}
                            />
                            <span
                              className="absolute right-2 bottom-2 flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold"
                              style={{ background: "rgba(0,0,0,0.6)", color: "#fff" }}
                            >
                              {Ico.upload} {imgPreview ? "Cambiar foto" : "Subir foto propia"}
                            </span>
                          </>
                        ) : null
                      })()}
                      {!imgPreview && !(isDrinkForm && sodaImage(`Gaseosa ${String(formData["0"] ?? "").trim().replace(/^gaseosa\s+/i, "")} (${String(formData.sodaSize ?? "").trim()})`)) && (
                        <div
                          className={`flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed text-xs ${isDrinkForm ? "h-44" : "h-[6.5rem]"}`}
                          style={{ borderColor: formFieldErrors.img ? C.red : t.inputB, color: t.muted }}
                        >
                          <span className="flex items-center gap-1.5">{Ico.upload} Arrastra o selecciona una imagen</span>
                        </div>
                      )}
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0]
                          if (file) handleFile(file)
                        }}
                      />
                    </div>
                    <input
                      type="url"
                      placeholder="o pega una URL de imagen..."
                      aria-label="URL de la imagen"
                      value={imgPreview.startsWith("data:") ? "" : imgPreview}
                      onChange={(e) => {
                        const value = e.target.value
                        setImgPreview(value)
                        if (value.trim()) setFormFieldErrors((current) => ({ ...current, img: "" }))
                      }}
                      className="w-full rounded-xl px-3 py-2 text-xs outline-none"
                      style={{ background: t.input, border: `1px solid ${t.inputB}`, color: t.text }}
                    />
                    <FieldError msg={formFieldErrors.img} />
                  </div>
                )}
                {/* Two fields per row (name and description full width) so the form barely scrolls; a drink has them on the right */}
                {!isDrinkForm && renderProductFields()}
                {isDrinkForm && (
                  <div className="rounded-xl px-3 py-2.5" style={{ background: `${C.mustard}10`, border: `1px solid ${C.mustard}35` }}>
                    <div className="text-[11px] font-bold uppercase tracking-wide" style={{ color: C.mustard }}>Producto terminado</div>
                    <p className="mt-0.5 text-xs leading-snug" style={{ color: t.muted }}>
                      Se compra como producto terminado. Registra en la ficha cómo se presenta y se sirve.
                    </p>
                  </div>
                )}
                {/* Editing: the profit stays in this column too (updates with the price and the ficha técnica) */}
                {!isView && !hideProductTechnicalSheet && technicalIngredients.length > 0 &&
                  renderProfit(
                    Number(formData["2"] || 0),
                    technicalIngredients.reduce((sum, ingredient) => {
                      const supply = rows.insumos?.find((item) => item[0] === ingredient.name)
                      const value = convertQty(ingredient.quantity, ingredient.unit, String(supply?.[2] ?? ingredient.unit), packOf(supply)) * Number(supply?.[3] || 0)
                      return sum + (Number.isFinite(value) ? value : 0)
                    }, 0),
                  )}
              </div>
              {(() => {
                // In view mode, show the resale product’s stock, margin and serving instructions.
                // An addition with a recipe (Combo con papas) is prepared, not bought: it shows its ficha below, like a burger
                if (isView && (row?.[1] === SODA_PRODUCT || (row?.[1] === ADDITION_PRODUCT && !getProductRecipe(row).length))) {
                  // Its purchases set its stock and cost on the product itself
                  const cost = Number(row[13]) || 0
                  const price = Number(row[2]) || 0
                  return (
                    <section className="flex flex-col gap-3 rounded-2xl px-4 py-4" style={{ border: `1px solid ${t.border}` }}>
                      <div className="text-xs font-bold uppercase tracking-wide" style={{ color: t.text }}>Producto terminado</div>
                      <p className="text-xs" style={{ color: t.muted }}>
                        Cada venta descuenta una unidad del stock del producto.
                      </p>
                      {getPreparationSteps(row[8]).length > 0 && (
                        <div className="text-xs" style={{ color: t.text }}>
                          <h4 className="font-bold">Ficha técnica</h4>
                          <ol className="list-decimal pl-4">{getPreparationSteps(row[8]).map((step, index) => <li key={index}>{step}</li>)}</ol>
                        </div>
                      )}
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          ["En stock", isStockedExtra(row[0]) ? `${Number(row[12]) || 0} und · mín. ${Number(row[14]) || 0}` : "No lleva stock"],
                          ["Costo de compra", cost ? fmt(cost) : "Sin compras"],
                          ["Ganancia por unidad", !cost ? "—" : price >= cost ? fmt(price - cost) : `−${fmt(cost - price)}`],
                        ].map(([label, value]) => (
                          <div key={label} className="rounded-xl px-3 py-2.5" style={{ background: t.cardAlt }}>
                            <div className="text-[10px] font-semibold" style={{ color: t.muted }}>{label}</div>
                            <div
                              className="mt-0.5 text-sm font-bold"
                              style={{ color: label === "Ganancia por unidad" && cost && price - cost <= 0 ? C.red : t.text }}
                            >
                              {value}
                            </div>
                          </div>
                        ))}
                      </div>
                      {cost > 0 && price - cost <= 0 && (
                        <p className="rounded-lg px-3 py-2 text-xs font-medium" style={{ background: `${C.red}10`, color: C.red }} role="alert">
                          Se vende a {fmt(price)} y cuesta {fmt(cost)}: pierdes {fmt(cost - price)} por unidad. Sube el precio con «Editar».
                        </p>
                      )}
                      {(() => {
                        // Its latest purchases: where its stock and cost come from
                        const bought = (rows.compras || [])
                          .flatMap((c) =>
                            parsePurchaseLines(c[6])
                              .filter((l) => normalizeName(l.name) === normalizeName(row[0]))
                              .map((l) => ({ supplier: String(c[0]), date: String(c[1]), qty: l.quantity, price: l.unitPrice, annulled: !isActiveStatus(c[5]) })),
                          )
                          .sort((a, b) => b.date.localeCompare(a.date))
                        return (
                          <div>
                            <div className="mb-1.5 text-[11px] font-semibold" style={{ color: t.muted }}>Últimas compras</div>
                            {bought.length ? (
                              <div className="overflow-hidden rounded-xl" style={{ border: `1px solid ${t.border}` }}>
                                {bought.slice(0, 4).map((b, i) => (
                                  <div
                                    key={i}
                                    className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                                    style={{ borderTop: i ? `1px solid ${t.border}` : undefined, opacity: b.annulled ? 0.5 : 1 }}
                                  >
                                    <span className="min-w-0 truncate" style={{ color: t.text }}>
                                      {b.date} · {b.supplier}
                                      {b.annulled && <span style={{ color: C.red }}> · Anulada</span>}
                                    </span>
                                    <span className="flex-shrink-0" style={{ color: t.muted }}>
                                      {b.qty} und × {fmt(b.price)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="rounded-xl px-3 py-3 text-center text-xs" style={{ background: t.cardAlt, color: t.muted }}>
                                Aún no se ha comprado: regístrala en Compras para tener stock.
                              </p>
                            )}
                          </div>
                        )
                      })()}
                    </section>
                  )
                }
                if (hideProductTechnicalSheet) return null
                const recipe: TechnicalIngredient[] = isView ? getProductRecipe(row ?? undefined) : technicalIngredients
                const steps = isView ? getPreparationSteps(row?.[8]) : technicalSteps
                const suppliesText = String(isView ? row?.[7] ?? "" : formData["7"] ?? "").trim()
                const version = String((isView ? row?.[6] : formData["6"]) || getAutoTechVersion(rows.producto || []))
                const lines = recipe.map((ingredient) => {
                  const supply = rows.insumos?.find((item) => item[0] === ingredient.name)
                  const cost = convertQty(ingredient.quantity, ingredient.unit, String(supply?.[2] ?? ingredient.unit), packOf(supply)) * Number(supply?.[3] || 0)
                  return { ...ingredient, cost: Number.isFinite(cost) ? cost : 0 }
                })
                const totalCost = lines.reduce((sum, line) => sum + line.cost, 0)
                return (
                  <section className="flex flex-col gap-3 rounded-2xl px-4 py-4" style={{ border: `1px solid ${t.border}` }}>
                    {isDrinkForm && renderProductFields()}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="h-4 w-1 rounded-full" style={{ background: C.mustard }} />
                        <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: t.text, fontFamily: "League Spartan, sans-serif" }}>
                          Ficha técnica
                        </h4>
                        <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ background: `${C.mustard}18`, color: C.mustard }}>
                          Versión {version}
                        </span>
                        {isView && row?.[1] === ADDITION_PRODUCT && (
                          // Its stock is what its supplies leave free (the server works it out from the recipe)
                          <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ background: t.input, color: t.text }}>
                            Alcanza para {Number(row[12]) || 0} und
                          </span>
                        )}
                      </div>
                      {!isView && (
                        <button
                          type="button"
                          onClick={() => {
                            setTechnicalSheetError("")
                            setTechnicalStepEdit(null)
                            setTechnicalSheetOpen(true)
                          }}
                          className="flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold"
                          style={{ background: "var(--brand-gold-gradient)", color: "var(--brand-gold-ink)" }}
                        >
                          {recipe.length || steps.length ? <>{Ico.edit} Editar ficha técnica</> : <>{Ico.plus} Agregar ficha técnica</>}
                        </button>
                      )}
                    </div>
                    {!recipe.length && suppliesText && <p className="text-sm" style={{ color: t.text }}>{suppliesText}</p>}
                    {!recipe.length && !steps.length && !suppliesText ? (
                      isView ? (
                        <p className="rounded-xl px-3 py-4 text-center text-xs" style={{ background: t.cardAlt, color: t.muted }}>
                          Este producto no tiene ficha técnica.
                        </p>
                      ) : (
                        <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-xl px-6 py-4 text-center" style={{ background: t.cardAlt }}>
                          <span className="flex h-10 w-10 items-center justify-center rounded-2xl" style={{ background: `${C.mustard}18`, color: C.mustard }}>
                            {Ico.chef}
                          </span>
                          <div>
                            <p className="text-sm font-semibold" style={{ color: t.text }}>Aún no tiene ficha técnica</p>
                            <p className="mt-1 text-xs" style={{ color: t.muted }}>Todos los productos la llevan: con ella el sistema sabe</p>
                          </div>
                          <ul className="flex w-full max-w-sm flex-col gap-1.5 text-left text-xs" style={{ color: t.text }}>
                            {[
                              "Qué insumos lleva y cuánto de cada uno",
                              "Si hay stock para que el cliente lo pida",
                              "Cuánto cuesta hacer una unidad, frente a su precio",
                              "Qué descontar del inventario en cada orden de producción",
                              "Los pasos para prepararlo siempre igual",
                            ].map((item) => (
                              <li key={item} className="flex items-start gap-2 rounded-lg px-3 py-1.5" style={{ background: t.card }}>
                                <span className="mt-px font-bold" style={{ color: C.mustard }}>✓</span>
                                {item}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )
                    ) : (
                      <>
                        <div className="mb-0.5 flex items-center gap-2">
                          <span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-lg" style={{ background: "color-mix(in srgb, var(--brand-gold) 13%, transparent)", color: "var(--brand-gold)" }}>
                            {Ico.preparation}
                          </span>
                          <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: C.mustard }}>
                            Preparación profesional
                          </span>
                        </div>
                        <div className="overflow-hidden rounded-xl" style={{ border: `1px solid ${t.border}` }}>
                          <div
                            className="grid grid-cols-[minmax(0,1fr)_auto_5.5rem] gap-x-3 px-3 py-2 text-[11px]"
                            style={{ background: t.cardAlt, color: t.muted }}
                          >
                            <span>Insumo</span>
                            <span className="text-right">Cantidad</span>
                            <span className="text-right">Costo</span>
                          </div>
                          {lines.length ? (
                            lines.map((line, index) => (
                              <div
                                key={`${line.name}-${index}`}
                                className="grid grid-cols-[minmax(0,1fr)_auto_5.5rem] items-center gap-x-3 border-t px-3 py-1.5 text-sm"
                                style={{ borderColor: t.border, color: t.text }}
                              >
                                <span className="min-w-0 break-words">{line.name}</span>
                                <span className="text-right" style={{ color: t.muted }}>
                                  {line.quantity.toLocaleString("es-CO")} {line.unit}
                                </span>
                                <span className="text-right">{fmt(Math.round(line.cost))}</span>
                              </div>
                            ))
                          ) : (
                            <div className="border-t px-3 py-3 text-center text-xs" style={{ borderColor: t.border, color: t.muted }}>
                              Sin insumos.
                            </div>
                          )}
                          {lines.length > 0 && (
                            <div className="flex items-center justify-between border-t px-3 py-2.5 text-sm" style={{ borderColor: t.border, background: `${C.mustard}0d` }}>
                              <span style={{ color: t.muted }}>Costo de los insumos por unidad</span>
                              <span className="font-semibold" style={{ color: C.mustard }}>{fmt(Math.round(totalCost))}</span>
                            </div>
                          )}
                        </div>
                        <div>
                          <div className="mb-2 text-[11px]" style={{ color: t.muted }}>Cómo se prepara</div>
                          {steps.length ? (
                            <ol className={steps.length > 5 ? "grid gap-x-5 gap-y-1.5 sm:grid-cols-2" : "flex flex-col gap-1.5"}>
                              {steps.map((step, index) => (
                                <li key={`${index}-${step}`} className="flex items-start gap-2.5 text-sm" style={{ color: t.text }}>
                                  <span
                                    className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-[10px] font-semibold"
                                    style={{ background: `${C.mustard}18`, color: C.mustard }}
                                  >
                                    {index + 1}
                                  </span>
                                  <span className="min-w-0 break-words">{step}</span>
                                </li>
                              ))}
                            </ol>
                          ) : (
                            <p className="text-xs" style={{ color: t.muted }}>No hay pasos de preparación registrados.</p>
                          )}
                        </div>
                      </>
                    )}
                  </section>
                )
              })()}
            </div>
          ) : (
            <>
              {/* In the production detail the products are listed in its summary below */}
              {isProduction && !isView && (() => {
                // What one unit of the quantity means for each kind of product
                const unitsOf = (name: string): [string, string] => {
                  if (name.startsWith("Gaseosa ")) return ["botella", "botellas"]
                  const product = rows.producto?.find((item) => item[0] === name)
                  const category = normalizeName(String(product?.[1] ?? ""))
                  if (category === "salsas") return ["bolsita", "bolsitas"]
                  if (category === "adiciones") return ["porción", "porciones"]
                  if (category === "bebidas" || category === "gaseosas") return ["botella", "botellas"]
                  if (isSupplyProductRow(product) || category === "producto de insumo") {
                    const unit = String(supplyInfo(name)?.[2] ?? "und")
                    return [unit, unit]
                  }
                  return ["unidad", "unidades"]
                }
                const PLURAL: Record<string, string> = {
                  unidad: "unidades", "porción": "porciones", bolsita: "bolsitas", botella: "botellas", paquete: "paquetes", vaso: "vasos",
                }
                const UNIT_CHOICES = ["unidad", "porción", "bolsita", "botella", "paquete", "vaso", "kg", "g", "L", "ml"]
                const unitWord = (unit: string, qty: number) => (qty === 1 ? unit : PLURAL[unit] ?? unit)
                const qtyLabel = (name: string, qty: number, unit?: string) =>
                  `${qty.toLocaleString("es-CO")} ${unitWord(unit || unitsOf(name)[0], qty)}`
                const query = normalizeName(productionSearch ?? "")
                const categoryOf = (name: string) => normalizeName(currentCategory(String(rows.producto?.find((item) => item[0] === name)?.[1] ?? "")))
                const activeIn = (category: string) =>
                  (rows.producto || [])
                    .filter((item) => normalizeName(currentCategory(String(item[1] ?? ""))) === category && isActiveStatus(item[4]))
                    .map((item) => String(item[0]))
                const sodas = activeIn("bebidas").filter(isSodaName) // each soda is a product of «Bebidas»
                const tabOptions =
                  productionKind === "bebidas"
                    ? sodas
                    : availableItemOptions.filter((name) =>
                        productionKind === "adiciones"
                          ? categoryOf(name) === "adiciones"
                          : !["adiciones", "bebidas", "gaseosas"].includes(categoryOf(name)),
                      )
                const options = tabOptions
                  .filter((name) => productionKind === "adiciones" || !productionItems.some((item) => item.name === name))
                  .filter((name) => {
                    const category = String(rows.producto?.find((item) => item[0] === name)?.[1] ?? "")
                    return !query || normalizeName(name).includes(query) || normalizeName(category).includes(query)
                  })
                const open = productionSearch !== null
                const pick = (name: string) => {
                  setProductionProductSelect(name)
                  setProductionItemUnit(unitsOf(name)[0])
                  setProductionSelectedSauces([])
                  setProductionSearch(null)
                  setProductionFormError("")
                }

                const draftQty = Number(productionItemQuantity)
                const add = () => {
                  if (!productionProductSelect) return setProductionFormError("Busca y elige un producto.")
                  if (!(draftQty > 0)) return setProductionFormError("La cantidad debe ser mayor que 0.")
                  if (productionKind === "adiciones" && !productionAdditionParentId)
                    return setProductionFormError("Elige el producto al que pertenece esta adición.")
                  const selectedRow = rows.producto?.find((item) => item[0] === productionProductSelect)
                  // Added at the end: the list grows downwards and the search box stays on top
                  setProductionItems((current) => [
                    ...current,
                    {
                      id: `production-line-${Date.now()}-${current.length}`,
                      name: productionProductSelect,
                      quantity: draftQty,
                      unit: productionItemUnit || unitsOf(productionProductSelect)[0],
                      category: String(selectedRow?.[1] ?? (productionKind === "bebidas" ? "Bebidas" : "")),
                      ...(productionKind === "adiciones" ? { parentId: productionAdditionParentId } : {}),
                      ...(productionKind !== "adiciones" && productionSelectedSauces.length
                        ? { sauces: productionSelectedSauces }
                        : {}),
                    },
                  ])
                  setProductionItemUnit("")
                  setProductionProductSelect("")
                  setProductionItemQuantity("1")
                  setProductionSelectedSauces([])
                  setProductionFormError("")
                }
                const saveEdit = () => {
                  if (!productionItemEdit) return
                  const qty = Number(productionItemEdit.qty)
                  if (!(qty > 0)) return setProductionFormError("La cantidad debe ser mayor que 0.")
                  setProductionItems((current) => current.map((item, i) => (i === productionItemEdit.index ? { ...item, quantity: qty } : item)))
                  setProductionItemEdit(null)
                  setProductionFormError("")
                }
                const controlSt = { background: t.input, border: `1px solid ${t.inputB}`, color: t.text }
                return (
                  <section className="flex flex-col gap-3 sm:col-span-3 lg:col-span-1 lg:col-start-1 lg:row-span-2 lg:row-start-1">
                    {isDrinkForm && renderProductFields()}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="h-4 w-1 rounded-full" style={{ background: C.mustard }} />
                        <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: t.text, fontFamily: "League Spartan, sans-serif" }}>Productos de la orden</h4>
                      </div>
                      {productionItems.length > 0 && (
                        <span className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold" style={{ background: `${C.mustard}14`, color: C.mustard }}>
                          {productionItems.length} {productionItems.length === 1 ? "producto" : "productos"}
                        </span>
                      )}
                    </div>
                    <p className="-mt-1 text-[11px]" style={{ color: t.muted }}>
                      Agrega el producto, sus salsas y las adiciones asociadas, igual que en una compra del cliente.
                    </p>
                    <div className="grid items-end gap-2 rounded-xl p-3 sm:grid-cols-[minmax(0,1fr)_5.5rem_8rem_auto]" style={{ background: t.cardAlt }}>
                      <div role="tablist" aria-label="Qué agregar" className="flex gap-1.5 sm:col-span-4">
                        {(["productos", "adiciones", "bebidas"] as const).map((kind) => {
                          const on = productionKind === kind
                          return (
                            <button
                              key={kind}
                              type="button"
                              role="tab"
                              aria-selected={on}
                              onClick={() => {
                                setProductionKind(kind)
                                setProductionProductSelect("")
                                setProductionAdditionParentId("")
                                setProductionSelectedSauces([])
                                setProductionFormError("")
                              }}
                              className="cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold"
                              style={on ? { background: "var(--brand-gold-gradient)", color: "var(--brand-gold-ink)" } : { background: t.input, color: t.muted, border: `1px solid ${t.inputB}` }}
                            >
                              {kind === "productos" ? "Productos" : kind === "adiciones" ? "Adiciones" : "Bebidas"}
                            </button>
                          )
                        })}
                      </div>
                      {productionKind === "adiciones" && (
                        <label className="flex min-w-0 flex-col gap-1 text-[11px] sm:col-span-4" style={{ color: t.muted }}>
                          Adición para
                          <select
                            value={productionAdditionParentId}
                            onChange={(event) => setProductionAdditionParentId(event.target.value)}
                            className="w-full cursor-pointer rounded-xl px-3 py-2.5 text-sm outline-none"
                            style={controlSt}
                          >
                            <option value="">Selecciona un producto de la orden...</option>
                            {productionItems
                              .filter((item) => !item.parentId && normalizeName(item.category ?? "") !== "adiciones" && !isSodaName(item.name))
                              .map((item, index) => (
                                <option key={item.id || `${item.name}-${index}`} value={item.id || ""}>
                                  {item.name} ×{item.quantity}
                                </option>
                              ))}
                          </select>
                        </label>
                      )}
                      <div className="relative flex min-w-0 flex-col gap-1 text-[11px]" style={{ color: t.muted }}>
                        <label htmlFor="production-search">{productionKind === "adiciones" ? "Adición" : productionKind === "bebidas" ? "Gaseosa (sabor y tamaño)" : "Producto"}</label>
                        <div className="search-control flex items-center gap-2 rounded-full px-3" style={controlSt}>
                          <span className="flex-shrink-0" style={{ color: t.muted }}>{Ico.search}</span>
                          <input
                            id="production-search"
                            role="combobox"
                            aria-expanded={open}
                            aria-controls="production-search-list"
                            autoComplete="off"
                            value={open ? productionSearch : productionProductSelect}
                            placeholder={productionKind === "adiciones" ? "Busca una adición..." : productionKind === "bebidas" ? "Busca un sabor o tamaño..." : "Busca un producto..."}
                            onFocus={() => setProductionSearch("")}
                            onChange={(event) => setProductionSearch(event.target.value)}
                            onBlur={() => setTimeout(() => setProductionSearch(null), 150)}
                            onKeyDown={(event) => {
                              if (event.key === "Enter" && open && options.length) {
                                event.preventDefault()
                                pick(options[0])
                              }
                              if (event.key === "Escape") setProductionSearch(null)
                            }}
                            className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none"
                            style={{ color: t.text }}
                          />
                          {(open ? productionSearch : productionProductSelect) && (
                            <button
                              type="button"
                              className="search-clear"
                              aria-label="Limpiar búsqueda de productos"
                              onMouseDown={(event) => event.preventDefault()}
                              onClick={() => {
                                setProductionSearch(null)
                                setProductionProductSelect("")
                              }}
                            >
                              ×
                            </button>
                          )}
                        </div>
                        {open && (
                          <div
                            id="production-search-list"
                            role="listbox"
                            className="absolute top-full right-0 left-0 z-20 mt-1 max-h-56 overflow-y-auto rounded-xl p-1 shadow-xl"
                            style={{ background: t.card, border: `1px solid ${t.border}`, scrollbarWidth: "thin" }}
                          >
                            {options.length ? (
                              options.map((name) => (
                                <button
                                  key={name}
                                  type="button"
                                  role="option"
                                  aria-selected={productionProductSelect === name}
                                  onMouseDown={(event) => {
                                    event.preventDefault()
                                    pick(name)
                                  }}
                                  className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left hover:opacity-80"
                                >
                                  <span className="min-w-0 truncate text-sm" style={{ color: t.text }}>{name}</span>
                                  <span className="flex-shrink-0 text-[10px]" style={{ color: t.muted }}>
                                    {String(rows.producto?.find((item) => item[0] === name)?.[1] ?? "")}
                                  </span>
                                </button>
                              ))
                            ) : (
                              <p className="px-2.5 py-3 text-center text-xs" style={{ color: t.muted }}>
                                {productionKind === "adiciones" ? "No hay adiciones que coincidan." : productionKind === "bebidas" ? "No hay gaseosas que coincidan." : "No hay productos que coincidan."}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                      <label className="flex min-w-0 flex-col gap-1 text-[11px]" style={{ color: t.muted }}>
                        Cantidad
                        <div className="flex items-center gap-1.5 rounded-xl px-3" style={controlSt}>
                          <input
                            type="number"
                            min="1"
                            step="1"
                            value={productionItemQuantity}
                            onChange={(event) => setProductionItemQuantity(event.target.value)}
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                event.preventDefault()
                                add()
                              }
                            }}
                            className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none"
                            style={{ color: t.text }}
                          />
                        </div>
                      </label>
                      <label className="flex min-w-0 flex-col gap-1 text-[11px]" style={{ color: t.muted }}>
                        Unidad de medida
                        <select
                          value={productionItemUnit}
                          disabled={!productionProductSelect}
                          onChange={(event) => setProductionItemUnit(event.target.value)}
                          className="w-full min-w-0 cursor-pointer rounded-xl px-2.5 py-2.5 text-sm outline-none disabled:cursor-default disabled:opacity-50"
                          style={controlSt}
                        >
                          {!productionProductSelect && <option value="">—</option>}
                          {[...new Set([...(productionItemUnit ? [productionItemUnit] : []), ...UNIT_CHOICES])].map((unit) => (
                            <option key={unit} value={unit}>{unitWord(unit, draftQty)}</option>
                          ))}
                        </select>
                      </label>
                      <button
                        type="button"
                        onClick={add}
                        className="flex cursor-pointer items-center justify-center gap-1 rounded-xl px-4 py-2.5 text-xs font-bold"
                        style={{ background: "var(--brand-gold-gradient)", color: "var(--brand-gold-ink)" }}
                      >
                        {Ico.plus} Agregar
                      </button>
                      {productionKind === "productos" &&
                        productionProductSelect &&
                        !["adiciones", "bebidas", "sabores de bebida"].includes(normalizeName(String(rows.producto?.find((item) => item[0] === productionProductSelect)?.[1] ?? ""))) && (
                          <div className="flex flex-wrap gap-2 sm:col-span-4">
                            {allSauces().map((sauce) => {
                              const selected = productionSelectedSauces.includes(sauce)
                              return (
                                <label key={sauce} className="flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs" style={{ background: selected ? `${C.mustard}18` : t.input, color: selected ? C.mustard : t.text }}>
                                  <input
                                    type="checkbox"
                                    checked={selected}
                                    onChange={() => setProductionSelectedSauces((current) =>
                                      selected ? current.filter((item) => item !== sauce) : [...current, sauce],
                                    )}
                                    style={{ accentColor: C.mustard }}
                                  />
                                  {sauce}
                                </label>
                              )
                            })}
                          </div>
                        )}
                      {productionProductSelect && draftQty > 0 && (
                        <span className="text-[11px] sm:col-span-4" style={{ color: t.muted }}>
                          Se van a preparar <span style={{ color: t.text }}>{qtyLabel(productionProductSelect, draftQty, productionItemUnit)}</span> de «{productionProductSelect}»
                          .
                        </span>
                      )}
                    </div>
                    {productionItems.length ? (
                      <div
                        // Up to 4 items: one column; more: split in halves (2 columns), and from 9 on in 3
                        className={`gap-2 ${productionItems.length > 8 ? "sm:columns-3" : productionItems.length > 4 ? "sm:columns-2" : ""}`}
                      >
                        {productionItems.map((item, index) => (
                          <div
                            key={`${item.name}-${index}`}
                            className="mb-2 flex break-inside-avoid items-center gap-2 rounded-xl px-2.5 py-2"
                            style={{ border: `1px solid ${t.border}` }}
                          >
                            <span
                              className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-[11px] font-semibold"
                              style={{ background: `${C.mustard}18`, color: C.mustard }}
                            >
                              {index + 1}
                            </span>
                            <span className="min-w-0 flex-1 truncate text-sm" style={{ color: t.text }} title={`${item.name}${item.sauces?.length ? ` · Salsas: ${item.sauces.join(", ")}` : ""}`}>
                              {item.parentId ? <span className="mr-1" style={{ color: t.muted }}>↳</span> : null}
                              {item.name}
                              {item.sauces?.length ? <span className="ml-1 text-[10px]" style={{ color: t.muted }}>· {item.sauces.join(", ")}</span> : null}
                              {item.note ? <span className="ml-1 text-[10px] font-semibold" style={{ color: C.red }}>· {item.note}</span> : null}
                            </span>
                            {productionItemEdit?.index === index ? (
                              <>
                                <input
                                  type="number"
                                  min="1"
                                  autoFocus
                                  aria-label={`Cantidad de ${item.name}`}
                                  value={productionItemEdit.qty}
                                  onChange={(event) => setProductionItemEdit({ index, qty: event.target.value })}
                                  onKeyDown={(event) => {
                                    if (event.key === "Enter") {
                                      event.preventDefault()
                                      saveEdit()
                                    }
                                    if (event.key === "Escape") setProductionItemEdit(null)
                                  }}
                                  className="w-20 rounded-lg px-2 py-1.5 text-sm outline-none"
                                  style={controlSt}
                                />
                                <span className="text-xs" style={{ color: t.muted }}>{unitWord(item.unit || unitsOf(item.name)[0], 2)}</span>
                                <button
                                  type="button"
                                  title="Guardar"
                                  aria-label={`Guardar cantidad de ${item.name}`}
                                  onClick={saveEdit}
                                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg"
                                  style={{ color: "#2E7D60", background: "rgba(46,125,96,0.12)" }}
                                >
                                  {Ico.check}
                                </button>
                              </>
                            ) : (
                              <>
                                <span className="text-sm" style={{ color: t.muted }}>{qtyLabel(item.name, item.quantity, item.unit)}</span>
                                <button
                                  type="button"
                                  title="Editar cantidad"
                                  aria-label={`Editar ${item.name}`}
                                  onClick={() => setProductionItemEdit({ index, qty: String(item.quantity) })}
                                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg"
                                  style={{ color: C.mustard, background: `${C.mustard}14` }}
                                >
                                  {Ico.edit}
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              title="Quitar"
                              aria-label={`Quitar ${item.name}`}
                              onClick={() => {
                                setProductionItems((current) =>
                                  current.filter((candidate, i) => i !== index && candidate.parentId !== item.id),
                                )
                                setProductionItemEdit(null)
                              }}
                              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg"
                              style={{ color: C.red, background: `${C.red}10` }}
                            >
                              {Ico.x}
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="flex flex-col items-center justify-center gap-2 rounded-xl px-3 py-3 text-center text-xs lg:flex-1" style={{ border: `1.5px dashed ${t.inputB}`, color: t.muted }}>
                        <span className="hidden h-10 w-10 items-center justify-center rounded-xl lg:flex" style={{ background: `${C.mustard}14`, color: C.mustard }}>{Ico.chef}</span>
                        Aquí aparecen los productos que agregues.
                      </p>
                    )}
                    {productionFormError && <p role="alert" className="text-xs font-medium" style={{ color: C.red }}>{productionFormError}</p>}
                  </section>
                )
              })()}
              {isPnc && modal.mode === "add" && !pncManual && (() => {
                // Orders that can have a producto no conforme (already started, not marked yet)
                const orders = (rows.produccion || [])
                  .map((order, index) => ({ order, index }))
                  .filter(({ order }) => ["Confirmado", "En cocina", "En camino", "Entregado"].includes(String(order[8])))
                return (
                  <section className="flex flex-col gap-2 rounded-2xl p-4 sm:col-span-2" style={{ background: `${C.mustard}0d`, border: `1px solid ${C.mustard}35` }}>
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: t.text, fontFamily: "League Spartan, sans-serif" }}>
                        ¿Viene de una orden de producción?
                      </h4>
                      <p className="text-[11px]" style={{ color: t.muted }}>
                        Elígela y registra lo dañado directamente de sus productos; la orden se reinicia para rehacerlo.
                      </p>
                    </div>
                    {orders.length ? (
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <select
                          aria-label="Orden de producción"
                          value={pncOrderPick}
                          onChange={(event) => setPncOrderPick(event.target.value)}
                          className="min-w-0 flex-1 cursor-pointer rounded-xl px-3 py-2.5 text-sm outline-none"
                          style={{ background: t.card, border: `1px solid ${t.inputB}`, color: pncOrderPick ? t.text : t.muted }}
                        >
                          <option value="">Selecciona la orden...</option>
                          {orders.map(({ order, index }) => (
                            <option key={String(order[0])} value={String(index)}>
                              {String(order[0])} · {String(order[1])} · {String(order[8])}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={!pncOrderPick}
                          onClick={() => {
                            const index = Number(pncOrderPick)
                            setPncOrderPick("")
                            setModal({ mode: null, section: "", idx: null })
                            openProductionPnc(index)
                          }}
                          className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold disabled:cursor-default disabled:opacity-50"
                          style={{ background: "var(--brand-gold-gradient)", color: "var(--brand-gold-ink)" }}
                        >
                          Registrar desde esta orden
                        </button>
                      </div>
                    ) : (
                      <p className="text-xs" style={{ color: t.muted }}>
                        No hay órdenes iniciadas, en cocina o terminadas.
                      </p>
                    )}
                    <div className="my-1 flex items-center gap-3 text-[11px]" style={{ color: t.muted }}>
                      <span className="h-px flex-1" style={{ background: `${C.mustard}35` }} />o<span className="h-px flex-1" style={{ background: `${C.mustard}35` }} />
                    </div>
                    <button
                      type="button"
                      onClick={() => setPncManual(true)}
                      className="group flex w-full cursor-pointer items-center gap-3 rounded-xl px-4 py-3 text-left transition hover:shadow-md"
                      style={{ background: t.card, border: `1.5px dashed ${C.mustard}` }}
                    >
                      <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg" style={{ background: "var(--brand-gold-gradient)", color: "var(--brand-gold-ink)" }}>
                        {Ico.plus}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold" style={{ color: t.text }}>
                          Si no hay orden de producción, crea el producto no conforme
                        </span>
                        <span className="block text-[11px]" style={{ color: t.muted }}>
                          Registra a mano los productos, adiciones o bebidas que se dañaron.
                        </span>
                      </span>
                      <span className="flex-shrink-0 -rotate-90" style={{ color: C.mustard }}>{Ico.chevDown}</span>
                    </button>
                  </section>
                )
              })()}
              {isView && isClient && row && (() => {
                let saved: string[] = []
                try {
                  saved = JSON.parse(String(row[9] || "[]"))
                } catch {
                  // no saved addresses
                }
                const main = String(row[5] ?? "").trim()
                // The main address once, then the other saved ones
                const addresses = [...new Set([main, ...saved].map((address) => String(address).trim()).filter(Boolean))]
                const value = (v: string | number | undefined) => String(v ?? "").trim() || "—"
                const info = (label: string, text: string, icon: React.ReactNode) => (
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg" style={{ background: `${C.mustard}14`, color: C.mustard }}>
                      {icon}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11px]" style={{ color: t.muted }}>{label}</div>
                      <div className="truncate text-sm" title={text} style={{ color: text === "—" ? t.muted : t.text }}>{text}</div>
                    </div>
                  </div>
                )
                const initials = value(row[0]) === "—" ? "?" : value(row[0]).split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase()
                const status = String(row[7] || "Activo")
                return (
                  <div className="flex min-w-0 flex-col gap-3 sm:col-span-2">
                    <div className="flex flex-wrap items-center gap-3 rounded-2xl px-4 py-3" style={{ background: t.cardAlt }}>
                      <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full text-sm font-semibold" style={{ background: "var(--brand-gold-gradient)", color: "var(--brand-gold-ink)" }}>
                        {initials}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="break-words text-base font-semibold" style={{ color: t.text }}>{value(row[0])}</div>
                        <div className="text-xs" style={{ color: t.muted }}>
                          {row[11] === "Sí" ? "Tiene cuenta en la app" : "Sin cuenta en la app"}
                          {row[6] === "Sí" ? " · Cliente de local" : ""}
                        </div>
                      </div>
                      <span
                        className="rounded-full px-2.5 py-1 text-[10px] font-semibold"
                        style={{ background: badgeSt(status)?.bg ?? t.input, color: badgeSt(status)?.color ?? t.muted }}
                      >
                        {status}
                      </span>
                    </div>
                    <div className="rounded-2xl px-4 py-3" style={{ border: `1px solid ${t.border}` }}>
                      <h4 className="mb-3 text-[10px] font-bold uppercase tracking-wider" style={{ color: C.mustard, fontFamily: "League Spartan, sans-serif" }}>
                        Información personal
                      </h4>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {info("Documento", [value(row[1]), value(row[2])].filter((v) => v !== "—").join(" ") || "—", Ico.user)}
                        {info("Teléfono", value(row[3]), Ico.phone)}
                        <div className="sm:col-span-2">{info("Correo", value(row[4]), Ico.mail)}</div>
                      </div>
                    </div>
                    <div className="rounded-2xl px-4 py-3" style={{ border: `1px solid ${t.border}` }}>
                      <h4 className="mb-3 text-[10px] font-bold uppercase tracking-wider" style={{ color: C.mustard, fontFamily: "League Spartan, sans-serif" }}>
                        Direcciones ({addresses.length})
                      </h4>
                      {addresses.length ? (
                        <ul className="flex flex-col gap-2">
                          {addresses.map((address, index) => (
                            <li
                              key={address}
                              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm"
                              style={{ background: index === 0 && main ? `${C.mustard}0d` : t.cardAlt, color: t.text }}
                            >
                              <span className="flex-shrink-0" style={{ color: C.mustard }}>{Ico.mapPin}</span>
                              <span className="min-w-0 flex-1 break-words">{address}</span>
                              {index === 0 && main && (
                                <span className="flex-shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ background: `${C.mustard}18`, color: C.mustard }}>
                                  Principal
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm" style={{ color: t.muted }}>No tiene direcciones guardadas.</p>
                      )}
                    </div>
                  </div>
                )
              })()}
              {isPnc && isView && row && (
                <div className="rounded-2xl px-4 py-3 sm:col-span-2" style={{ border: `1px solid ${t.border}` }}>
                  <h4 className="mb-2 text-[10px] font-bold uppercase tracking-wider" style={{ color: C.mustard, fontFamily: "League Spartan, sans-serif" }}>
                    Productos o insumos que se dañaron
                  </h4>
                  {getNonconformingItems(row).map((item, index) => (
                    <div key={`${item.name}-${index}`} className="flex justify-between gap-3 border-b py-1.5 text-sm last:border-b-0" style={{ borderColor: t.border }}>
                      <span className="min-w-0 break-words" style={{ color: t.text }}>{item.name}</span>
                      <span className="flex-shrink-0" style={{ color: t.muted }}>{item.quantity.toLocaleString("es-CO")} {item.unit}</span>
                    </div>
                  ))}
                </div>
              )}
              {isPnc && modal.mode === "add" && pncManual && (
                <button
                  type="button"
                  onClick={() => setPncManual(false)}
                  className="flex cursor-pointer items-center gap-1.5 self-start text-xs font-semibold sm:col-span-2"
                  style={{ color: t.muted }}
                >
                  <span className="rotate-90">{Ico.chevDown}</span> Volver a elegir una orden de producción
                </button>
              )}
              {isPnc && (modal.mode !== "add" || pncManual) && !isView && (() => {
                const categoryOf = (name: string) => normalizeName(currentCategory(String(rows.producto?.find((item) => item[0] === name)?.[1] ?? "")))
                const isDrink = (name: string) =>
                  name.startsWith("Gaseosa ") || ["bebidas", "gaseosas"].includes(categoryOf(name))
                const activeIn = (category: string) =>
                  (rows.producto || [])
                    .filter((item) => normalizeName(currentCategory(String(item[1] ?? ""))) === category && isActiveStatus(item[4]))
                    .map((item) => String(item[0]))
                const sodas = activeIn("bebidas").filter(isSodaName) // each soda is a product of «Bebidas»
                const options = (
                  productionKind === "bebidas"
                    ? sodas
                    : availableItemOptions.filter((name) =>
                        productionKind === "adiciones" ? categoryOf(name) === "adiciones" : categoryOf(name) !== "adiciones" && !isDrink(name),
                      )
                ).filter((name) => !productionItems.some((item) => item.name === name))
                // Default measure: the insumo's own unit, or what one of that product is
                const defaultUnit = (name: string) => {
                  const supply = rows.insumos?.find((item) => item[0] === name)
                  if (supply) return String(supply[2] ?? "und")
                  if (isDrink(name)) return "botella"
                  const category = categoryOf(name)
                  return category === "salsas" ? "bolsita" : category === "adiciones" ? "porción" : "und"
                }
                const unitOptions = (unit: string) => [...new Set([unit, ...PNC_UNITS])]
                const qty = Number(productionItemQuantity)
                const add = () => {
                  if (!productionProductSelect) return setProductionFormError("Elige qué se dañó.")
                  if (!(qty > 0)) return setProductionFormError("La cantidad debe ser mayor que 0.")
                  setProductionItems((current) => [
                    ...current,
                    { name: productionProductSelect, quantity: qty, unit: productionItemUnit || defaultUnit(productionProductSelect) },
                  ])
                  setProductionProductSelect("")
                  setProductionItemQuantity("1")
                  setProductionItemUnit("")
                  setProductionFormError("")
                }
                const controlSt = { background: t.input, border: `1px solid ${t.inputB}`, color: t.text }
                return (
                  <section className="flex flex-col gap-3 sm:col-span-2">
                    <div className="flex items-center gap-2">
                      <span className="h-4 w-1 rounded-full" style={{ background: C.mustard }} />
                      <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: t.text, fontFamily: "League Spartan, sans-serif" }}>Productos o insumos que se dañaron</h4>
                    </div>
                    <div className="grid items-end gap-2 rounded-xl p-3 sm:grid-cols-[minmax(0,1fr)_5.5rem_7rem_auto]" style={{ background: t.cardAlt }}>
                      <div role="tablist" aria-label="Qué se dañó" className="flex gap-1.5 sm:col-span-4">
                        {(["productos", "adiciones", "bebidas"] as const).map((kind) => {
                          const on = productionKind === kind
                          return (
                            <button
                              key={kind}
                              type="button"
                              role="tab"
                              aria-selected={on}
                              onClick={() => {
                                setProductionKind(kind)
                                setProductionProductSelect("")
                                setProductionItemUnit("")
                                setProductionFormError("")
                              }}
                              className="cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold"
                              style={on ? { background: "var(--brand-gold-gradient)", color: "var(--brand-gold-ink)" } : { background: t.input, color: t.muted, border: `1px solid ${t.inputB}` }}
                            >
                              {kind === "productos" ? "Productos" : kind === "adiciones" ? "Adiciones" : "Bebidas"}
                            </button>
                          )
                        })}
                      </div>
                      <label className="flex min-w-0 flex-col gap-1 text-[11px]" style={{ color: t.muted }}>
                        {productionKind === "adiciones" ? "Adición" : productionKind === "bebidas" ? "Gaseosa" : "Producto o insumo"}
                        <select
                          value={productionProductSelect}
                          onChange={(event) => {
                            setProductionProductSelect(event.target.value)
                            setProductionItemUnit(event.target.value ? defaultUnit(event.target.value) : "")
                            setProductionFormError("")
                          }}
                          className="w-full min-w-0 cursor-pointer rounded-xl px-3 py-2.5 text-sm outline-none"
                          style={{ ...controlSt, color: productionProductSelect ? t.text : t.muted }}
                        >
                          <option value="">Selecciona...</option>
                          {options.map((name) => (
                            <option key={name} value={name}>
                              {name}{rows.insumos?.some((item) => item[0] === name) ? " · Insumo" : ""}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="flex min-w-0 flex-col gap-1 text-[11px]" style={{ color: t.muted }}>
                        Cantidad
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={productionItemQuantity}
                          onChange={(event) => setProductionItemQuantity(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              event.preventDefault()
                              add()
                            }
                          }}
                          className="w-full min-w-0 rounded-xl px-3 py-2.5 text-sm outline-none"
                          style={controlSt}
                        />
                      </label>
                      <label className="flex min-w-0 flex-col gap-1 text-[11px]" style={{ color: t.muted }}>
                        Unidad
                        <select
                          value={productionItemUnit}
                          disabled={!productionProductSelect}
                          onChange={(event) => setProductionItemUnit(event.target.value)}
                          className="w-full min-w-0 cursor-pointer rounded-xl px-2.5 py-2.5 text-sm outline-none disabled:cursor-default disabled:opacity-50"
                          style={controlSt}
                        >
                          {!productionProductSelect && <option value="">—</option>}
                          {productionProductSelect && unitOptions(productionItemUnit || defaultUnit(productionProductSelect)).map((unit) => (
                            <option key={unit} value={unit}>{unit}</option>
                          ))}
                        </select>
                      </label>
                      <button
                        type="button"
                        onClick={add}
                        className="flex cursor-pointer items-center justify-center gap-1 rounded-xl px-4 py-2.5 text-xs font-bold"
                        style={{ background: "var(--brand-gold-gradient)", color: "var(--brand-gold-ink)" }}
                      >
                        {Ico.plus} Agregar
                      </button>
                    </div>
                    {productionItems.length ? (
                      <div className={`gap-2 ${productionItems.length > 4 ? "sm:columns-2" : ""}`}>
                        {productionItems.map((item, index) => {
                          const unit = item.unit || getNonconformingItemUnit(item.name)
                          const editing = productionItemEdit?.index === index
                          return (
                            <div
                              key={`${item.name}-${index}`}
                              className="mb-2 flex break-inside-avoid items-center gap-2 rounded-xl px-2.5 py-2"
                              style={{ border: `1px solid ${t.border}` }}
                            >
                              <span className="min-w-0 flex-1 truncate text-sm" style={{ color: t.text }} title={item.name}>{item.name}</span>
                              {editing ? (
                                <>
                                  <input
                                    type="number"
                                    min="0"
                                    step="any"
                                    autoFocus
                                    aria-label={`Cantidad de ${item.name}`}
                                    value={productionItemEdit.qty}
                                    onChange={(event) => setProductionItemEdit({ ...productionItemEdit, qty: event.target.value })}
                                    className="w-16 rounded-lg px-2 py-1.5 text-sm outline-none"
                                    style={controlSt}
                                  />
                                  <select
                                    aria-label={`Unidad de ${item.name}`}
                                    value={productionItemUnit || unit}
                                    onChange={(event) => setProductionItemUnit(event.target.value)}
                                    className="cursor-pointer rounded-lg px-1.5 py-1.5 text-sm outline-none"
                                    style={controlSt}
                                  >
                                    {unitOptions(unit).map((option) => <option key={option} value={option}>{option}</option>)}
                                  </select>
                                  <button
                                    type="button"
                                    title="Guardar"
                                    aria-label={`Guardar ${item.name}`}
                                    onClick={() => {
                                      const value = Number(productionItemEdit.qty)
                                      if (!(value > 0)) return setProductionFormError("La cantidad debe ser mayor que 0.")
                                      setProductionItems((current) =>
                                        current.map((line, i) => (i === index ? { ...line, quantity: value, unit: productionItemUnit || unit } : line)),
                                      )
                                      setProductionItemEdit(null)
                                      setProductionItemUnit("")
                                      setProductionFormError("")
                                    }}
                                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg"
                                    style={{ color: "#2E7D60", background: "rgba(46,125,96,0.12)" }}
                                  >
                                    {Ico.check}
                                  </button>
                                </>
                              ) : (
                                <>
                                  <span className="text-sm" style={{ color: t.muted }}>{item.quantity.toLocaleString("es-CO")} {unit}</span>
                                  <button
                                    type="button"
                                    title="Editar"
                                    aria-label={`Editar ${item.name}`}
                                    onClick={() => {
                                      setProductionItemEdit({ index, qty: String(item.quantity) })
                                      setProductionItemUnit(unit)
                                    }}
                                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg"
                                    style={{ color: C.mustard, background: `${C.mustard}14` }}
                                  >
                                    {Ico.edit}
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                title="Quitar"
                                aria-label={`Quitar ${item.name}`}
                                onClick={() => {
                                  setProductionItems((current) =>
                                    current.filter((candidate, i) => i !== index && candidate.parentId !== item.id),
                                  )
                                  setProductionItemEdit(null)
                                }}
                                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg"
                                style={{ color: C.red, background: `${C.red}10` }}
                              >
                                {Ico.x}
                              </button>
                            </div>
                          )
                        })}
                      </div>
                    ) : (
                      <p className="rounded-xl px-3 py-3 text-center text-xs" style={{ border: `1.5px dashed ${t.inputB}`, color: t.muted }}>
                        Aquí aparece lo que agregues como dañado.
                      </p>
                    )}
                    {productionFormError && <p role="alert" className="text-xs font-medium" style={{ color: C.red }}>{productionFormError}</p>}
                  </section>
                )
              })()}
              {isView && isSupply && row && supplyDetail(row, supplyHistory(row, String(row[7]).toLowerCase() !== "sí"))}
              {isView && isSupplier && row && supplierDetail(row)}
              {isView && isUser && row && Number(row[7]) > 0 && <UserHistory id={Number(row[7])} t={t} />}
              {isUser && !isView && modal.mode === "add" && (
                <div
                  className="rounded-xl px-3.5 py-3 text-xs leading-relaxed sm:col-span-2"
                  style={{ background: `${C.mustard}12`, color: t.text, border: `1px solid ${C.mustard}35` }}
                >
                  Le llegará al correo una contraseña provisional y deberá cambiarla la primera vez que entre.
                </div>
              )}
              {formReturn && formReturn.child === modal.section && modal.mode === "add" && (
                <div
                  className="col-span-full rounded-xl px-3.5 py-3 text-xs leading-relaxed"
                  style={{ background: `${C.mustard}12`, color: t.text, border: `1px solid ${C.mustard}35` }}
                >
                  {formReturn.section === "proveedores" ? (
                    <>
                      Al guardar volverás al proveedor
                      {(formReturn.form["0"] || formReturn.form["10"]) && ` «${formReturn.form["0"] || formReturn.form["10"]}»`} con
                      este insumo ya seleccionado. Si cancelas, vuelves sin agregarlo.
                    </>
                  ) : formReturn.section === "ventas" ? (
                    <>Al guardar volverás a la venta con este pedido asociado y su total. Si cancelas, vuelves a la venta sin cambios.</>
                  ) : (
                    <>Al guardar volverás a la compra con este proveedor ya seleccionado. Si cancelas, vuelves a la compra sin cambios.</>
                  )}
                </div>
              )}
              {((renderField: (f: FieldType) => ReactNode) =>
                isPedido && !isView ? (
                  <>
                    {/* An order: products on the left; client, payment and notes on the right (fits without scrolling) */}
                    <div className="flex min-w-0 flex-col gap-3">{formDataFields.filter((f) => f.key === "1").map(renderField)}</div>
                    <div className="order-first flex min-w-0 flex-col gap-2.5 lg:order-none">
                      <div className="grid min-w-0 content-start gap-x-3 gap-y-2.5 sm:grid-cols-2">
                        {formDataFields.filter((f) => f.key !== "1" && f.key !== "11").map(renderField)}
                        {pedidoProof}
                      </div>
                      {/* The comment takes what's left of the column: a big box to write in instead of empty space */}
                      <div className="flex min-h-0 flex-col lg:flex-1 [&>div]:flex [&>div]:flex-1 [&>div]:flex-col [&_textarea]:min-h-[5.5rem] [&_textarea]:flex-1">
                        {formDataFields.filter((f) => f.key === "11").map(renderField)}
                      </div>
                    </div>
                  </>
                ) : sheetBeside ? (
                  <>
                    <div className="grid min-w-0 content-start gap-x-4 gap-y-3 sm:grid-cols-2">
                      {formDataFields.filter((f) => !["7", "8", "15"].includes(f.key)).map(renderField)}
                    </div>
                    <div className="grid min-w-0 content-start gap-3">{formDataFields.filter((f) => f.key === "7" || f.key === "15").map(renderField)}</div>
                    <div className="min-w-0">{formDataFields.filter((f) => f.key === "8").map(renderField)}</div>
                  </>
                ) : (
                  formDataFields.map(renderField)
                ))((f) => {
              if (isPnc && modal.mode === "add" && !pncManual) return null
              if (isPnc && !isView && f.key === "4") return null
              // Insumo and supplier details have their own layout (supplyDetail, supplierDetail)
              // These details have their own layout below
              if (isView && (isSupply || isSupplier || modal.section === "cat-insumos" || modal.section === "perdidas")) return null
              if (isView && isPurchase) return null // the purchase ticket shows everything
              if (isView && isUser && f.key === "6") return null // the password is never shown
              if (isPurchase && !isView && f.key === "2") return null
              // Shown in the detail header (with autoId, row[0] is the code, so field "0" stays)
              if (isView && isPurchaseModule && f.key === "0" && !cfg.autoId) return null
              if (modal.section === "perdidas" && !isView && f.key === "5") return null
              // Order total is computed from its products ("Total del pedido"), not typed
              if (isPedido && !isView && f.key === "5") return null
              // Modality and payment status come from the payment method (read-only)
              if (isPedido && !isView && f.key === "7" && modal.mode === "edit") {
                // Pendiente / Pendiente de verificación → Pagado: the current one and the next, never back
                const current = String(formData["7"] || "Pendiente")
                const next = nextPaymentStatus(current, String(formData["4"] ?? ""))
                const paid = current === "Pagado"
                return (
                  <div key={f.key} className="grid min-w-0 gap-x-3 gap-y-1.5 sm:col-span-2 sm:grid-cols-2 sm:items-center lg:order-5">
                    <span className="text-xs font-semibold sm:col-span-2" style={{ color: t.muted }}>{f.label}</span>
                    <div className="relative">
                      <span
                        className="pointer-events-none absolute left-3 top-1/2 h-2 w-2 -translate-y-1/2 rounded-full"
                        style={{ background: paid ? "#2E7D60" : C.mustard }}
                      />
                      <select
                        value={current}
                        disabled={!next}
                        onChange={(event) => updateAdminField(modal.section, f.key, event.target.value)}
                        className="w-full min-w-0 cursor-pointer rounded-xl py-2.5 pl-7 pr-3 text-sm outline-none disabled:cursor-default"
                        style={{
                          background: paid ? "rgba(46,125,96,0.10)" : t.input,
                          border: `1.5px solid ${t.inputB}`,
                          color: paid ? "#2E7D60" : t.text,
                        }}
                      >
                        {[current, ...(next ? [next] : [])].map((status) => (
                          <option key={status} value={status}>{status}</option>
                        ))}
                      </select>
                    </div>
                    <span className="text-[11px]" style={{ color: t.muted }}>
                      {paid
                        ? "Pagado: su venta ya quedó registrada."
                        : "Al pasarlo a «Pagado» y guardar, se crea la venta del pedido."}
                    </span>
                  </div>
                )
              }
              // New order: modality and payment status aren't shown; they're set from the type and method on save
              if (isPedido && !isView && (f.key === "4" || (modal.mode === "add" && f.key === "7"))) return null
              if (isPedido && !isView && (f.key === "4" || f.key === "7")) {
                const orderTotal = pedidoOrderLines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0)
                const payment = derivePedidoPayment(String(formData["3"] ?? ""), !!paymentProofDraft, String(formData["2"] ?? ""), orderTotal)
                const value = f.key === "4" ? payment.modalidad : payment.estadoPago
                return (
                  <div key={f.key} className="flex min-w-0 flex-col gap-1.5 sm:col-span-2 lg:order-5">
                    <span className="text-xs font-semibold" style={{ color: t.muted }}>
                      {f.label}
                    </span>
                    <div
                      className="rounded-xl px-3.5 py-2.5 text-sm font-semibold"
                      style={{
                        background: t.cardAlt,
                        border: `1px dashed ${t.inputB}`,
                        color: value ? (value === "Pagado" ? "#2E7D60" : t.text) : t.muted,
                      }}
                      title="Se asigna automáticamente según el método de pago"
                    >
                      {value || "Según el método de pago"}
                    </div>
                    {f.key === "7" && (
                      <span className="text-[11px]" style={{ color: t.muted }}>
                        {payment.modalidad === "Abono 50%"
                          ? `Pedido de $150.000 o más: se abona el 50% (${fmt(Math.ceil(orderTotal / 2))}) por adelantado y el saldo (${fmt(orderTotal - Math.ceil(orderTotal / 2))}) al entregar. Con transferencia y comprobante queda «Abonado».`
                          : "Automático: efectivo en el local = pagado; transferencia con comprobante = pagado; efectivo a domicilio o para recoger = contraentrega. Registra el pago antes de marcarlo «Entregado»."}
                      </span>
                    )}
                  </div>
                )
              }
              // Products, quantity and comment show in its products / summary columns below
              if (isView && isProduction && ["0", "1", "3", "4", "15"].includes(f.key)) return null
              // Insumo technical sheet (fields 8-11) rendered as one card at field "8"
              if (isSupply && ["9", "10", "11", "16"].includes(f.key)) return null
              if (isSupply && f.key === "6" && sheetBeside) return null
              // Producto de insumo in orders: cortesía or charged, its portion, and what preparing it costs
              if (isSupply && f.key === "15") {
                if (!showSupplyTechnicalSheet || isView) return null
                const base = String(formData["2"] || "und")
                const raw = String(formData["15"] ?? "0")
                const charged = raw !== "0" && raw !== ""
                  ? true
                  : raw === "" && formData["15"] !== undefined
                const price = Number(raw) || 0
                const portion = Number(formData["16"]) || 0
                // Cost of 1 unit of what's prepared: each ingredient of the ficha at its last purchase price
                const parts = parseMainSupplies(formData["10"]).map((part) => {
                  const supply = supplyInfo(part.name)
                  const inBase = supply
                    ? convertQty(Number(part.quantity) || 0, part.unit || String(supply[2] ?? ""), String(supply[2] ?? ""), packOf(supply))
                    : NaN
                  return Number.isFinite(inBase) ? inBase * (Number(supply?.[3]) || 0) : NaN
                })
                const unitCost = parts.reduce((sum, cost) => sum + (Number.isFinite(cost) ? cost : 0), 0)
                const unpriced = parts.some((cost) => !Number.isFinite(cost))
                const portionCost = unitCost * portion
                const setField = (key: string, value: string) => {
                  setSupplyFormError("")
                  updateAdminField(modal.section, key, value)
                }
                const pill = (on: boolean) => ({
                  background: on ? C.mustard : t.input,
                  color: on ? "#fff" : t.text,
                  border: `1px solid ${on ? C.mustard : t.border}`,
                })
                return (
                  <section key="supply-sale" className="col-span-full rounded-xl p-3.5" style={{ background: t.cardAlt, border: `1px solid ${t.border}` }}>
                    <div className="text-sm font-semibold" style={{ color: t.text }}>Venta en pedidos</div>
                    <p className="mt-0.5 text-xs" style={{ color: t.muted }}>
                      Se ofrece mientras haya stock; cada porción servida sale del inventario, aunque sea gratis.
                    </p>
                    <div className="mt-2.5 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Cómo se ofrece">
                      <button type="button" role="radio" aria-checked={!charged} onClick={() => setField("15", "0")}
                        className="cursor-pointer rounded-xl px-3 py-2 text-left text-xs font-bold leading-tight" style={pill(!charged)}>
                        Cortesía ($0) · sale en Salsas
                      </button>
                      <button type="button" role="radio" aria-checked={charged} onClick={() => setField("15", charged ? raw : "")}
                        className="cursor-pointer rounded-xl px-3 py-2 text-left text-xs font-bold leading-tight" style={pill(charged)}>
                        Con precio · sale en Adiciones
                      </button>
                    </div>
                    <div className={`mt-2.5 grid gap-3 ${charged ? "sm:grid-cols-2" : ""}`}>
                      <label className={`flex gap-1 text-[11px] font-semibold ${charged ? "flex-col" : "items-center justify-between gap-3"}`} style={{ color: t.muted }}>
                        Porción por pedido ({base})
                        <input type="text" inputMode="decimal" value={String(formData["16"] ?? "")}
                          onChange={(e) => setField("16", e.target.value.replace(",", "."))}
                          placeholder={base === "und" ? "1" : "30"}
                          className={`rounded-xl px-3 py-2.5 text-sm outline-none ${charged ? "w-full" : "w-28"}`}
                          style={{ background: t.input, border: `1.5px solid ${t.inputB}`, color: t.text }} />
                      </label>
                      {charged && (
                        <label className="flex flex-col gap-1 text-[11px] font-semibold" style={{ color: t.muted }}>
                          Precio de venta por porción *
                          <input type="number" min="0" value={raw}
                            onChange={(e) => setField("15", e.target.value)}
                            placeholder="$"
                            className="w-full rounded-xl px-3 py-2.5 text-sm outline-none"
                            style={{ background: t.input, border: `1.5px solid ${t.inputB}`, color: t.text }} />
                        </label>
                      )}
                    </div>
                    <div className="mt-2.5 grid gap-1.5 text-xs">
                      <div className="flex items-baseline justify-between gap-2 rounded-lg px-3 py-1.5" style={{ background: t.input }}>
                        <div style={{ color: t.muted }}>Costo de preparar 1 {base}</div>
                        <div className="font-bold" style={{ color: t.text }}>{fmt(Math.round(unitCost))}</div>
                      </div>
                      <div className={`flex items-baseline justify-between gap-2 rounded-lg px-3 py-1.5 ${charged ? "" : "hidden"}`} style={{ background: t.input }}>
                        <div style={{ color: t.muted }}>Costo por porción</div>
                        <div className="font-bold" style={{ color: t.text }}>{portion > 0 ? fmt(Math.round(portionCost)) : "—"}</div>
                      </div>
                      <div className="flex items-baseline justify-between gap-2 rounded-lg px-3 py-1.5" style={{ background: t.input }}>
                        <div style={{ color: t.muted }}>{charged ? "Ganancia por porción" : "Te cuesta regalarla"}</div>
                        <div className="font-bold" style={{ color: charged ? (price - portionCost >= 0 ? "#2E7D60" : C.red) : C.mustard }}>
                          {portion > 0 ? fmt(Math.round(charged ? price - portionCost : portionCost)) : "—"}
                        </div>
                      </div>
                    </div>
                    {charged && portion > 0 && price > 0 && price < portionCost && (
                      <p role="alert" className="mt-2 text-xs font-semibold" style={{ color: C.red }}>
                        Ojo: el precio es menor que lo que cuesta prepararla; se vendería a pérdida.
                      </p>
                    )}
                    {unpriced && (
                      <p className="mt-2 text-[11px]" style={{ color: t.muted }}>
                        Algún insumo de la ficha no tiene costo o su unidad no se puede convertir: no se cuenta en el costo.
                      </p>
                    )}
                    {!(portion > 0) && (
                      <p className="mt-2 text-[11px]" style={{ color: t.muted }}>
                        Sin porción no se descuenta del stock cuando se sirve en un pedido.
                      </p>
                    )}
                  </section>
                )
              }
              if (isSupply && f.key === "8") {
                if (!showSupplyTechnicalSheet) return null
                const src = (key: string) => String((isView ? row?.[Number(key)] : formData[key]) ?? "")
                const supplyName = src("0").trim() || "este insumo"
                const mainSupplies = parseMainSupplies(src("10"))
                const setSheet = (key: string, value: string) => {
                  setSupplyFormError("")
                  updateAdminField(modal.section, key, value)
                }
                const unitOf = (name: string) => String(supplyInfo(name)?.[2] ?? "und")
                const unitsOf = (name: string) => convertibleUnits(unitOf(name), packOf(supplyInfo(name)))
                // Stored as text the backend already keeps: "Azúcar (50 g), Limón (2 und)"
                const setMainSupplies = (next: { name: string; quantity: string; unit: string }[]) =>
                  setSheet(
                    "10",
                    next.map((i) => (i.quantity ? `${i.name} (${i.quantity} ${i.unit.trim() || unitOf(i.name)})` : i.name)).join(", "),
                  )
                // Only plain insumos can be ingredients: not this one, nor others sold as products (e.g. a gaseosa)
                const ingredientOptions = getAvailableInsumos().filter(
                  (name) =>
                    name !== src("0").trim() &&
                    String(supplyInfo(name)?.[7] ?? "").toLowerCase() !== "sí" &&
                    !mainSupplies.some((i) => i.name === name),
                )
                const sheetControl = { background: t.card, border: `1.5px solid ${t.inputB}`, color: t.text }
                return (
                  <section
                    key="ficha-tecnica"
                    className="rounded-xl p-3.5 sm:col-span-2"
                    style={{ background: `${C.mustard}0D`, border: `1.5px solid ${C.mustard}55` }}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold uppercase tracking-wide" style={{ color: C.mustard }}>
                          Ficha técnica · Producto de insumo
                        </div>
                        <div className={`text-sm font-semibold break-words ${isView ? "" : "hidden"}`} style={{ color: t.text }}>
                          {src("8").trim() || `Ficha técnica - ${supplyName}`}
                        </div>
                      </div>
                      <span
                        className="rounded-full px-2.5 py-1 text-[10px] font-bold"
                        style={{ background: `${C.mustard}20`, color: C.mustard }}
                      >
                        {src("9") || "v1.0"}
                      </span>
                    </div>
                    {!isView && !sheetBeside && (
                      <p className="mt-1 text-xs" style={{ color: t.muted }}>
                        Esta ficha se crea junto con el insumo y también aparecerá en el módulo Productos.
                      </p>
                    )}
                    <div className={`${isView ? "mt-4" : "mt-2"} grid grid-cols-[minmax(0,1fr)] gap-3`}>
                      {!isView && (
                        <label className="flex flex-col gap-1 text-xs font-semibold" style={{ color: t.muted }}>
                          <input
                            aria-label="Nombre de la ficha"
                            value={formData["8"] ?? ""}
                            onChange={(e) => setSheet("8", e.target.value)}
                            placeholder={`Ficha técnica - ${supplyName}`}
                            className="rounded-xl px-3 py-2.5 text-sm outline-none"
                            style={sheetControl}
                          />
                        </label>
                      )}
                      <div className="flex flex-col gap-1.5">
                        <span className={`text-xs font-semibold ${!isView && mainSupplies.length ? "hidden" : ""}`} style={{ color: t.muted }}>
                          Insumos principales{!isView && " *"}
                        </span>
                        {mainSupplies.length === 0 ? (
                          <span className="self-start rounded-full px-2.5 py-1 text-xs" style={{ background: t.input, color: t.muted }}>
                            Sin insumos seleccionados
                          </span>
                        ) : isView ? (
                          <div className="flex flex-wrap gap-2">
                            {splitNames(src("10")).map((part) => (
                              <span
                                key={part}
                                className="rounded-full px-2.5 py-1 text-xs font-semibold"
                                style={{ background: `${C.mustard}15`, color: C.mustard }}
                              >
                                {part}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <div className="flex flex-col gap-2 lg:max-h-[9.5rem] lg:overflow-y-auto lg:pr-1" style={{ scrollbarWidth: "thin" }}>
                            <div className="flex items-center gap-2 px-1 text-[10px] font-bold uppercase tracking-wide" style={{ color: t.muted }}>
                              <span className="flex-1">Insumos principales *</span>
                              <span className="w-[16rem] text-center">Cuánto usas y en qué unidad</span>
                              <span className="w-7" />
                            </div>
                            {mainSupplies.map((item, index) => (
                              <div key={item.name} className="flex items-center gap-2">
                                <span className="min-w-0 flex-1 truncate text-sm font-semibold" style={{ color: t.text }}>
                                  {item.name}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`Menos ${item.name}`}
                                  onClick={() =>
                                    setMainSupplies(
                                      mainSupplies.map((m, i) =>
                                        i === index && (Number(m.quantity) || 0) - 1 > 0 ? { ...m, quantity: String((Number(m.quantity) || 0) - 1) } : m,
                                      ),
                                    )
                                  }
                                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg font-bold"
                                  style={sheetControl}
                                >
                                  −
                                </button>
                                <input
                                  type="number"
                                  min="0.001"
                                  step="any"
                                  value={item.quantity}
                                  onKeyDown={(event) => ["-", "+", "e", "E"].includes(event.key) && event.preventDefault()}
                                  onChange={(e) =>
                                    setMainSupplies(
                                      mainSupplies.map((m, i) => (i === index ? { ...m, quantity: e.target.value } : m)),
                                    )
                                  }
                                  placeholder="0"
                                  aria-label={`Cantidad de ${item.name}`}
                                  className="w-16 rounded-xl px-2 py-2 text-center text-sm outline-none"
                                  style={{
                                    ...sheetControl,
                                    border: `1.5px solid ${Number(item.quantity) > 0 ? t.inputB : C.red}`,
                                  }}
                                />
                                <button
                                  type="button"
                                  aria-label={`Más ${item.name}`}
                                  onClick={() =>
                                    setMainSupplies(
                                      mainSupplies.map((m, i) => (i === index ? { ...m, quantity: String((Number(m.quantity) || 0) + 1) } : m)),
                                    )
                                  }
                                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg font-bold"
                                  style={sheetControl}
                                >
                                  +
                                </button>
                                {/* Bought in kg it is measured in g by default (or kg); in L, in ml (or L) */}
                                <select
                                  value={item.unit || unitsOf(item.name)[0]}
                                  onChange={(e) =>
                                    setMainSupplies(mainSupplies.map((m, i) => (i === index ? { ...m, unit: e.target.value } : m)))
                                  }
                                  aria-label={`Unidad de ${item.name}`}
                                  title={`Se compra en ${unitOf(item.name)}`}
                                  className="w-24 cursor-pointer rounded-xl px-2 py-2 text-xs outline-none"
                                  style={sheetControl}
                                >
                                  {/* Only units that convert to how it is bought: kg → g or kg, L → ml or L */}
                                  {[...new Set([item.unit || unitsOf(item.name)[0], ...unitsOf(item.name)])].map((u) => (
                                    <option key={u} value={u}>
                                      {u === unitOf(item.name) ? `${u} (compra)` : u}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  aria-label={`Quitar ${item.name} de la ficha`}
                                  onClick={() => setMainSupplies(mainSupplies.filter((_, i) => i !== index))}
                                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg"
                                  style={{ color: C.red, background: `${C.red}10` }}
                                >
                                  {Ico.x}
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                        {!isView && (
                          <>
                            {/* Search box: typing filters the insumos; picking one adds it to the ficha */}
                            <div className="flex items-center gap-2">
                            <div className="min-w-0 flex-1">
                            <SuggestInput
                              t={t}
                              clearOnPick
                              options={ingredientOptions.map((name) => ({ value: name, hint: unitOf(name) }))}
                              onPick={(name) => setMainSupplies([...mainSupplies, { name, quantity: "", unit: unitsOf(name)[0] }])}
                              empty="No hay insumos con ese nombre"
                              placeholder="+ Buscar insumo para agregar a la ficha..."
                              inputProps={{ "aria-label": "Buscar insumo para agregar a la ficha", "aria-invalid": !!formFieldErrors["10"] }}
                              className="w-full rounded-xl px-3 py-2.5 text-sm outline-none"
                              style={{
                                ...sheetControl,
                                border: `1.5px solid ${formFieldErrors["10"] ? C.red : t.inputB}`,
                              }}
                            />
                            </div>
                            {/* An insumo that doesn't exist yet: create it and come back with it added to the ficha */}
                            <button
                              type="button"
                              onClick={() => openChildForm("insumos")}
                              title="Crear un insumo nuevo y volver a esta ficha técnica"
                              className="flex flex-shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl px-3 py-2.5 text-xs font-semibold"
                              style={{ background: `${C.mustard}14`, color: C.mustard }}
                            >
                              {Ico.plus} Crear insumo
                            </button>
                            </div>
                          </>
                        )}
                        {formFieldErrors["10"] && (
                          <span role="alert" className="text-[10px] font-medium" style={{ color: C.red }}>
                            {formFieldErrors["10"]}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <span className="text-xs font-semibold" style={{ color: t.muted }}>
                          Cómo se prepara{!isView && " *"}
                        </span>
                        {isView ? (
                          <div className="text-sm whitespace-pre-line break-words" style={{ color: t.text }}>
                            {src("11") || "—"}
                          </div>
                        ) : (
                          <textarea
                            value={formData["11"] ?? ""}
                            onChange={(e) => setSheet("11", e.target.value)}
                            rows={3}
                            placeholder={"1. Recibir y revisar el insumo.\n2. Porcionar.\n3. Almacenar y servir."}
                            className="resize-none rounded-xl px-3 py-2.5 text-sm outline-none"
                            style={sheetControl}
                          />
                        )}
                      </div>
                    </div>
                    {!isView && (shownFieldError("10") || shownFieldError("11")) && (
                      <p className="mt-3 text-xs font-medium" style={{ color: C.red }} role="alert">
                        {shownFieldError("10") || shownFieldError("11")}
                      </p>
                    )}
                  </section>
                )
              }
              // Purchase form: subtotal/total are computed from the items below
              if (isPurchase && (f.key === "3" || f.key === "4")) return null
              if (isPurchase && f.key === "6" && modal.mode === "edit") {
                // Editing a purchase: its insumos, quantities and prices are fixed (only the date changes)
                const items = parsePurchaseItems(formData["6"])
                return (
                  <section
                    key="purchase-items"
                    className="flex flex-col rounded-xl p-4 sm:col-span-2 lg:col-span-1 lg:col-start-2 lg:row-span-3 lg:row-start-1"
                    style={{ background: t.cardAlt, border: `1px solid ${t.border}` }}
                  >
                    <div className="flex items-center gap-2">
                      <span className="h-4 w-1 rounded-full" style={{ background: C.mustard }} />
                      <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: t.text, fontFamily: "League Spartan, sans-serif" }}>
                        Insumos comprados
                      </h4>
                    </div>
                    <p className="mt-0.5 pl-3 text-[11px]" style={{ color: t.muted }}>No se pueden cambiar: al editar una compra solo cambia su fecha.</p>
                    <div className="mt-3 divide-y" style={{ borderColor: t.border }}>
                      {items.map((item) => (
                        <div key={item.name} className="flex items-center justify-between gap-3 py-2 text-sm" style={{ borderColor: t.border }}>
                          <span className="min-w-0 truncate" style={{ color: t.text }}>
                            {item.name} <span style={{ color: t.muted }}>× {qtyLabel(Number(item.quantity), String(supplyInfo(item.name)?.[2] ?? "und"), packOf(supplyInfo(item.name)))} · {fmt(Number(item.unitPrice))} c/u</span>
                          </span>
                          <span className="flex-shrink-0 font-semibold" style={{ color: t.text }}>{fmt(item.total)}</span>
                        </div>
                      ))}
                    </div>
                    <div className="mt-2 flex items-center justify-between border-t pt-2.5 lg:hidden" style={{ borderColor: t.border }}>
                      <span className="text-sm" style={{ color: t.muted }}>Total</span>
                      <span className="text-lg font-semibold" style={{ color: C.mustard }}>{fmt(items.reduce((sum, item) => sum + item.total, 0))}</span>
                    </div>
                  </section>
                )
              }
              if (isPurchase && f.key === "6") {
                const supplier = String(formData["0"] ?? "")
                const allowed = purchaseSupplies(supplier)
                // Empty search: the supplier's categories; typing: every active insumo (theirs first) and every finished
                // product bought ready (drinks like Hit, additions), even from a supplier that doesn't sell it yet
                const searchPool = (q: string) =>
                  q
                    ? [...new Set([...allowed, ...(rows.insumos || []).filter((i) => isActiveStatus(i[12])).map((i) => String(i[0])), ...sodaOptions])]
                        .filter((name) => normalizeName(name).includes(q))
                    : allowed.length ? allowed : sodaOptions
                const categories = supplierCategories(supplier)
                const items = parsePurchaseItems(formData["6"])
                const total = items.reduce((sum, item) => sum + item.total, 0)
                const setItems = (next: { name: string; quantity: string; unitPrice?: string; pack?: string }[]) =>
                  setFormData((current) => ({
                    ...current,
                    "6": next.map((i) => `${i.name} | ${i.quantity} | ${i.unitPrice ?? 0}${i.pack ? ` | ${i.pack}` : ""}`).join("\n"),
                  }))
                const PACK_KINDS = ["Caja", "Paquete", "Bulto"]
                const pickedUnit = String(supplyInfo(purchaseItemSelect)?.[2] ?? "und")
                const canMixFlavors = purchaseItemPack.kind === "Caja" && !!sodaProductRow(purchaseItemSelect)
                const mixed = canMixFlavors && purchaseFlavors.length > 0
                const mixedUnits = purchaseFlavors.reduce((sum, flavor) => sum + (Number(flavor.qty) || 0), 0)
                const blankFlavor = { name: "", qty: "" }
                const resetMixed = () => {
                  setPurchaseFlavors([])
                  setPurchaseMixedEdit(null)
                }
                const unitCostOf = (name: string) => Number(supplyInfo(name)?.[3]) || 0
                // Price of one unit or of one package of `per`, from the insumo's last cost ("" when it has none)
                const priceFor = (name: string, kind: string, per: string) =>
                  unitCostOf(name) ? String(Math.round(unitCostOf(name) * (kind ? toDecimal(per) || 1 : 1))) : ""
                const pickSupply = (name: string) => {
                  resetMixed()
                  setPurchaseItemSelect(name)
                  // Bought in its package (pan x 12): «Paquete, trae 12» and the package's price, ready to change
                  const pack = name ? packOf(supplyInfo(name)) : undefined
                  const next = pack ? { kind: pack.kind, per: String(pack.size) } : { kind: "", per: "" }
                  setPurchaseItemPack(next)
                  setPurchaseItemPrice(name ? priceFor(name, next.kind, next.per) : "")
                  setPurchaseFormError("")
                }
                // Loose ↔ package: the content comes from the insumo, and the price follows unless it was typed by hand
                const changePack = (next: { kind: string; per: string }) => {
                  if (next.kind !== "Caja") resetMixed()
                  if (purchaseItemSelect && (!purchaseItemPrice || purchaseItemPrice === priceFor(purchaseItemSelect, purchaseItemPack.kind, purchaseItemPack.per)))
                    setPurchaseItemPrice(priceFor(purchaseItemSelect, next.kind, next.per))
                  setPurchaseItemPack(next)
                }
                const addItem = () => {
                  const count = toDecimal(purchaseItemQty)
                  const packPrice = mixed ? Math.round(Number(purchaseItemPrice) * 100) / 100 : Number(purchaseItemPrice)
                  const kind = purchaseItemPack.kind
                  // By the box/pack/sack: what reaches the stock is boxes × what each holds, in the insumo's unit,
                  // and the unit cost is the box price split over its content
                  const flavors = purchaseFlavors.map((flavor) => ({ name: flavor.name.trim().replace(/\s+/g, " "), qty: Number(flavor.qty) }))
                  const per = mixed ? mixedUnits : kind ? toDecimal(purchaseItemPack.per) : 1
                  if (mixed) {
                    if (!Number.isSafeInteger(count) || count < 1)
                      return setPurchaseFormError("Escribe un número entero de cajas mayor que cero.")
                    if (flavors.some(({ name, qty }) => !name || /[|;,·]/.test(name) || !Number.isSafeInteger(qty) || qty < 1))
                      return setPurchaseFormError("Escribe el nombre y las unidades enteras por caja de cada sabor. Evita comas y separadores en el nombre.")
                    if (new Set(flavors.map(({ name }) => normalizeName(name))).size !== flavors.length)
                      return setPurchaseFormError("Cada sabor debe aparecer una sola vez.")
                    if (!Number.isSafeInteger(count * per) || count * per > 999999999)
                      return setPurchaseFormError("La cantidad total excede el límite del inventario.")
                  }
                  if (!purchaseItemSelect) return setPurchaseFormError("Elige el insumo que vas a agregar.")
                  if (!(count > 0)) return setPurchaseFormError("La cantidad debe ser mayor que 0.")
                  if (kind && !(per > 0)) return setPurchaseFormError(`Escribe cuántos ${pickedUnit} trae cada ${kind.toLowerCase()}.`)
                  if (!(packPrice > 0)) return setPurchaseFormError(kind ? `Escribe el precio de cada ${kind.toLowerCase()}.` : "Escribe el precio unitario.")
                  if (packPrice > MAX_PRICE) return setPurchaseFormError(`El precio puede ser máximo ${fmt(MAX_PRICE)}.`)
                  if (mixed && Math.round(count * packPrice * 100) / 100 >= 10000000000)
                    return setPurchaseFormError("El total de las cajas excede el límite de la compra.")
                  const qty = Math.round(count * per * 1000) / 1000
                  if (!Number.isInteger(qty))
                    return setPurchaseFormError(`Lo que entra al inventario va en números enteros de ${pickedUnit}: ${qty.toLocaleString("es-CO")} no lo es.`)
                  if (mixed && purchaseMixedEdit !== null) {
                    const remaining = items.reduce((sum, item, index) => sum + (index !== purchaseMixedEdit && item.name === purchaseItemSelect ? Number(item.quantity) : 0), qty)
                    if (remaining < lostSoFar(purchaseItemSelect))
                      return setPurchaseFormError("La cantidad comprada no puede ser menor que las unidades registradas como pérdida.")
                  }
                  const price = Math.round((packPrice / per) * 100) / 100
                  const pack = mixed
                    ? `Caja surtida: ${count} × ${per} und a $${packPrice} · ${flavors.map(({ name, qty }) => `${qty} ${name}`).join(", ")}`
                    : kind ? `${count.toLocaleString("es-CO")} ${kind}${count === 1 ? "" : "s"} × ${per.toLocaleString("es-CO")} ${pickedUnit} a ${fmt(packPrice)}` : ""
                  const existing = items.find(
                    (i) => i.name === purchaseItemSelect && Number(i.unitPrice) === price && !i.pack && !pack,
                  )
                  const line = { name: purchaseItemSelect, quantity: String(qty), unitPrice: String(price), pack }
                  setItems(
                    mixed && purchaseMixedEdit !== null
                      ? items.map((item, index) => index === purchaseMixedEdit ? line : item)
                      : existing
                      ? items.map((i) => (i === existing ? { ...i, quantity: String(Number(i.quantity) + qty) } : i))
                      : [...items, line],
                  )
                  setPurchaseItemSelect("")
                  setPurchaseItemQty("1")
                  setPurchaseItemPrice("")
                  setPurchaseItemPack({ kind: "", per: "" })
                  resetMixed()
                  // Ready for the next one without the mouse
                  window.setTimeout(() => document.getElementById("purchase-supply-search")?.focus(), 0)
                  // A soda bought at or above its sale price would sell at a loss: say so (it still gets added)
                  const salePrice = Number(sodaProductRow(purchaseItemSelect)?.[2]) || 0
                  setPurchaseFormError(
                    isStockedExtra(purchaseItemSelect) && salePrice > 0 && price >= salePrice
                      ? `Ojo: «${purchaseItemSelect}» se vende a ${fmt(salePrice)} y la estás comprando a ${fmt(price)} por unidad: se vendería a pérdida. Revisa si el precio es por unidad o sube su precio de venta en Productos.`
                      : "",
                  )
                }
                const controlSt = { background: t.input, border: `1.5px solid ${t.inputB}`, color: t.text }
                const addOnEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
                  if (e.key !== "Enter") return
                  e.preventDefault()
                  addItem()
                }
                // The last purchase to this supplier: one click brings its insumos, quantities and prices back
                const lastPurchase = supplier
                  ? (rows.compras || [])
                      .filter((c) => String(c[0]) === supplier && isActiveStatus(c[5]))
                      .sort((a, b) => String(b[1]).localeCompare(String(a[1])))[0]
                  : undefined
                const lastLines = lastPurchase ? parsePurchaseLines(lastPurchase[6]).filter((line) => supplyInfo(line.name)) : []
                // "Enviar a pérdida": only for items already saved in this purchase (edit mode)
                const savedItems = modal.mode === "edit" ? parsePurchaseItems(row?.[6]) : []
                const lossOrigin = row ? purchaseLabel(row) : ""
                const lostSoFar = (name: string) =>
                  (rows.perdidas || [])
                    .filter((l) => !isReturnedLoss(l) && !!row && isLossOfPurchase(l, row) && String(l[0]) === name)
                    .reduce((sum, l) => sum + (parseFloat(String(l[1])) || 0), 0)
                const openLoss = (name: string) => {
                  const bought = savedItems
                    .filter((i) => i.name === name)
                    .reduce((sum, i) => sum + Number(i.quantity || 0), 0)
                  const max = bought - lostSoFar(name)
                  setLossError("")
                  if (!(max > 0)) {
                    setPurchaseNotice(`Ya registraste como pérdida todo el insumo «${name}» de esta compra.`)
                    return
                  }
                  setPurchaseNotice("")
                  const now = new Date()
                  setLossDraft({
                    insumo: name,
                    unit: String(supplyInfo(name)?.[2] ?? "und"),
                    max,
                    qty: "",
                    motivo: "",
                    responsable: user?.name ?? "",
                    fecha: [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-"),
                    origin: lossOrigin,
                    purchaseId: String(row?.[DB_SYNC.compras.idIndex] ?? ""),
                  })
                }
                return (
                  <section
                    key="purchase-items"
                    className="flex flex-col rounded-xl p-4 sm:col-span-2 lg:col-span-1 lg:col-start-2 lg:row-span-3 lg:row-start-1"
                    style={{ background: t.cardAlt, border: `1px solid ${t.border}` }}
                  >
                    <div className="flex items-center gap-2">
                      <span className="h-4 w-1 rounded-full" style={{ background: C.mustard }} />
                      <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: t.text, fontFamily: "League Spartan, sans-serif" }}>
                        Insumos comprados
                      </h4>
                    </div>
                    {!allowed.length && !sodaOptions.length ? (
                      <p className="mt-1 text-xs" style={{ color: C.red }}>
                        No hay insumos ni productos terminados disponibles para comprar.
                      </p>
                    ) : (
                      <>
                        <p className="mt-1 text-xs" style={{ color: t.muted }}>
                          {!supplier
                            ? <>Elige los insumos y el proveedor, en el orden que quieras. Al guardar, el proveedor quedará vendiéndolos.</>
                            : categories.length
                            ? <>Insumos de {categories.join(", ")}: lo que vende «{supplier}». Escribe para buscar cualquier otro; al guardar quedan en su lista.</>
                            : <>«{supplier}» aún no tiene compras: puedes elegir cualquier insumo. Al guardar, quedará vendiéndolo.</>}
                        </p>
                        <div className="mt-3 grid items-end gap-2 sm:grid-cols-[minmax(0,1fr)_120px_96px_120px_auto]">
                          <label className="flex min-w-0 flex-col gap-1 text-[11px] font-semibold" style={{ color: t.muted }}>
                            Insumo
                            {/* Search: type to filter the supplier's insumos, click one to pick it */}
                            <div className="relative">
                              <div className="flex items-center gap-2 rounded-xl px-3" style={controlSt}>
                                <span className="flex-shrink-0" style={{ color: t.muted }}>{Ico.search}</span>
                                <input
                                  type="text"
                                  value={purchaseSupplySearch ?? purchaseItemSelect}
                                  onChange={(e) => {
                                    setPurchaseSupplySearch(e.target.value)
                                    if (purchaseItemSelect) pickSupply("")
                                  }}
                                  onFocus={(e) => {
                                    setPurchaseSupplySearch("")
                                    e.target.select()
                                  }}
                                  onBlur={() => setTimeout(() => setPurchaseSupplySearch(null), 150)}
                                  onKeyDown={(e) => {
                                    if (e.key !== "Enter") return
                                    e.preventDefault()
                                    const q = normalizeName(purchaseSupplySearch ?? "")
                                    const first = searchPool(q)[0]
                                    if (first) {
                                      pickSupply(first)
                                      setPurchaseSupplySearch(null)
                                      window.setTimeout(() => document.getElementById("purchase-item-qty")?.focus(), 0)
                                    }
                                  }}
                                  id="purchase-supply-search"
                                  placeholder="Busca un insumo..."
                                  aria-label="Buscar insumo"
                                  className="w-full min-w-0 bg-transparent py-2.5 text-sm outline-none"
                                  style={{ color: t.text }}
                                />
                              </div>
                              {purchaseSupplySearch !== null && (
                                <div
                                  role="listbox"
                                  className="absolute left-0 right-0 top-full z-20 mt-1 max-h-56 overflow-y-auto rounded-xl py-1 shadow-lg"
                                  style={{ background: t.card, border: `1px solid ${t.border}` }}
                                >
                                  {(() => {
                                    const q = normalizeName(purchaseSupplySearch)
                                    const found = searchPool(q)
                                    return found.length ? (
                                      found.map((name) => (
                                        <button
                                          key={name}
                                          type="button"
                                          role="option"
                                          aria-selected={name === purchaseItemSelect}
                                          onMouseDown={(e) => e.preventDefault()}
                                          onClick={() => {
                                            pickSupply(name)
                                            setPurchaseSupplySearch(null)
                                          }}
                                          className="flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-1.5 text-left text-sm hover:opacity-80"
                                          style={{ color: t.text }}
                                        >
                                          <span className="min-w-0 truncate">{name}</span>
                                          <span className="flex-shrink-0 text-[11px]" style={{ color: t.muted }}>
                                            {String(supplyInfo(name)?.[2] ?? "")}
                                          </span>
                                        </button>
                                      ))
                                    ) : (
                                      <p className="px-3 py-2 text-center text-xs" style={{ color: t.muted }}>
                                        Ningún insumo coincide.
                                      </p>
                                    )
                                  })()}
                                </div>
                              )}
                            </div>
                          </label>
                          <label className="flex flex-col gap-1 text-[11px] font-semibold" style={{ color: t.muted }}>
                            Viene en
                            <select
                              value={purchaseItemPack.kind}
                              onChange={(e) =>
                                changePack({
                                  kind: e.target.value,
                                  per: e.target.value ? purchaseItemPack.per || String(packOf(supplyInfo(purchaseItemSelect))?.size ?? "") : "",
                                })
                              }
                              className="w-full cursor-pointer rounded-xl px-2 py-2.5 text-sm outline-none"
                              style={controlSt}
                            >
                              <option value="">{purchaseItemSelect ? `${pickedUnit} suelto` : "Suelto"}</option>
                              {PACK_KINDS.map((kind) => <option key={kind} value={kind}>{kind}</option>)}
                            </select>
                          </label>
                          <label className="flex flex-col gap-1 text-[11px] font-semibold" style={{ color: t.muted }}>
                            {purchaseItemPack.kind ? `${purchaseItemPack.kind}s` : "Cantidad"}
                            <input
                              id="purchase-item-qty"
                              type="text"
                              inputMode="decimal"
                              value={purchaseItemQty}
                              onChange={(e) => setPurchaseItemQty(e.target.value)}
                              onKeyDown={addOnEnter}
                              className="w-full rounded-xl px-3 py-2.5 text-sm outline-none"
                              style={controlSt}
                            />
                          </label>
                          <label className="flex flex-col gap-1 text-[11px] font-semibold" style={{ color: t.muted }}>
                            {purchaseItemPack.kind ? `Precio por ${purchaseItemPack.kind.toLowerCase()}` : "Precio unitario"}
                            <input
                              type="number"
                              min="0"
                              value={purchaseItemPrice}
                              onChange={(e) => setPurchaseItemPrice(e.target.value)}
                              onKeyDown={addOnEnter}
                              placeholder="$"
                              className="w-full rounded-xl px-3 py-2.5 text-sm outline-none"
                              style={controlSt}
                            />
                          </label>
                          <button
                            type="button"
                            onClick={addItem}
                            className="cursor-pointer rounded-xl px-4 py-2.5 text-xs font-bold hover:opacity-90"
                            style={{ background: "var(--brand-gold-gradient)", color: "var(--brand-gold-ink)" }}
                          >
                            {purchaseMixedEdit !== null ? "Actualizar caja" : "Agregar"}
                          </button>
                          {canMixFlavors && (
                            <div className="grid gap-2 rounded-xl p-3 sm:col-span-5" style={{ background: t.cardAlt, color: t.text }}>
                              <label className="flex items-center gap-2 text-xs font-semibold">
                                <input
                                  type="checkbox"
                                  checked={mixed}
                                  onChange={(event) => {
                                    if (!event.target.checked && purchaseMixedEdit !== null) {
                                      pickSupply("")
                                      return
                                    }
                                    setPurchaseFlavors(event.target.checked ? [{ ...blankFlavor }, { ...blankFlavor }] : [])
                                    if (event.target.checked && purchaseItemPrice === priceFor(purchaseItemSelect, "Caja", purchaseItemPack.per))
                                      setPurchaseItemPrice("")
                                    setPurchaseFormError("")
                                  }}
                                />
                                Caja con varios sabores
                              </label>
                              {mixed && (
                                <>
                                  <label className="flex items-center gap-2 text-xs">
                                    Sabores por caja
                                    <select
                                      value={purchaseFlavors.length}
                                      onChange={(event) => setPurchaseFlavors(Array.from(
                                        { length: Number(event.target.value) },
                                        (_, index) => purchaseFlavors[index] ?? { ...blankFlavor },
                                      ))}
                                      className="w-16 rounded-lg px-2 py-1"
                                      style={controlSt}
                                    >
                                      {Array.from({ length: 11 }, (_, index) => index + 2).map((count) => (
                                        <option key={count} value={count}>{count}</option>
                                      ))}
                                    </select>
                                  </label>
                                  {isHitDrink(purchaseItemSelect) && (
                                    <datalist id="purchase-hit-flavors">
                                      {["Mora", "Mango", "Frutas Tropicales", "Naranja Piña"].map((name) => <option key={name} value={name} />)}
                                    </datalist>
                                  )}
                                  {purchaseFlavors.map((flavor, index) => (
                                    <div key={index} className="grid w-full max-w-xs grid-cols-[minmax(0,1fr)_6.5rem] gap-2">
                                      <input
                                        aria-label={`Nombre del sabor ${index + 1}`}
                                        placeholder={`Sabor ${index + 1}`}
                                        list={isHitDrink(purchaseItemSelect) ? "purchase-hit-flavors" : undefined}
                                        maxLength={40}
                                        value={flavor.name}
                                        onChange={(event) => setPurchaseFlavors((current) => current.map((row, i) => i === index ? { ...row, name: event.target.value } : row))}
                                        onKeyDown={addOnEnter}
                                        className="min-w-0 rounded-lg px-2 py-1.5 text-sm"
                                        style={controlSt}
                                      />
                                      <input
                                        aria-label={`Unidades por caja del sabor ${index + 1}`}
                                        placeholder="Und. por caja"
                                        type="number"
                                        min="1"
                                        step="1"
                                        value={flavor.qty}
                                        onChange={(event) => setPurchaseFlavors((current) => current.map((row, i) => i === index ? { ...row, qty: event.target.value } : row))}
                                        onKeyDown={addOnEnter}
                                        className="min-w-0 rounded-lg px-2 py-1.5 text-sm"
                                        style={controlSt}
                                      />
                                    </div>
                                  ))}
                                  <span className="text-xs" style={{ color: t.muted }}>
                                    {mixedUnits} unidades por caja · {mixedUnits * (toDecimal(purchaseItemQty) || 0)} unidades en total
                                  </span>
                                </>
                              )}
                            </div>
                          )}
                          {!!purchaseItemPack.kind && !mixed && (
                            <label className="flex flex-wrap items-center gap-2 text-xs sm:col-span-5" style={{ color: t.text }}>
                              Cada {purchaseItemPack.kind.toLowerCase()} trae
                              <input
                                type="text"
                                inputMode="decimal"
                                value={purchaseItemPack.per}
                                onChange={(e) => changePack({ ...purchaseItemPack, per: e.target.value })}
                                onKeyDown={addOnEnter}
                                placeholder="24"
                                aria-label={`Contenido de cada ${purchaseItemPack.kind.toLowerCase()}`}
                                className="w-20 rounded-lg px-2 py-1.5 text-sm outline-none"
                                style={controlSt}
                              />
                              {pickedUnit}
                              {(() => {
                                const count = toDecimal(purchaseItemQty)
                                const per = toDecimal(purchaseItemPack.per)
                                const price = Number(purchaseItemPrice)
                                return count > 0 && per > 0 ? (
                                  <span style={{ color: t.muted }}>
                                    → entran {(count * per).toLocaleString("es-CO")} {pickedUnit} al inventario
                                    {price > 0 ? ` · ${fmt(Math.round((price / per) * 100) / 100)} por ${pickedUnit}` : ""}
                                  </span>
                                ) : null
                              })()}
                            </label>
                          )}
                        </div>
                      </>
                    )}
                    <div className="mt-3 flex flex-col lg:flex-1">
                      {items.length === 0 ? (
                        <div className="flex flex-col items-center justify-center gap-2 rounded-lg px-3 py-3 text-center text-xs lg:flex-1" style={{ border: `1.5px dashed ${t.inputB}`, color: t.muted }}>
                          <span className="hidden h-10 w-10 items-center justify-center rounded-xl lg:flex" style={{ background: `${C.mustard}14`, color: C.mustard }}>{Ico.shopping}</span>
                          Aún no has agregado insumos.
                          {lastLines.length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setItems(lastLines.map((line) => ({ name: line.name, quantity: String(line.quantity), unitPrice: String(line.unitPrice), pack: line.pack })))
                                setPurchaseFormError("")
                              }}
                              className="mt-1 flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold"
                              style={{ background: `${C.mustard}18`, color: C.mustard, border: `1px solid ${C.mustard}40` }}
                            >
                              {Ico.undo} Repetir la última compra ({lastLines.length} {lastLines.length === 1 ? "insumo" : "insumos"}, {formatDateLabel(String(lastPurchase?.[1] ?? ""))})
                            </button>
                          )}
                          {lastLines.length > 0 && <span className="text-[11px]">Luego cambias cantidades o precios si algo varió.</span>}
                        </div>
                      ) : (
                        items.map((item, index) => (
                          <div
                            key={`${item.name}-${index}`}
                            className="flex items-center gap-3 border-b py-2 text-sm last:border-b-0"
                            style={{ borderColor: t.border }}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="truncate font-semibold" style={{ color: t.text }}>{item.name}</div>
                              <div className="text-[11px]" style={{ color: t.muted }}>
                                {qtyLabel(Number(item.quantity), String(supplyInfo(item.name)?.[2] ?? "und"), packOf(supplyInfo(item.name)))} × {fmt(Number(item.unitPrice || 0))} c/u
                              </div>
                              {item.pack && (
                                <div className="text-[11px]" style={{ color: C.mustard }}>Vino en: {item.pack}</div>
                              )}
                              {savedItems.length > 0 && lostSoFar(item.name) > 0 && (
                                <div className="text-[11px] font-semibold" style={{ color: C.red }}>
                                  Perdido: {lostSoFar(item.name).toLocaleString("es-CO")} {String(supplyInfo(item.name)?.[2] ?? "und")}
                                </div>
                              )}
                            </div>
                            {purchaseItemEdit?.index === index ? (
                              <>
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  aria-label={`Cantidad de ${item.name}`}
                                  value={purchaseItemEdit.qty}
                                  onChange={(e) => setPurchaseItemEdit({ ...purchaseItemEdit, qty: e.target.value })}
                                  className="w-20 rounded-lg px-2 py-1.5 text-sm outline-none"
                                  style={controlSt}
                                />
                                <input
                                  type="number"
                                  min="0"
                                  aria-label={`Precio unitario de ${item.name}`}
                                  value={purchaseItemEdit.price}
                                  onChange={(e) => setPurchaseItemEdit({ ...purchaseItemEdit, price: e.target.value })}
                                  className="w-24 rounded-lg px-2 py-1.5 text-sm outline-none"
                                  style={controlSt}
                                />
                                <button
                                  type="button"
                                  title="Guardar cambios"
                                  aria-label={`Guardar cambios de ${item.name}`}
                                  onClick={() => {
                                    const qty = toDecimal(purchaseItemEdit.qty)
                                    const price = Number(purchaseItemEdit.price)
                                    if (!(qty > 0)) return setPurchaseFormError("La cantidad debe ser mayor que 0.")
                                    if (!(price > 0)) return setPurchaseFormError("Escribe el precio unitario.")
                                    if (price > MAX_PRICE) return setPurchaseFormError(`El precio unitario puede ser máximo ${fmt(MAX_PRICE)}.`)
                                    setItems(items.map((i, n) => (n === index ? { ...i, quantity: String(qty), unitPrice: String(price), pack: Number(i.quantity) === qty && Number(i.unitPrice) === price ? i.pack : "" } : i)))
                                    setPurchaseItemEdit(null)
                                    setPurchaseFormError("")
                                  }}
                                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg"
                                  style={{ color: "#2E7D60", background: "rgba(46,125,96,0.12)" }}
                                >
                                  {Ico.check}
                                </button>
                              </>
                            ) : (
                              <>
                                <span className="font-semibold" style={{ color: C.mustard }}>{fmt(item.total)}</span>
                                {(modal.mode === "add" || parseMixedPurchasePack(item.pack)) && <button
                                  type="button"
                                  title="Editar detalle de compra"
                                  aria-label={`Editar ${item.name}`}
                                  onClick={() => {
                                    const mixedPack = parseMixedPurchasePack(item.pack)
                                    if (mixedPack) {
                                      setPurchaseItemEdit(null)
                                      setPurchaseItemSelect(item.name)
                                      setPurchaseSupplySearch(null)
                                      setPurchaseItemQty(mixedPack.count)
                                      setPurchaseItemPrice(mixedPack.price)
                                      setPurchaseItemPack({ kind: "Caja", per: "" })
                                      setPurchaseFlavors(mixedPack.flavors)
                                      setPurchaseMixedEdit(index)
                                    } else {
                                      setPurchaseItemEdit({ index, qty: String(item.quantity), price: String(item.unitPrice ?? "") })
                                    }
                                    setPurchaseFormError("")
                                  }}
                                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg hover:opacity-80"
                                  style={{ color: C.mustard, background: `${C.mustard}14` }}
                                >
                                  {Ico.edit}
                                </button>}
                              </>
                            )}
                            {/* Not on an annulled purchase: its insumos already left the stock */}
                            {savedItems.some((i) => i.name === item.name) && isStatusActive(row?.[5] ?? "Activo") && (
                              <button
                                type="button"
                                title="Enviar este insumo a Pérdida de insumos"
                                aria-label={`Enviar ${item.name} a pérdida de insumos`}
                                onClick={() => openLoss(item.name)}
                                className="flex h-7 cursor-pointer items-center gap-1 rounded-lg px-2 text-[11px] font-bold hover:opacity-80"
                                style={{ color: C.amber, background: `${C.amber}18` }}
                              >
                                {Ico.alert} Pérdida
                              </button>
                            )}
                            <button
                              type="button"
                              aria-label={`Quitar ${item.name}`}
                              onClick={() => {
                                // Losses sent from this purchase need what was bought to stay in it
                                const lost = savedItems.length ? lostSoFar(item.name) : 0
                                const left = items
                                  .filter((other, i) => i !== index && other.name === item.name)
                                  .reduce((sum, other) => sum + Number(other.quantity || 0), 0)
                                if (lost > left)
                                  return setPurchaseFormError(
                                    `No puedes quitar «${item.name}»: ya hay ${lost.toLocaleString("es-CO")} ${String(supplyInfo(item.name)?.[2] ?? "und")} registrados como pérdida de esta compra.`,
                                  )
                                setItems(items.filter((_, i) => i !== index))
                                if (purchaseMixedEdit === index) pickSupply("")
                                else if (purchaseMixedEdit !== null && index < purchaseMixedEdit) setPurchaseMixedEdit(purchaseMixedEdit - 1)
                                setPurchaseItemEdit(null)
                              }}
                              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg"
                              style={{ color: C.red, background: `${C.red}10` }}
                            >
                              {Ico.x}
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                    {/* On a wide screen the total is in the summary on the left */}
                    <div className="mt-3 flex justify-end border-t pt-3 text-sm lg:hidden" style={{ borderColor: t.border, color: t.text }}>
                      <span>
                        Total: <strong style={{ color: C.mustard }}>{fmt(total)}</strong>
                      </span>
                    </div>
                    {purchaseFormError && (
                      <p className="mt-2 text-xs font-medium" style={{ color: C.red }} role="alert">
                        {purchaseFormError}
                      </p>
                    )}
                    {purchaseNotice && (
                      <p
                        className="mt-2 rounded-lg px-3 py-2 text-xs font-medium"
                        style={{ background: "rgba(58,109,94,0.12)", color: "#2E7D60" }}
                        role="status"
                      >
                        {purchaseNotice}
                      </p>
                    )}
                  </section>
                )
              }
              const isLocalClient =
                isClient && String(formData["6"] ?? "").toLowerCase() === "sí"
              const requiredFormField =
                !isView &&
                getRequiredFormKeys(modal.section, formData, modal.mode).includes(f.key)
              const fieldValidationError = isView ? undefined : formFieldErrors[f.key]
              if (isClient && !isView && f.key === "5") {
                const part = (key: string) => String(formData[`a_${key}`] ?? "")
                const parts: AddressParts = Object.fromEntries(
                  ["via", "num", "cruce", "placa", "interior", "tipo", "d0", "d1", "d2"].map((key) => [key, part(key).trim()]),
                )
                const setPart = (key: string, value: string) => {
                  const next = { ...parts, [key]: value.trim() }
                  // Changing the housing type clears the details of the previous one
                  if (key === "tipo") ["d0", "d1", "d2"].forEach((k) => (next[k] = ""))
                  setFormData((current) => ({
                    ...current,
                    [`a_${key}`]: value,
                    ...(key === "tipo" ? { a_d0: "", a_d1: "", a_d2: "" } : {}),
                    "5": composeAddress(next),
                  }))
                  setFormFieldErrors((current) => ({ ...current, "5": "" }))
                }
                const controlSt = { background: t.input, border: `1.5px solid ${t.inputB}`, color: t.text }
                const small = "flex min-w-0 flex-col gap-1 text-[11px]"
                const input = (key: string, label: string, placeholder = "") => (
                  <label key={key} className={small} style={{ color: t.muted }}>
                    {label}
                    <input
                      value={part(key)}
                      onChange={(event) => setPart(key, event.target.value)}
                      placeholder={placeholder}
                      className="w-full min-w-0 rounded-xl px-3 py-2.5 text-sm outline-none"
                      style={controlSt}
                    />
                  </label>
                )
                const housing = HOUSING[parts.tipo]
                const preview = String(formData["5"] ?? "")
                return (
                  <div key="5" className="flex flex-col gap-3 rounded-2xl p-4 sm:col-span-2" style={{ border: `1px solid ${fieldValidationError ? C.red : t.border}` }}>
                    <div className="flex items-center gap-2">
                      <span style={{ color: C.mustard }}>{Ico.mapPin}</span>
                      <span className="text-xs font-semibold" style={{ color: fieldValidationError ? C.red : t.muted }}>
                        Dirección principal *
                      </span>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-[minmax(0,1.3fr)_repeat(3,minmax(0,1fr))]">
                      <label className={small} style={{ color: t.muted }}>
                        Vía
                        <select
                          value={part("via")}
                          onChange={(event) => setPart("via", event.target.value)}
                          className="w-full min-w-0 cursor-pointer rounded-xl px-3 py-2.5 text-sm outline-none"
                          style={{ ...controlSt, color: part("via") ? t.text : t.muted }}
                        >
                          <option value="">Calle, carrera...</option>
                          {ADDRESS_VIAS.map((via) => <option key={via} value={via}>{via}</option>)}
                        </select>
                      </label>
                      {input("num", "Número", "45A")}
                      {input("cruce", "#", "12 Sur")}
                      {input("placa", "-", "08")}
                    </div>
                    <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
                      {input("interior", "Interior (opcional)", "2")}
                      <label className={small} style={{ color: t.muted }}>
                        Tipo de vivienda (opcional)
                        <select
                          value={part("tipo")}
                          onChange={(event) => setPart("tipo", event.target.value)}
                          className="w-full min-w-0 cursor-pointer rounded-xl px-3 py-2.5 text-sm outline-none"
                          style={{ ...controlSt, color: part("tipo") ? t.text : t.muted }}
                        >
                          <option value="">Selecciona...</option>
                          {Object.keys(HOUSING).map((type) => <option key={type} value={type}>{type}</option>)}
                        </select>
                      </label>
                    </div>
                    {housing && (
                      <div
                        className={`grid gap-2 rounded-xl p-3 ${housing.labels.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}
                        style={{ background: t.cardAlt }}
                      >
                        {housing.labels.map((label, i) => input(`d${i}`, `${label} (opcional)`))}
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span style={{ color: t.muted }}>Así queda:</span>
                      <span style={{ color: preview ? t.text : t.muted }}>
                        {preview || "Elige la vía y escribe los tres números."}
                      </span>
                    </div>
                    {fieldValidationError && (
                      <span role="alert" className="text-[10px] font-medium" style={{ color: C.red }}>
                        Completa la vía y los tres números de la dirección.
                      </span>
                    )}
                  </div>
                )
              }
              // A return's date is the day it's registered: shown, not chosen
              if (isReturns && f.key === "5") {
                const date = String((isView ? row?.[5] : formData["5"]) || getCurrentDateTimeParts().date).slice(0, 10)
                const shown = new Date(`${date}T00:00:00`)
                return (
                  <div key="5" className="flex min-w-0 flex-col gap-1.5">
                    <span className="text-xs font-semibold" style={{ color: t.muted }}>Fecha de la devolución</span>
                    <div className="rounded-xl px-3.5 py-2.5 text-sm font-semibold" style={{ background: t.cardAlt, border: `1px dashed ${t.inputB}`, color: t.text }}>
                      {Number.isNaN(shown.getTime()) ? date : shown.toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" }).replace(".", "")}
                    </div>
                    {!isView && <span className="text-[11px]" style={{ color: t.muted }}>Es la fecha de hoy y no se cambia.</span>}
                  </div>
                )
              }
              if (isReturns && f.key === "1") {
                const saleCode = String((isView ? row?.[1] : formData["1"]) ?? "")
                const sale = (rows.ventas || []).find((v) => String(v[0]) === saleCode)
                const lines = getSaleOrderLines(sale ?? null).filter((line) => !line.parentId)
                const date = new Date(`${String(sale?.[3] ?? "").slice(0, 10)}T00:00:00`)
                return (
                  <div key="1" className="flex min-w-0 flex-col gap-2 rounded-2xl px-4 py-3 sm:col-span-2" style={{ background: t.cardAlt, border: `1px solid ${fieldValidationError ? C.red : t.border}` }}>
                    {!isView && (
                      <label className="flex min-w-0 flex-col gap-1 text-xs font-semibold" style={{ color: fieldValidationError ? C.red : t.muted }}>
                        Busca la venta *
                        <div className="search-control flex items-center gap-2 rounded-full px-3">
                          <span className="flex-shrink-0" style={{ color: t.muted }}>{Ico.search}</span>
                          <SuggestInput
                            t={t}
                            value={saleCode}
                            onChange={(v) => {
                              const code = v.trim()
                              setFormData((current) => ({ ...current, "1": code, "6": "[]" }))
                              setFormFieldErrors((current) => ({ ...current, "1": "" }))
                            }}
                            options={(rows.ventas || [])
                              .filter((v) => !saleReturnBlock(v))
                              .map((v) => ({ value: String(v[0]), hint: [String(v[2] ?? ""), clientDocOf(String(v[2] ?? "")), fmt(Number(v[7]) || 0)].filter(Boolean).join(" · ") }))}
                            empty="No hay ventas que se puedan devolver con ese dato"
                            placeholder="Código de la venta, cliente o documento..."
                            className="w-full min-w-0 bg-transparent py-2.5 text-sm font-normal outline-none"
                            style={{ color: t.text }}
                          />
                          {saleCode && (
                            <button
                              type="button"
                              className="search-clear"
                              aria-label="Limpiar venta seleccionada"
                              onClick={() => setFormData((current) => ({ ...current, "1": "", "6": "[]" }))}
                            >
                              ×
                            </button>
                          )}
                        </div>
                        {fieldValidationError && <span className="text-[10px] font-medium">{fieldValidationError}</span>}
                        <span className="text-[10px] font-normal" style={{ color: t.muted }}>
                          Solo salen las ventas que se pueden devolver: directas, o con su orden de producción en «Entregado».
                        </span>
                      </label>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-[11px]" style={{ color: t.muted }}>Venta asociada</div>
                        <div className="text-sm font-semibold" style={{ color: t.text }}>{saleCode || "—"}</div>
                      </div>
                      {sale && <span className="text-lg font-semibold" style={{ color: C.mustard }}>{fmt(Number(sale[7]) || 0)}</span>}
                    </div>
                    {sale ? (
                      <>
                        <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                          {([
                            ["Cliente", String(sale[2] || "—")],
                            ["Fecha", Number.isNaN(date.getTime()) ? String(sale[3] || "—") : date.toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" })],
                            ["Método de pago", String(sale[5] || "—")],
                            ["Pedido", String(sale[9] || "Sin pedido")],
                          ] as const).map(([label, value]) => (
                            <div key={label} className="min-w-0 rounded-xl px-3 py-2" style={{ background: t.cardAlt }}>
                              <div className="text-[11px]" style={{ color: t.muted }}>{label}</div>
                              <div className="break-words" style={{ color: t.text }}>{value}</div>
                            </div>
                          ))}
                        </div>
                        {(() => {
                          const allLines = getSaleOrderLines(sale ?? null)
                          let chosen: { id: string; product: string; quantity: number; unitPrice: number; parentId?: string }[] = []
                          try {
                            chosen = JSON.parse(String((isView ? row?.[6] : formData["6"]) || "[]"))
                          } catch {
                            chosen = []
                          }
                          // Everything sold comes back: all its products and additions, plus the delivery (the sale's total)
                          const lines = isView ? chosen : allLines
                          const productsTotal = lines.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0)
                          const saleTotal = isView ? Number(row?.[8]) || productsTotal : Number(sale[7] ?? sale[6]) || productsTotal
                          const delivery = Math.max(0, saleTotal - productsTotal)
                          if (!isView && !allLines.length) return <p className="text-xs" style={{ color: t.muted }}>Esta venta no tiene el detalle de sus productos.</p>
                          return (
                            <div className="rounded-xl px-3 py-2.5" style={{ background: `${C.red}08`, border: `1px solid ${C.red}25` }}>
                              <div className="mb-1 text-[11px] font-semibold" style={{ color: C.red }}>
                                {isView ? "Se devolvió todo lo vendido" : "Se devuelve todo lo vendido"}
                              </div>
                              {lines.length ? (
                                lines.map((item) => (
                                  <div key={item.id} className={`flex justify-between gap-3 text-sm ${"parentId" in item && item.parentId ? "pl-4" : ""}`} style={{ color: t.text }}>
                                    <span className="min-w-0 break-words">{"parentId" in item && item.parentId ? "+ " : ""}{item.product} ×{item.quantity}</span>
                                    <span className="flex-shrink-0">{fmt(item.quantity * item.unitPrice)}</span>
                                  </div>
                                ))
                              ) : (
                                <span className="text-xs" style={{ color: t.muted }}>No se registraron productos (devolución anterior a este cambio).</span>
                              )}
                              {delivery > 0 && (
                                <div className="flex justify-between gap-3 text-sm" style={{ color: t.text }}>
                                  <span>Domicilio</span>
                                  <span>{fmt(delivery)}</span>
                                </div>
                              )}
                              <div className="mt-1 flex justify-between border-t pt-1 text-sm font-semibold" style={{ borderColor: `${C.red}25`, color: C.red }}>
                                <span>{isView ? "Total devuelto" : "Total a devolver"}</span>
                                <span>{fmt(saleTotal)}</span>
                              </div>
                            </div>
                          )
                        })()}
                      </>
                    ) : (
                      <p className="text-xs" style={{ color: t.muted }}>
                        {saleCode ? "No se encontró una venta con ese código." : "Aún no has elegido la venta."}
                      </p>
                    )}
                  </div>
                )
              }
              if (isSupplier && !isView && f.key === "15") {
                const types = SUPPLIER_TYPES
                // Type chosen: it shows in the page header (with «Cambiar tipo»), only its form below
                if (chosenSupplierType) return null
                return (
                  <div key="15" className="flex flex-col gap-1.5 sm:col-span-2 lg:col-span-4">
                    {!formData["15"] && (
                      <p className="text-xs font-semibold" style={{ color: t.muted }}>
                        ¿Qué tipo de proveedor vas a registrar?
                      </p>
                    )}
                    <div role="radiogroup" aria-label="Tipo de persona" className="grid gap-3 sm:grid-cols-2">
                      {types.map((type) => {
                        const on = formData["15"] === type.value
                        return (
                          <button
                            key={type.value}
                            type="button"
                            role="radio"
                            aria-checked={on}
                            onClick={() => updateAdminField("proveedores", "15", type.value)}
                            className={`flex cursor-pointer items-center gap-3 rounded-xl px-4 text-left transition ${formData["15"] ? "py-2.5" : "py-5"}`}
                            style={{
                              background: on ? `${C.mustard}14` : t.input,
                              border: `1.5px solid ${on ? C.mustard : fieldValidationError ? C.red : t.inputB}`,
                              color: t.text,
                            }}
                          >
                            <span
                              className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl"
                              style={{ background: on ? C.mustard : `${C.mustard}18`, color: on ? "#fff" : C.mustard }}
                            >
                              {type.icon}
                            </span>
                            <span className="min-w-0">
                              <span className="block text-sm font-bold">{type.value}</span>
                              <span className="block text-[11px]" style={{ color: t.muted }}>{type.hint}</span>
                            </span>
                          </button>
                        )
                      })}
                    </div>
                    {fieldValidationError && (
                      <span role="alert" className="text-[10px] font-medium" style={{ color: C.red }}>
                        Elige el tipo de persona.
                      </span>
                    )}
                  </div>
                )
              }
              if (isSupplier && !isView && !formData["15"]) return null
              // Supplier detail: insumos grouped by category
              if (isSupplier && isView && f.key === "7") {
                const names = splitList(String(row?.[7] ?? ""))
                return (
                  <div key="7" className="flex flex-col gap-1.5 sm:col-span-2 lg:col-span-4">
                    <span className="text-xs font-semibold" style={{ color: t.muted }}>
                      Insumos que suministra ({names.length})
                    </span>
                    {names.length ? (
                      renderSupplyGroups(names, "sm:grid-cols-2 lg:grid-cols-3")
                    ) : (
                      <span className="text-sm" style={{ color: t.muted }}>Sin insumos asignados.</span>
                    )}
                  </div>
                )
              }
              // Supplier form: pick which insumos this supplier sells (search box that opens a list)
              if (isSupplier && !isView && f.key === "7") {
                const selected = splitList(String(formData["7"] ?? ""))
                // Insumos already bought from this supplier (purchases not annulled) can't be taken off its list
                const supplierName = String((modal.mode === "edit" ? row?.[0] : formData["0"]) ?? "")
                const bought = new Set(
                  getSupplierPurchases(supplierName)
                    .filter((purchase) => String(purchase[5]) !== "Anulado")
                    .flatMap((purchase) => parsePurchaseLines(purchase[6]).map((line) => line.name)),
                )
                const locked = selected.filter((name) => bought.has(name))
                const setSelected = (next: string[]) =>
                  updateAdminField("proveedores", "7", [...new Set([...locked, ...next])].join(", "))
                const toggleSupply = (name: string) =>
                  bought.has(name) && selected.includes(name)
                    ? undefined
                    : setSelected(selected.includes(name) ? selected.filter((item) => item !== name) : [...selected, name])
                // Active insumos, plus any already chosen (even if deactivated later), grouped by category
                const query = normalizeName(supplierSupplySearch)
                const groups = new Map<string, string[]>()
                ;(rows.insumos || [])
                  .filter((r) => isActiveStatus(r[12]) || selected.includes(String(r[0])))
                  .forEach((r) => {
                    const name = String(r[0] ?? "").trim()
                    if (!name || (query && !normalizeName(name).includes(query))) return
                    const category = String(r[1] ?? "").trim() || "Sin categoría"
                    groups.set(category, [...(groups.get(category) || []), name])
                  })
                // Sodas not bought yet (no insumo): offered too, the first purchase creates them
                sodaOptions
                  .filter((name) => !supplyInfo(name) && (!query || normalizeName(name).includes(query)))
                  .forEach((name) => groups.set("Bebidas", [...(groups.get("Bebidas") || []), name]))
                const categories = [...groups.keys()].sort((x, y) => x.localeCompare(y))
                const menu = supplierSupplyOpen
                const openMenu = (box: HTMLElement) => setSupplierSupplyOpen(box.getBoundingClientRect())
                const closeMenu = () => {
                  setSupplierSupplyOpen(null)
                  setSupplierSupplySearch("")
                }
                // Opens upwards when there's no room below
                const opensDown = !menu || window.innerHeight - menu.bottom >= 280 || menu.top < 280
                return (
                  <div
                    key="7"
                    className={`mt-1 flex min-w-0 flex-col gap-1 border-t pt-4 sm:col-span-2 ${companySupplierForm ? "lg:mt-0 lg:pt-2" : ""} ${naturalSupplierForm ? "lg:col-span-4" : "lg:col-span-6 lg:row-start-5"}`}
                    style={{ borderColor: t.border }}
                  >
                    <div className="flex flex-col gap-1 lg:flex-row lg:items-center lg:gap-6">
                    <div className="mb-1 lg:mb-0 lg:w-[30rem] lg:flex-none">
                      <div className="flex items-center gap-2">
                        <span className="h-4 w-1 rounded-full" style={{ background: C.mustard }} />
                        <label
                          htmlFor="supplier-supplies"
                          className="text-xs font-bold uppercase tracking-wider"
                          style={{ color: fieldValidationError ? C.red : t.text, fontFamily: "League Spartan, sans-serif" }}
                        >
                          Insumos que vende{requiredFormField && " *"}
                        </label>
                      </div>
                      <p className="mt-0.5 pl-3 text-[11px]" style={{ color: t.muted }}>
                        Solo estos insumos se podrán elegir al registrar una compra a este proveedor.
                      </p>
                      {locked.length > 0 && (
                        <p className="pl-3 text-[11px]" style={{ color: t.muted }}>
                          🔒 Con candado: ya tienen compras y no se pueden quitar.
                        </p>
                      )}
                    </div>
                    <div className="flex min-w-0 items-center gap-2 lg:flex-1">
                      <div
                        className="search-control flex min-w-0 flex-1 cursor-text items-center gap-2 rounded-full px-3 py-2"
                        style={{ background: t.input, border: `1.5px solid ${fieldValidationError ? C.red : menu ? C.mustard : t.inputB}` }}
                        onClick={(e) => openMenu(e.currentTarget)}
                      >
                        <span className="flex-shrink-0" style={{ color: t.muted }}>{Ico.search}</span>
                        <input
                          id="supplier-supplies"
                          role="combobox"
                          aria-expanded={!!menu}
                          aria-controls="supplier-supplies-list"
                          autoComplete="off"
                          value={supplierSupplySearch}
                          onFocus={(e) => openMenu(e.currentTarget.parentElement!)}
                          onChange={(e) => {
                            setSupplierSupplySearch(e.target.value)
                            if (!menu) openMenu(e.currentTarget.parentElement!)
                          }}
                          onKeyDown={(e) => e.key === "Escape" && closeMenu()}
                          placeholder={
                            selected.length
                              ? `${selected.length} seleccionado${selected.length === 1 ? "" : "s"} · buscar para agregar...`
                              : "Selecciona los insumos..."
                          }
                          className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                          style={{ color: t.text }}
                        />
                        {supplierSupplySearch && (
                          <button
                            type="button"
                            className="search-clear"
                            aria-label="Limpiar búsqueda de insumos"
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => setSupplierSupplySearch("")}
                          >
                            ×
                          </button>
                        )}
                        <span className="flex-shrink-0" style={{ color: t.muted }}>{Ico.chevDown}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => openChildForm("insumos")}
                        title="Crear un insumo nuevo y volver a este proveedor"
                        className="flex flex-shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold"
                        style={{ background: `${C.mustard}18`, color: C.mustard, border: `1.5px solid ${C.mustard}40` }}
                      >
                        {Ico.plus} Crear insumo
                      </button>
                    </div>
                    </div>
                    {menu && (
                      <>
                        {/* Click outside closes the list */}
                        <div className="fixed inset-0 z-[60]" onClick={closeMenu} />
                        <div
                          id="supplier-supplies-list"
                          role="listbox"
                          aria-multiselectable="true"
                          className="fixed z-[61] overflow-y-auto rounded-xl p-1.5 shadow-xl"
                          style={{
                            left: menu.left,
                            width: menu.width,
                            maxHeight: 260,
                            ...(opensDown ? { top: menu.bottom + 4 } : { bottom: window.innerHeight - menu.top + 4 }),
                            background: t.card,
                            border: `1px solid ${t.border}`,
                            scrollbarWidth: "thin",
                          }}
                        >
                          {!categories.length ? (
                            <p className="px-2 py-3 text-center text-xs" style={{ color: t.muted }}>
                              {supplierSupplySearch
                                ? `No hay insumos que coincidan con «${supplierSupplySearch}». Si es nuevo, usa «Crear insumo».`
                                : "No hay insumos registrados."}
                            </p>
                          ) : (
                            categories.map((category) => {
                              const names = groups.get(category)!.sort((x, y) => x.localeCompare(y))
                              const allOn = names.every((name) => selected.includes(name))
                              return (
                                <div key={category} className="mb-1 last:mb-0">
                                  <div className="flex items-center justify-between gap-2 px-2 py-1">
                                    <span className="text-[10px] font-bold uppercase tracking-wide" style={{ color: t.muted }}>
                                      {category}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setSelected(allOn ? selected.filter((n) => !names.includes(n)) : [...selected, ...names])
                                      }
                                      className="cursor-pointer text-[10px] font-semibold"
                                      style={{ color: C.mustard }}
                                    >
                                      {allOn ? "Quitar todos" : "Todos"}
                                    </button>
                                  </div>
                                  {names.map((name) => (
                                    <label
                                      key={name}
                                      role="option"
                                      aria-selected={selected.includes(name)}
                                      className="flex min-w-0 cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs"
                                      style={{ color: t.text, background: selected.includes(name) ? `${C.mustard}12` : "transparent" }}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={selected.includes(name)}
                                        disabled={locked.includes(name)}
                                        title={locked.includes(name) ? "Ya tiene compras a este proveedor: no se puede quitar" : undefined}
                                        onChange={() => toggleSupply(name)}
                                        style={{ accentColor: C.mustard }}
                                      />
                                      <span className="min-w-0 break-words">{name}</span>
                                    </label>
                                  ))}
                                </div>
                              )
                            })
                          )}
                        </div>
                      </>
                    )}
                    {selected.length > 0 && renderSupplyGroups(selected, "sm:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(16rem,1fr))]", toggleSupply, locked)}
                    {fieldValidationError && (
                      <span role="alert" className="text-[10px] font-medium" style={{ color: C.red }}>
                        {fieldValidationError}
                      </span>
                    )}
                  </div>
                )
              }
              const naturalSupplier =
                isSupplier && isNaturalSupplier(isView ? row?.[15] : formData["15"])
              // Client and order details: their own layout
              if (isView && (isClient || isPedido || isSales)) return null
              // A sale's total is never typed: it shows once the order is chosen
              if (isSales && f.key === "6" && !(rows.pedidos || []).some((p) => String(p[0]) === String(formData["8"] ?? "").trim()))
                return null
              const fieldLabel =
                naturalSupplier && f.key === "0"
                  ? "Nombre completo"
                  : isSupply && f.key === "7"
                      ? "¿Lo preparan ustedes?"
                      : isSupply && f.key === "6" && !isView
                        ? "Se compra · opcional"
                      : f.label
              const fieldRowIndex = Number(f.key) + rowOffset
              const val = isView
                ? String(row ? (row[fieldRowIndex] ?? "—") : "—")
                : formData[f.key] || ""
              const fieldOptions =
                isProduction && f.key === "0"
                  ? availableProductionProducts
                  : isSales && f.key === "0"
                    ? sellerOptions
                  : (isSales && f.key === "1") ||
                        (isPedido && f.key === "0") ||
                        (isReturns && f.key === "2")
                      ? clientOptions
                      : isPurchase && f.key === "0" && namesOf("proveedores").length
                        ? // Only active suppliers, plus the one an existing purchase already has
                          [...new Set([
                            ...(rows.proveedores || []).filter((r) => isActiveStatus(r[6])).map((r) => String(r[0])),
                            ...(formData["0"] ? [String(formData["0"])] : []),
                          ])]
                        : modal.section === "perdidas" && f.key === "0" && formData["10"]
                          ? // Only what came in the chosen purchase
                            [...new Set([
                              ...parsePurchaseLines(
                                (rows.compras || []).find((c) => String(c[DB_SYNC.compras.idIndex]) === String(formData["10"]))?.[6],
                              ).map((l) => l.name),
                              ...(formData["0"] ? [String(formData["0"])] : []),
                            ])]
                        : modal.section === "perdidas" && f.key === "0" && namesOf("insumos").length
                          ? [...new Set([
                              ...(rows.insumos || []).filter((r) => isActiveStatus(r[12])).map((r) => String(r[0])),
                              // a soda (a broken bottle) is lost from its product's stock
                              ...(rows.producto || []).filter((p) => ((p[1] === SODA_PRODUCT && isSodaName(p[0])) || p[1] === ADDITION_PRODUCT) && isActiveStatus(p[4])).map((p) => String(p[0])),
                              ...(formData["0"] ? [String(formData["0"])] : []),
                            ])]
                          : modal.section === "perdidas" && f.key === "3"
                            ? staffOptions
                          : isSupply && f.key === "1" && namesOf("cat-insumos").length
                            ? // Active categories only, plus the one the insumo already has
                              [...new Set([
                                ...(rows["cat-insumos"] || []).filter((r) => isActiveStatus(r[2] || "Activa")).map((r) => String(r[0])),
                                ...(formData["1"] ? [String(formData["1"])] : []),
                              ])]
                            : isUser && f.key === "3" && namesOf("roles").length
                              ? (rows.roles || []).filter((r) => isActiveStatus(r[2])).map((r) => String(r[0]))
                              : f.options
              const visibleFieldOptions =
                isUser &&
                f.key === "1" &&
                String(formData["3"] ?? "").toLowerCase() !== "cliente"
                            ? fieldOptions?.filter((option) => option !== "Tarjeta de Identidad")
                            : fieldOptions
              // What the customer can pick in the store: menu products and drinks. Additions and sauces aren't
              // sold alone: they're chosen for each meal of the order ("+ Adiciones y salsas")
              const notAlone = ["adiciones", "salsas", "sabores de bebida", "producto de insumo"]
              const pedidoCategories = [
                "Todas",
                ...new Set(
                  (rows["cat-producto"] || [])
                    .filter((category) => String(category[2] ?? "Activa").toLowerCase() !== "inactiva")
                    .map((category) => String(category[0] ?? "").trim())
                    .filter((name) => name && !notAlone.includes(normalizeName(name))),
                ),
              ]
              const filteredOrderProducts = availableProductos.filter((productName) => {
                const product = rows.producto?.find((item) => item[0] === productName)
                const category = normalizeName(String(product?.[1] ?? ""))
                return (
                  !!product &&
                  !isSupplyProductRow(product) &&
                  !notAlone.includes(category) &&
                  Number(product[2]) > 0 &&
                  (pedidoProductCategory === "Todas" || String(product[1] ?? "") === pedidoProductCategory) &&
                  normalizeName(productName).includes(normalizeName(pedidoProductSearch.trim()))
                )
              })
              // Only a meal takes additions (not a sauce, a drink or an addition), like in the store
              const isMeal = (category: string, name: string) =>
                !["adiciones", "salsas", "bebidas", "sabores de bebida"].includes(normalizeName(category)) && !isSodaName(name)
              const selectedOrderProduct = rows.producto?.find((item) => item[0] === pedidoProductoSelect)
              const isSelectedAddition = String(selectedOrderProduct?.[1] ?? "").toLowerCase() === "adiciones"
              const updateFieldValue = (value: string) => {
                // A typed future date becomes today (the calendar already stops at today)
                if (((isPurchase && f.key === "1") || (modal.section === "perdidas" && f.key === "4") || (isProduction && f.key === "3") || (isReturns && f.key === "5")) && value > getCurrentDateTimeParts().date)
                  value = getCurrentDateTimeParts().date
                if (isSales && f.key === "1" && value === "__new_client__") {
                  setQuickClientForm({})
                  setQuickClientErrors({})
                  setQuickClientError("")
                  setQuickClientOpen(true)
                  return
                }
                if (isPurchase && f.key === "0") {
                  // Changing supplier keeps the insumos already added, and the sodas the new supplier sells
                  const allowed = [...purchaseSupplies(value), ...(rows.insumos || []).map((i) => String(i[0]))]
                  const nextForm = {
                    ...formData,
                    "0": value,
                    "6": String(formData["6"] ?? "")
                      .split("\n")
                      .filter((line) => allowed.includes(line.split("|")[0].trim()))
                      .join("\n"),
                  }
                  setFormData(nextForm)
                  if (formValidationAttempted) {
                    setFormFieldErrors(
                      validateManagedForm(modal.section, nextForm, modal.mode),
                    )
                  }
                  setPurchaseItemSelect("")
                  setPurchaseItemPrice("")
                  setPurchaseFormError("")
                  return
                }
                if (["usuarios", "clientes", "proveedores"].includes(modal.section)) {
                  const normalized =
                    (modal.section === "usuarios" && f.key === "2") ||
                    (modal.section === "clientes" && f.key === "2") ||
                    (isSupplier && f.key === "9")
                      ? normalizeDocumentInput(
                          value,
                          String(formData[isSupplier ? "8" : "1"] ?? ""),
                        )
                      : ((modal.section === "clientes" && f.key === "3") ||
                          (isUser && ["9", "12"].includes(f.key)) ||
                          (isSupplier && ["3", "12"].includes(f.key)))
                        ? normalizePhoneInput(value)
                        : isSupplier && f.key === "1"
                          ? value.replace(/[^0-9.-]/g, "").slice(0, 20)
                          : value
                  updateAdminField(modal.section, f.key, normalized)
                  return
                }
                updateAdminField(modal.section, f.key, value)
              }
              return (
                <Fragment key={f.key}>
                {/* Insumo form in three parts: what it is, how much there is, who makes or sells it */}
                {isSupply && !isView && (f.key === "0" || f.key === (modal.mode === "add" ? "5" : "4") || (f.key === "7" && sheetBeside)) && (
                  <div
                    className={`sm:col-span-full ${f.key === "0" || (sheetBeside && f.key === "7") ? "" : "mt-1 border-t pt-4"} ${
                      sheetBeside ? "" : f.key === "0" ? "lg:col-span-2 lg:col-start-1 lg:row-start-1" : "lg:col-span-2 lg:col-start-3 lg:row-start-1 lg:mt-0 lg:border-t-0 lg:pt-0"
                    }`}
                    style={{ borderColor: t.border }}
                  >
                    <div className="flex items-center gap-2">
                      <span className="h-4 w-1 rounded-full" style={{ background: C.mustard }} />
                      <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: t.text, fontFamily: "League Spartan, sans-serif" }}>
                        {f.key === "0" ? "Datos del insumo" : f.key === "7" ? "Preparación" : "Inventario"}
                      </h4>
                    </div>
                    <p className="mt-0.5 pl-3 text-[11px]" style={{ color: t.muted }}>
                      {f.key === "0"
                        ? "Cómo se llama y en qué unidad se cuenta."
                        : f.key === "7"
                          ? sheetBeside ? "Solo si lo preparan ustedes." : "Solo si lo preparan ustedes, como una salsa de la casa."
                          : "Desde qué cantidad te avisamos que queda poco."}
                    </p>
                  </div>
                )}
                {isSales && !isView && (f.key === "1" || f.key === "0") && (
                  <div
                    className={`flex items-center gap-2 sm:col-span-3 ${f.key === "1" ? "" : "mt-1 border-t pt-4"}`}
                    style={{ borderColor: t.border }}
                  >
                    <span className="h-4 w-1 rounded-full" style={{ background: C.mustard }} />
                    <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: t.text, fontFamily: "League Spartan, sans-serif" }}>
                      {f.key === "1" ? "Cliente y fecha" : "Datos de la venta"}
                    </h4>
                  </div>
                )}
                {isPedido && !isView && ["0", "1"].includes(f.key) && (
                  <div
                    className={`flex items-center gap-2 ${f.key === "0" ? "sm:col-span-2" : ""}`}
                    style={{ borderColor: t.border }}
                  >
                    <span className="h-4 w-1 rounded-full" style={{ background: C.mustard }} />
                    <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: t.text, fontFamily: "League Spartan, sans-serif" }}>
                      {f.key === "0" ? "Cliente y pago" : "Productos del pedido"}
                    </h4>
                  </div>
                )}
                {isPnc && !isView && f.key === "3" && (
                  <div className="mt-1 flex items-center gap-2 border-t pt-4 sm:col-span-2" style={{ borderColor: t.border }}>
                    <span className="h-4 w-1 rounded-full" style={{ background: C.mustard }} />
                    <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: t.text, fontFamily: "League Spartan, sans-serif" }}>
                      Detalles del registro
                    </h4>
                  </div>
                )}
                {isProduction && !isView && f.key === "3" && (
                  <div className="mt-1 flex items-center gap-2 border-t pt-4 sm:col-span-3" style={{ borderColor: t.border }}>
                    <span className="h-4 w-1 rounded-full" style={{ background: C.mustard }} />
                    <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: t.text, fontFamily: "League Spartan, sans-serif" }}>
                      Detalles de la orden
                    </h4>
                  </div>
                )}
                {isSupplier && (f.key === "15" || (f.key === "1" && !isView) || f.key === "8") && (
                  <div
                    className={`pt-1 sm:col-span-2 ${
                      f.key === "8"
                        ? naturalSupplier ? "lg:col-span-4" : "lg:col-span-3 lg:col-start-4 lg:row-start-1"
                        : f.key === "1" && !isView ? "lg:col-span-3 lg:col-start-1 lg:row-start-1" : "lg:col-span-2 lg:col-start-1"
                    }`}
                  >
                    {isView && <div className="mb-2 h-px" style={{ background: t.border }} />}
                    <div className="flex items-center gap-2">
                      <span className="h-4 w-1 rounded-full" style={{ background: C.mustard }} />
                      <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: t.text, fontFamily: "League Spartan, sans-serif" }}>
                        {f.key === "15"
                          ? "Datos del proveedor"
                          : f.key === "1"
                            ? "Datos de la empresa"
                            : naturalSupplier
                              ? "Datos de la persona"
                              : "Persona de contacto"}
                      </h4>
                    </div>
                    {!isView && f.key !== "15" && (
                      <p className="mt-0.5 pl-3 text-[11px]" style={{ color: t.muted }}>
                        {f.key === "1"
                          ? "Como aparece en tus compras y cómo contactar a la empresa."
                          : naturalSupplier
                            ? "Sus datos para las compras y para contactarla."
                            : "Con quién hablas para hacer los pedidos."}
                      </p>
                    )}
                  </div>
                )}
                <div
                  className={`flex min-w-0 flex-col gap-1 ${
                    isSupply && !isView && sheetBeside
                      ? f.key === "7" || (modal.mode === "edit" && (f.key === "4" || f.key === "5")) ? "" : "sm:col-span-2"
                      : isSupply && !isView && !sheetBeside
                      ? ({
                          "0": "sm:col-span-2 lg:col-span-2 lg:col-start-1 lg:row-start-2",
                          "1": "lg:col-start-1 lg:row-start-3",
                          "2": "lg:col-start-2 lg:row-start-3",
                          "6": "sm:col-span-2 lg:col-span-2 lg:col-start-1 lg:row-start-4",
                          "4": "sm:col-span-2 lg:col-span-2 lg:col-start-3 lg:row-start-2 lg:row-span-2",
                          "5": modal.mode === "add" ? "lg:col-span-2 lg:col-start-3 lg:row-start-2" : "lg:col-start-3 lg:row-start-4",
                          "7": "mt-2 sm:col-span-2 lg:col-span-4 lg:row-start-5",
                        } as Record<string, string>)[f.key] ?? ""
                      : isSupplier
                    ? naturalSupplier
                      ? f.key === "5" ? "lg:col-span-2" : "" // four fields per row, the address takes two
                      : // company (left) · contact person (right), three rows each
                        ({
                          "0": "lg:col-span-2 lg:col-start-1 lg:row-start-2",
                          "1": "lg:col-start-3 lg:row-start-2",
                          "2": "lg:col-span-2 lg:col-start-1 lg:row-start-3",
                          "3": "lg:col-start-3 lg:row-start-3",
                          "5": "lg:col-span-3 lg:col-start-1 lg:row-start-4",
                          "8": "lg:col-start-4 lg:row-start-2",
                          "9": "lg:col-start-5 lg:row-start-2",
                          "14": "lg:col-start-6 lg:row-start-2",
                          "10": "lg:col-start-4 lg:row-start-3",
                          "11": "lg:col-start-5 lg:row-start-3",
                          "12": "lg:col-start-6 lg:row-start-3",
                          "13": "lg:col-span-3 lg:col-start-4 lg:row-start-4",
                        } as Record<string, string>)[f.key] ?? "lg:col-span-3 lg:col-start-1"
                      : isPedido && !isView
                        // Right column: recibe · teléfono, tipo · método, then the comment; the products fill the left column
                        ? ({ "0": "lg:order-1", "12": "lg:order-2", "2": "lg:order-3", "3": "lg:order-4", "11": "sm:col-span-2 lg:order-7", "1": "lg:min-h-0 lg:flex-1" } as Record<string, string>)[f.key] ?? "sm:col-span-2 lg:order-5"
                      : isSales && (f.key === "1" || f.key === "8")
                        ? "sm:col-span-2"
                      : isProduction && !isView && f.key === "15"
                        ? "sm:col-span-3 lg:col-span-1 lg:col-start-2 lg:row-start-1"
                      : isPurchase && !isView && (f.key === "0" || f.key === "1")
                        ? f.key === "0" ? "lg:col-start-1 lg:row-start-1" : "lg:col-start-1 lg:row-start-2"
                      : isPurchaseModule && isWideField(f) && !(isProduction && !isView)
                        ? "sm:col-span-2"
                        : ""
                  }`}
                >
                  <div className={`flex items-center justify-between gap-2 ${(isPedido && !isView && f.key === "1") || (isSupply && !isView && (f.key === "7" || (f.key === "4" && !sheetBeside))) ? "hidden" : ""}`}>
                    <label
                      className="text-xs font-semibold"
                      style={{ color: !isView && shownFieldError(f.key) ? C.red : "var(--admin-heading-gold)" }}
                    >
                      {fieldLabel}
                      {!isView && (isRequiredField(f.key) || requiredFormField) && " *"}
                    </label>
                    {isPurchase && modal.mode === "add" && f.key === "0" && (
                      <button
                        type="button"
                        onClick={() => openChildForm("proveedores")}
                        title="Crear un proveedor nuevo y volver a esta compra"
                        className="flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold"
                        style={{ background: `${C.mustard}14`, color: C.mustard }}
                      >
                        {Ico.plus} Crear proveedor
                      </button>
                    )}
                  </div>
                  {isProduction && modal.mode === "edit" && (f.key === "3" || f.key === "4") ? (
                    <div
                      className="flex w-full min-w-0 items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm"
                      style={{ background: t.cardAlt, border: `1.5px dashed ${t.inputB}`, color: t.text }}
                      title="La fecha y la hora de creación no se cambian"
                    >
                      <span>{f.key === "3" ? formatViewValue(f, val) : val || "—"}</span>
                      <span className="text-[10px]" style={{ color: t.muted }}>No editable</span>
                    </div>
                  ) : isSupply && !isView && f.key === "6" ? (
                    // Loose, or a package / box / sack that brings N of its unit (a box of salt with 25 sobres = 25 und)
                    <div className="flex min-w-0 items-center gap-2">
                      <select
                        value={String(formData["17"] ?? "")}
                        onChange={(e) => {
                          const kind = e.target.value
                          // One update: loose also forgets how much the package brought
                          setFormData((current) => ({ ...current, "17": kind, "6": kind ? current["6"] ?? "" : "" }))
                        }}
                        aria-label="En qué se compra"
                        className="min-w-0 flex-1 cursor-pointer rounded-xl px-3 py-2.5 text-sm outline-none"
                        style={{ background: t.input, border: `1.5px solid ${t.inputB}`, color: t.text }}
                      >
                        <option value="">Suelto</option>
                        {["Paquete", "Caja", "Bulto"].map((kind) => <option key={kind} value={kind}>{kind}</option>)}
                      </select>
                      {formData["17"] && (
                        <label className="flex flex-shrink-0 items-center gap-1.5 text-xs" style={{ color: t.muted }}>
                          trae
                          <input
                            type="text"
                            inputMode="numeric"
                            value={String(formData["6"] ?? "")}
                            onChange={(e) => updateAdminField(modal.section, "6", e.target.value.replace(/\D/g, ""))}
                            placeholder="25"
                            aria-label={`Cuánto trae cada ${String(formData["17"]).toLowerCase()}`}
                            aria-invalid={!!shownFieldError("6")}
                            className="w-16 rounded-xl px-2 py-2.5 text-center text-sm outline-none"
                            style={{ background: t.input, border: `1.5px solid ${shownFieldError("6") ? C.red : t.inputB}`, color: t.text }}
                          />
                          {String(formData["2"] || "und")}
                        </label>
                      )}
                    </div>
                  ) : isSupply && !isView && !sheetBeside && modal.mode === "edit" && f.key === "4" ? (() => {
                    const unit = String(formData["2"] || "und")
                    const stock = Number(val || 0)
                    const minimum = Number(formData["5"] || 0)
                    const pack = Number(formData["6"]) > 0 ? { size: Number(formData["6"]), unit, kind: String(formData["17"] || "Paquete") } : undefined
                    const status = stock <= 0 ? { text: "Agotado", color: C.red } : stock <= minimum ? { text: "Bajo el mínimo", color: C.red } : { text: "Bien", color: "#2E7D60" }
                    const fill = minimum > 0 ? Math.min(100, Math.round((stock / (minimum * 2)) * 100)) : 100
                    return (
                      <div className="flex h-full min-h-[132px] flex-col justify-between rounded-2xl px-4 py-3.5" style={{ background: t.cardAlt, border: `1px solid ${t.border}` }}>
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: t.muted }}>Stock actual</div>
                            <div className="mt-0.5 text-2xl font-bold leading-tight tabular-nums" style={{ color: t.text }}>
                              {stock.toLocaleString("es-CO")} <span className="text-base font-semibold" style={{ color: t.muted }}>{unit}</span>
                            </div>
                            {pack && stock >= pack.size && (
                              <div className="text-xs" style={{ color: t.muted }}>{qtyLabel(stock, unit, pack).replace(/\s*\(.*\)$/, "")}</div>
                            )}
                          </div>
                          <span className="flex-shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold" style={{ background: `${status.color}18`, color: status.color }}>
                            {status.text}
                          </span>
                        </div>
                        <div>
                          {/* Full bar = twice the minimum; the mark is the minimum */}
                          <div className="relative h-2 overflow-hidden rounded-full" style={{ background: t.input }}>
                            <div className="h-full rounded-full transition-all" style={{ width: `${fill}%`, background: status.color }} />
                            {minimum > 0 && <div className="absolute inset-y-0 left-1/2 w-0.5" style={{ background: t.muted }} />}
                          </div>
                          <div className="mt-1.5 flex justify-between gap-2 text-[11px]" style={{ color: t.muted }}>
                            <span>Sube con compras · baja con producción y pérdidas</span>
                            {minimum > 0 && <span className="flex-shrink-0">mín. {minimum.toLocaleString("es-CO")} {unit}</span>}
                          </div>
                        </div>
                      </div>
                    )
                  })() : isSupply && !isView && modal.mode === "edit" && (f.key === "3" || f.key === "4") ? (
                    <div
                      className="flex w-full min-w-0 items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm"
                      style={{ background: t.cardAlt, border: `1.5px dashed ${t.inputB}`, color: t.text }}
                      title="Se actualiza solo con compras, pérdidas y producción"
                    >
                      <span className="font-semibold">
                        {f.key === "3"
                          ? Number(val) ? fmt(Number(val)) : "Sin compras"
                          : `${Number(val || 0).toLocaleString("es-CO")} ${String(formData["2"] || "und")}`}
                      </span>
                      <span className={`text-[10px] ${sheetBeside ? "hidden" : ""}`} style={{ color: t.muted }}>
                        {f.key === "3" ? "Se toma de la última compra" : "Suma con compras"}
                      </span>
                    </div>
                  ) : modal.section === "perdidas" && f.key === "10" && !isView ? (() => {
                    // Active purchases, newest first; the one an existing loss already has stays even if annulled
                    const options = (rows.compras || [])
                      .filter((c) => isActiveStatus(c[5]) || String(c[DB_SYNC.compras.idIndex]) === String(formData["10"] ?? ""))
                      .filter((c) => c[DB_SYNC.compras.idIndex])
                      .sort((a, b) => String(b[1]).localeCompare(String(a[1])))
                    const chosen = options.find((c) => String(c[DB_SYNC.compras.idIndex]) === String(formData["10"] ?? ""))
                    const items = chosen ? parsePurchaseLines(chosen[6]) : []
                    return (
                      <>
                        <div className="relative">
                          <input
                            type="text"
                            role="combobox"
                            aria-label="Buscar compra"
                            aria-autocomplete="list"
                            aria-expanded={lossPickerOpen === "purchase"}
                            aria-controls="loss-purchase-options"
                            value={lossPickerOpen === "purchase" ? lossPickerQuery : chosen
                              ? `Compra #${String(chosen[DB_SYNC.compras.idIndex])} · ${String(chosen[0])} · ${String(chosen[1]).slice(0, 10)}`
                              : ""}
                            placeholder="Buscar compra..."
                            autoComplete="off"
                            disabled={modal.mode === "edit" && !!formData["10"]}
                            onFocus={() => {
                              setLossPickerQuery("")
                              setLossPickerOpen("purchase")
                            }}
                            onChange={(event) => {
                              setLossPickerQuery(event.target.value)
                              setLossPickerOpen("purchase")
                            }}
                            onBlur={() => {
                              setLossPickerOpen(null)
                              setLossPickerQuery("")
                            }}
                            aria-invalid={!!formFieldErrors["10"]}
                            className="w-full min-w-0 rounded-xl px-3.5 py-2.5 text-sm outline-none disabled:cursor-default disabled:opacity-80"
                            style={{
                              background: t.input,
                              border: `1.5px solid ${formFieldErrors["10"] ? C.red : lossPickerOpen === "purchase" ? C.mustard : t.inputB}`,
                              color: formData["10"] ? t.text : t.muted,
                            }}
                          />
                          {lossPickerOpen === "purchase" && (
                            <div
                              id="loss-purchase-options"
                              role="listbox"
                              className="absolute left-0 right-0 top-full z-30 mt-1 max-h-52 overflow-y-auto rounded-xl p-1 shadow-xl"
                              style={{ background: t.card, border: `1px solid ${t.border}` }}
                            >
                              {options.filter((purchase) => {
                                const id = String(purchase[DB_SYNC.compras.idIndex])
                                const what = [...new Set(parsePurchaseLines(purchase[6]).map((line) => line.name))]
                                const label = `Compra #${id} ${String(purchase[0])} ${String(purchase[1]).slice(0, 10)} ${what.join(" ")}`
                                return normalizeName(label).includes(normalizeName(lossPickerQuery.trim()))
                              }).length ? (
                                options.filter((purchase) => {
                                  const id = String(purchase[DB_SYNC.compras.idIndex])
                                  const what = [...new Set(parsePurchaseLines(purchase[6]).map((line) => line.name))]
                                  const label = `Compra #${id} ${String(purchase[0])} ${String(purchase[1]).slice(0, 10)} ${what.join(" ")}`
                                  return normalizeName(label).includes(normalizeName(lossPickerQuery.trim()))
                                }).map((purchase) => {
                                  const id = String(purchase[DB_SYNC.compras.idIndex])
                                  const what = [...new Set(parsePurchaseLines(purchase[6]).map((line) => line.name))]
                                  return (
                                    <button
                                      key={id}
                                      type="button"
                                      role="option"
                                      aria-selected={id === String(formData["10"] ?? "")}
                                      onMouseDown={(event) => event.preventDefault()}
                                      onClick={() => {
                                        const names = what
                                        setFormData((current) => ({
                                          ...current,
                                          "10": id,
                                          "5": purchaseLabel(purchase),
                                          "0": names.length === 1 ? names[0] : names.includes(String(current["0"] ?? "")) ? String(current["0"]) : "",
                                        }))
                                        setFormFieldErrors((current) => ({ ...current, "10": "", "0": "" }))
                                        setLossPickerOpen(null)
                                        setLossPickerQuery("")
                                      }}
                                      className="w-full cursor-pointer rounded-lg px-3 py-2 text-left text-xs"
                                      style={{
                                        background: id === String(formData["10"] ?? "") ? `${C.mustard}18` : "transparent",
                                        color: t.text,
                                      }}
                                    >
                                      Compra #{id} · {String(purchase[0])} · {String(purchase[1]).slice(0, 10)} · {what.slice(0, 2).join(", ")}
                                      {what.length > 2 ? ` y ${what.length - 2} más` : ""}
                                    </button>
                                  )
                                })
                              ) : (
                                <p className="px-3 py-2 text-center text-xs" style={{ color: t.muted }}>
                                  {options.length ? "Ninguna compra coincide." : "No hay compras activas con insumos registrados."}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                        {chosen && (
                          <span className="text-[11px]" style={{ color: t.muted }}>
                            {String(chosen[0])} · {formatViewValue(MOD_CFG.compras.fields.find((field) => field.key === "1")!, String(chosen[1]))} ·{" "}
                            {items.map((l) => `${l.name} (${l.quantity.toLocaleString("es-CO")})`).join(", ")}
                          </span>
                        )}
                      </>
                    )
                  })() : modal.section === "perdidas" && f.key === "1" && !isView ? (() => {
                    const supply = supplyInfo(String(formData["0"] ?? ""))
                    const unit = String(supply?.[2] ?? "und")
                    const qty = String(formData["1"] ?? "").split(" ")[0]
                    return (
                      <>
                        <div
                          className="flex items-center gap-2 rounded-xl px-3.5"
                          style={{ background: t.input, border: `1.5px solid ${fieldValidationError ? C.red : t.inputB}` }}
                        >
                          <input
                            type="text"
                            inputMode="decimal"
                            value={qty}
                            onChange={(e) => updateAdminField("perdidas", "1", e.target.value ? `${e.target.value} ${unit}` : "")}
                            placeholder="0"
                            aria-invalid={!!fieldValidationError}
                            className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none"
                            style={{ color: t.text }}
                          />
                          <span className="text-xs" style={{ color: t.muted }}>{unit}</span>
                        </div>
                        {(() => {
                          const max = purchaseLossMax(String(formData["5"] ?? ""), String(formData["0"] ?? ""), modal.mode === "edit" ? modal.idx : null, formData["10"])
                          return max !== null ? (
                            <span className="text-[11px]" style={{ color: t.muted }}>
                              Máximo {max.toLocaleString("es-CO")} {unit}: lo comprado en esa compra menos lo ya perdido
                            </span>
                          ) : Number.isFinite(stockOf(String(formData["0"] ?? ""))) ? (
                            // an insumo, or a soda (its stock is on its product)
                            <span className="text-[11px]" style={{ color: t.muted }}>
                              En stock: {stockOf(String(formData["0"] ?? "")).toLocaleString("es-CO")} {unit}
                            </span>
                          ) : null
                        })()}
                        {Number(qty) > 0 && costOf(String(formData["0"] ?? "")) > 0 && (
                          <span className="text-[11px] font-semibold" style={{ color: C.red }}>
                            Valor de la pérdida: {fmt(Math.round(Number(qty) * costOf(String(formData["0"] ?? ""))))}
                          </span>
                        )}
                      </>
                    )
                  })() : isSales && f.key === "8" && !isView ? (
                    // An existing order isn't picked here (it gets its sale by itself once paid, so it would be
                    // sold twice): the sale creates its order with «Crear pedido» and gets its data back
                    <div className="flex min-w-0 gap-2">
                      <div
                        className="flex min-w-0 flex-1 items-center rounded-xl px-3.5 py-2.5 text-sm"
                        style={{
                          background: t.cardAlt,
                          border: `1.5px dashed ${formFieldErrors[f.key] ? C.red : t.inputB}`,
                          color: val && val !== "Sin pedido" ? t.text : t.muted,
                        }}
                      >
                        <span className="truncate">
                          {val && val !== "Sin pedido" ? (
                            <>
                              <strong>{val}</strong>
                              {(() => {
                                const order = (rows.pedidos || []).find((p) => String(p[0]) === val)
                                return order ? ` · ${String(order[1] ?? "")} · ${fmt(Number(order[6]) || 0)}` : ""
                              })()}
                            </>
                          ) : (
                            "Crea el pedido de esta venta"
                          )}
                        </span>
                      </div>
                      {modal.mode === "add" && !(val && val !== "Sin pedido") && (
                        <button
                          type="button"
                          onClick={() => openChildForm("pedidos")}
                          title="Crear el pedido y volver a esta venta con sus datos"
                          className="flex flex-shrink-0 cursor-pointer items-center gap-1 rounded-xl px-3 text-xs font-semibold"
                          style={{ background: `${C.mustard}14`, color: C.mustard }}
                        >
                          {Ico.plus} Crear pedido
                        </button>
                      )}
                    </div>
                  ) : isSales && (f.key === "0" || f.key === "2") && !isView ? (
                    // Seller = who is logged in, date = today: both fixed
                    <div
                      className="flex w-full min-w-0 items-center rounded-xl px-3.5 py-2.5 text-sm"
                      style={{ background: t.cardAlt, border: `1.5px dashed ${t.inputB}`, color: t.text }}
                      title={f.key === "0" ? "Es el usuario con el que iniciaste sesión" : "La venta se registra con la fecha de hoy"}
                    >
                      {f.key === "2" ? formatViewValue(f, val) : val || sellerName}
                    </div>
                  ) : isSales && f.key === "6" && !isView && (rows.pedidos || []).some((p) => String(p[0]) === String(formData["8"] ?? "").trim()) ? (
                    <div
                      className="flex w-full min-w-0 items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm"
                      style={{ background: t.cardAlt, border: `1.5px dashed ${t.inputB}`, color: t.text }}
                      title="Es el total del pedido asociado"
                    >
                      <span className="font-semibold">{fmt(Number(formData["6"]) || 0)}</span>
                      <span className="text-[10px]" style={{ color: t.muted }}>Del pedido</span>
                    </div>
                  ) : isSales && f.key === "1" && !isView ? (
                    <div className="flex min-w-0 gap-2">
                      <div className="search-control flex min-w-0 flex-1 items-center gap-2 rounded-full px-3">
                        <span className="flex-shrink-0" style={{ color: t.muted }}>{Ico.search}</span>
                        <SuggestInput
                          t={t}
                          value={String(val ?? "")}
                          onChange={(v) => updateAdminField(modal.section, f.key, v)}
                          options={clientSuggestions(clientOptions)}
                          empty="No hay clientes con ese nombre o documento. Usa «Crear cliente»."
                          placeholder="Busca por nombre o documento..."
                          inputProps={{ "aria-label": "Cliente", "aria-invalid": !!fieldValidationError }}
                          className="w-full min-w-0 bg-transparent py-2.5 text-sm outline-none"
                          style={{ color: t.text }}
                        />
                        {val && (
                          <button
                            type="button"
                            className="search-clear"
                            aria-label="Limpiar cliente"
                            onClick={() => updateAdminField(modal.section, f.key, "")}
                          >
                            ×
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setQuickClientForm({})
                          setQuickClientErrors({})
                          setQuickClientError("")
                          setQuickClientOpen(true)
                        }}
                        className="flex flex-shrink-0 cursor-pointer items-center gap-1 rounded-xl px-3 text-xs font-semibold"
                        style={{ background: `${C.mustard}14`, color: C.mustard }}
                      >
                        {Ico.plus} Crear cliente
                      </button>
                    </div>
                  ) : isPedido && f.key === "1" && !isView ? (
                    <div className="flex flex-col gap-3 lg:h-[max(19rem,calc(100dvh-19.5rem))] lg:flex-auto">
                      {/* Always at least one whole row of cards (photo, name and price), never cut in half */}
                      <div className={`flex flex-col rounded-xl p-3 lg:flex-1 ${pedidoOrderLines.length ? "lg:min-h-[13.5rem]" : "lg:min-h-[15rem]"}`} style={{ background: t.cardAlt, border: `1px solid ${t.border}` }}>
                        {/* Category and a search that narrow the cards; a click on a card adds 1 to the order */}
                        <div className="mb-3 grid max-w-xl gap-2 sm:grid-cols-[150px_minmax(0,1fr)]">
                          <select
                            value={pedidoProductCategory}
                            onChange={(event) => setPedidoProductCategory(event.target.value)}
                            className="min-w-0 rounded-xl px-3 py-2.5 text-xs outline-none"
                            style={{ background: t.input, border: `1px solid ${t.inputB}`, color: t.text }}
                            aria-label="Filtrar productos por categoría"
                          >
                            {pedidoCategories.map((category) => <option key={category} value={category}>{category}</option>)}
                          </select>
                          <div className="search-control flex min-w-0 items-center gap-2 rounded-full px-3">
                            <span className="flex-shrink-0">{Ico.search}</span>
                            <input
                              type="text"
                              value={pedidoProductSearch}
                              onChange={(event) => setPedidoProductSearch(event.target.value)}
                              placeholder="Filtrar por nombre..."
                              aria-label="Filtrar productos por nombre"
                              className="min-w-0 flex-1 bg-transparent py-2.5 text-xs outline-none"
                              style={{ color: t.text }}
                            />
                            {pedidoProductSearch && (
                              <button type="button" className="search-clear" aria-label="Limpiar búsqueda" onClick={() => setPedidoProductSearch("")}>
                                ×
                              </button>
                            )}
                          </div>
                        </div>
                        {filteredOrderProducts.length ? (
                          <div className="grid max-h-80 grid-cols-2 content-start gap-2 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4 lg:max-h-none lg:min-h-0 lg:flex-[1_1_0px] lg:auto-rows-max lg:grid-cols-4 2xl:grid-cols-5">
                            {filteredOrderProducts.map((product) => {
                              const productIndex = (rows.producto || []).findIndex((item) => item[0] === product)
                              const productRow = rows.producto?.[productIndex]
                              const photo = prodImgs[productIndex] || sodaImage(product) || ""
                              const inOrder = pedidoOrderLines
                                .filter((line) => line.product === product && !line.parentId)
                                .reduce((sum, line) => sum + line.quantity, 0)
                              const blocked = productBlock(productRow)
                              return (
                                <button
                                  key={product}
                                  type="button"
                                  disabled={!!blocked}
                                  onClick={() => {
                                    if (!productRow || blocked) return
                                    const id = `order-line-${Date.now()}-${pedidoOrderLines.length}`
                                    const line: AdminOrderLine = {
                                      id,
                                      product,
                                      category: String(productRow[1] ?? ""),
                                      quantity: 1,
                                      unitPrice: Number(productRow[2]) || 0,
                                    }
                                    setPedidoOrderLines((current) => [...current, line])
                                    // A meal is ready to take its additions right away
                                    setPedidoAdditionsFor(isMeal(line.category, line.product) ? id : "")
                                  }}
                                  className={`admin-card-button group relative flex min-w-0 flex-col overflow-hidden rounded-xl text-left ${blocked ? "cursor-not-allowed" : "cursor-pointer transition-transform active:scale-[0.97]"}`}
                                  style={{ background: t.card, border: `1.5px solid ${inOrder ? C.mustard : t.border}` }}
                                  title={blocked ? `${product}: ${blocked.toLowerCase()}, no se puede agregar` : `Agregar ${product}`}
                                >
                                  {blocked && (
                                    <span
                                      className="pointer-events-none absolute -left-9 top-4 z-10 w-36 -rotate-45 py-1 text-center text-[10px] font-black uppercase tracking-wide text-white shadow-md"
                                      style={{ background: "#dc2626" }}
                                    >
                                      {blocked}
                                    </span>
                                  )}
                                  <span className={`block aspect-[2/1] w-full overflow-hidden ${blocked ? "opacity-45 grayscale" : ""}`} style={{ background: t.input }}>
                                    {photo ? (
                                      <img src={photo} alt="" loading="lazy" className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                                    ) : (
                                      <span className="flex h-full items-center justify-center text-2xl font-black" style={{ color: t.muted }}>
                                        {product.charAt(0)}
                                      </span>
                                    )}
                                  </span>
                                  <span className="flex min-w-0 flex-1 flex-col px-2 py-1.5">
                                    <span className="line-clamp-2 text-xs font-semibold leading-tight" style={{ color: t.text }}>{product}</span>
                                    <span className="mt-auto pt-0.5 text-[11px] font-bold" style={{ color: C.mustard }}>
                                      {fmt(Number(productRow?.[2]) || 0)}
                                    </span>
                                  </span>
                                  {inOrder > 0 && (
                                    <span className="absolute right-1.5 top-1.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold" style={{ background: "var(--brand-gold-gradient)", color: "var(--brand-gold-ink)" }}>
                                      ×{inOrder}
                                    </span>
                                  )}
                                </button>
                              )
                            })}
                          </div>
                        ) : (
                          <p className="px-3 py-4 text-center text-xs" style={{ color: t.muted }}>No hay productos que coincidan.</p>
                        )}
                      </div>
                      {!pedidoOrderLines.length ? (
                        <p className="px-1 text-center text-xs" style={{ color: t.muted }}>
                          Toca un producto del catálogo para agregarlo al pedido.
                        </p>
                      ) : (
                        <div className="rounded-xl px-3 lg:max-h-[55%] lg:flex-none lg:overflow-y-auto" style={{ background: t.input, scrollbarWidth: "thin" }}>
                          {(() => {
                            const additionProducts = (rows.producto || []).filter(
                              (product) =>
                                String(product[1] ?? "").toLowerCase() === "adiciones" &&
                                isActiveStatus(product[4]) &&
                                Number(product[2]) > 0,
                            )
                            // Sauces go with each meal, free and up to 4, like in the store
                            const sauceNames = allSauces()
                            const toggleSauce = (id: string, sauce: string) =>
                              setPedidoOrderLines((current) =>
                                current.map((item) => {
                                  if (item.id !== id) return item
                                  const sauces = item.sauces || []
                                  if (sauces.includes(sauce)) return { ...item, sauces: sauces.filter((s) => s !== sauce) }
                                  return { ...item, sauces: [...sauces, sauce] }
                                }),
                              )
                            const setQuantity = (id: string, quantity: number) =>
                              setPedidoOrderLines((current) =>
                                current.map((item) => (item.id === id ? { ...item, quantity: Math.max(1, quantity) } : item)),
                              )
                            // Adds the addition to that product, or one more if it already has it
                            const addAddition = (parent: AdminOrderLine, product: (string | number)[]) =>
                              setPedidoOrderLines((current) => {
                                const existing = current.find((item) => item.parentId === parent.id && item.product === product[0])
                                if (existing)
                                  return current.map((item) => (item === existing ? { ...item, quantity: item.quantity + 1 } : item))
                                return [
                                  ...current,
                                  {
                                    id: `order-line-${Date.now()}-${current.length}`,
                                    product: String(product[0]),
                                    category: String(product[1] ?? ""),
                                    quantity: 1,
                                    unitPrice: Number(product[2]) || 0,
                                    parentId: parent.id,
                                  },
                                ]
                              })
                            // Each product followed by its additions; an addition never stays without its product
                            const ordered = [
                              ...pedidoOrderLines
                                .filter((line) => !line.parentId)
                                .flatMap((line) => [line, ...pedidoOrderLines.filter((child) => child.parentId === line.id)]),
                              ...pedidoOrderLines.filter((line) => line.parentId && !pedidoOrderLines.some((p) => p.id === line.parentId)),
                            ]
                            const stepper = (line: AdminOrderLine) => (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  aria-label={`Una ${line.product} menos`}
                                  disabled={line.quantity <= 1}
                                  onClick={() => setQuantity(line.id, line.quantity - 1)}
                                  className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg font-bold disabled:cursor-not-allowed disabled:opacity-40"
                                  style={{ background: t.card, color: t.text, border: `1px solid ${t.inputB}` }}
                                >
                                  −
                                </button>
                                <input
                                  type="number"
                                  min="1"
                                  step="1"
                                  value={line.quantity}
                                  onChange={(event) => setQuantity(line.id, Math.floor(Number(event.target.value)) || 1)}
                                  aria-label={`Cantidad de ${line.product}`}
                                  className="h-6 w-10 rounded-lg text-center text-xs outline-none"
                                  style={{ background: t.card, color: t.text, border: `1px solid ${t.inputB}` }}
                                />
                                <button
                                  type="button"
                                  aria-label={`Una ${line.product} más`}
                                  onClick={() => setQuantity(line.id, line.quantity + 1)}
                                  className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg font-bold"
                                  style={{ background: t.card, color: t.text, border: `1px solid ${t.inputB}` }}
                                >
                                  +
                                </button>
                              </div>
                            )
                            const renderLine = (line: AdminOrderLine) => {
                              const isAddition = !!line.parentId || line.category.toLowerCase() === "adiciones"
                              const open = pedidoAdditionsFor === line.id
                              return (
                                <div key={line.id} className={`py-2.5 text-xs ${line.parentId ? "pl-5" : ""}`} style={{ borderColor: t.border }}>
                                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                                    <div className="min-w-0 flex-1 font-semibold" style={{ color: t.text }}>
                                      {line.parentId && <span style={{ color: t.muted }}>↳ </span>}
                                      {line.product}
                                      {isAddition && <span className="ml-1 rounded-full px-1.5 py-0.5 text-[9px]" style={{ background: `${C.amber}18`, color: C.amber }}>Adición</span>}
                                      <div className="text-[10px] font-normal" style={{ color: t.muted }}>
                                        {fmt(line.unitPrice)} c/u{line.sauces?.length ? ` · Salsas: ${line.sauces.join(", ")}` : ""}
                                      </div>
                                    </div>
                                    {stepper(line)}
                                    <strong className="w-16 text-right" style={{ color: C.mustard }}>{fmt(line.unitPrice * line.quantity)}</strong>
                                    {!isAddition && isMeal(line.category, line.product) && (additionProducts.length > 0 || sauceNames.length > 0) && (
                                      <button
                                        type="button"
                                        onClick={() => setPedidoAdditionsFor(open ? "" : line.id)}
                                        aria-expanded={open}
                                        className="cursor-pointer rounded-lg px-2 py-1 text-[11px] font-semibold"
                                        style={{
                                          background: open ? C.mustard : `${C.mustard}18`,
                                          color: open ? "#fff" : C.mustard,
                                        }}
                                      >
                                        + Adiciones y salsas
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      aria-label={`Quitar ${line.product}`}
                                      onClick={() => setPedidoOrderLines((current) => current.filter((item) => item.id !== line.id && item.parentId !== line.id))}
                                      className="flex h-6 w-6 items-center justify-center rounded-lg cursor-pointer"
                                      style={{ color: C.red, background: `${C.red}10` }}
                                    >
                                      {Ico.x}
                                    </button>
                                  </div>
                                  {open && (
                                    <div className="mt-2 flex flex-wrap gap-1.5 rounded-lg p-2" style={{ background: t.card, border: `1px solid ${t.border}` }}>
                                      <span className="w-full text-[10px] font-semibold" style={{ color: t.muted }}>
                                        Toca una adición para agregarla a {line.product}:
                                      </span>
                                      {additionProducts.map((product) => {
                                        const count = pedidoOrderLines.find((item) => item.parentId === line.id && item.product === product[0])?.quantity ?? 0
                                        return (
                                          <button
                                            key={String(product[0])}
                                            type="button"
                                            onClick={() => addAddition(line, product)}
                                            className="cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold"
                                            style={{
                                              background: count ? `${C.mustard}18` : t.input,
                                              color: count ? C.mustard : t.text,
                                              border: `1px solid ${count ? C.mustard : t.inputB}`,
                                            }}
                                          >
                                            + {String(product[0])} · {fmt(Number(product[2]))}
                                            {count > 0 && ` (${count})`}
                                          </button>
                                        )
                                      })}
                                      {sauceNames.length > 0 && (
                                        <>
                                          <span className="mt-1 w-full text-[10px] font-semibold" style={{ color: t.muted }}>
                                            Salsas para {line.product} (sin costo):
                                          </span>
                                          {sauceNames.map((sauce) => {
                                            const on = !!line.sauces?.includes(sauce)
                                            return (
                                              <button
                                                key={sauce}
                                                type="button"
                                                aria-pressed={on}
                                                onClick={() => toggleSauce(line.id, sauce)}
                                                className="cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold disabled:cursor-not-allowed disabled:opacity-40"
                                                style={{
                                                  background: on ? `${C.mustard}18` : t.input,
                                                  color: on ? C.mustard : t.text,
                                                  border: `1px solid ${on ? C.mustard : t.inputB}`,
                                                }}
                                              >
                                                {on ? "✓ " : ""}{sauce}
                                              </button>
                                            )
                                          })}
                                        </>
                                      )}
                                    </div>
                                  )}
                                </div>
                              )
                            }
                            // A product and its additions stay together; more than 4 products split in 2 and then 3 columns
                            const groups: AdminOrderLine[][] = []
                            ordered.forEach((line) => {
                              if (line.parentId && groups.length && groups[groups.length - 1][0].id === line.parentId) groups[groups.length - 1].push(line)
                              else groups.push([line])
                            })
                            return (
                              <div className={`gap-x-5 ${groups.length > 8 ? "sm:columns-2 lg:columns-3" : groups.length > 4 ? "sm:columns-2" : ""}`}>
                                {groups.map((group) => (
                                  <div key={group[0].id} className="break-inside-avoid divide-y border-b" style={{ borderColor: t.border }}>
                                    {group.map(renderLine)}
                                  </div>
                                ))}
                              </div>
                            )
                          })()}
                          <div className="flex justify-between py-2 text-xs font-bold" style={{ color: t.text }}>
                            <span>Total del pedido</span>
                            <span style={{ color: C.mustard }}>{fmt(pedidoOrderLines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0))}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : isView && isPurchaseModule ? (
                    <div
                      className="w-full min-w-0 border-b pb-2 text-sm font-medium break-words whitespace-pre-line"
                      style={{ borderColor: t.border, color: t.text }}
                    >
                      {formatViewValue(f, val)}
                    </div>
                  ) : isView ? (
                    <div
                      className="w-full min-w-0 px-3.5 py-2.5 rounded-xl text-sm"
                      style={{ background: t.input, color: t.text }}
                    >
                      {val}
                    </div>
                  ) : f.type === "checkbox" ? (
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={String(val).toLowerCase() === "sí"}
                      onClick={() => {
                        if (isClient) {
                          const enabled =
                            String(formData[f.key] ?? "No").toLowerCase() === "sí"
                          updateAdminField(
                            modal.section,
                            f.key,
                            enabled ? "No" : "Sí",
                          )
                        } else {
                          handleSupplyCheckboxToggle()
                        }
                      }}
                      className={`flex w-full min-w-0 cursor-pointer gap-3 rounded-xl px-3.5 text-left ${isClient ? "items-start py-3" : `admin-prep-switch items-center ${sheetBeside ? "py-2.5" : "py-3"}`}`}
                      style={{ background: t.input, border: `1px solid ${t.inputB}` }}
                    >
                      {!isClient && !sheetBeside && (
                        <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl" style={{ background: `${C.mustard}14`, color: "var(--admin-heading-gold)" }}>
                          {Ico.chef}
                        </span>
                      )}
                      {isClient && (
                        <span
                          className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-md"
                          style={{
                            background: String(val).toLowerCase() === "sí" ? C.mustard : "transparent",
                            border: `1.5px solid ${String(val).toLowerCase() === "sí" ? C.mustard : t.inputB}`,
                            color: "#fff",
                          }}
                        >
                          {String(val).toLowerCase() === "sí" ? Ico.check : null}
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold" style={{ color: t.text }}>
                          {isClient ? "Cliente de local" : "Lo preparamos nosotros"}
                        </span>
                        <span className={`mt-0.5 text-xs leading-snug ${!isClient && sheetBeside ? "hidden" : "block"}`} style={{ color: t.muted }}>
                          {isClient
                            ? "Permite registrar el cliente sin correo ni dirección."
                            : sheetBeside
                              ? "Su receta va en la ficha técnica."
                              : "Como una salsa de la casa: tiene receta (ficha técnica) y sale en Productos como producto de insumo."}
                        </span>
                      </span>
                      {!isClient && (
                        // The switch on the right: on = it has a recipe
                        <span
                          aria-hidden="true"
                          className="flex h-6 w-11 flex-shrink-0 items-center rounded-full px-0.5 transition-colors"
                          style={{ background: String(val).toLowerCase() === "sí" ? C.mustard : t.inputB }}
                        >
                          <span
                            className="h-5 w-5 rounded-full bg-white shadow transition-transform"
                            style={{ transform: String(val).toLowerCase() === "sí" ? "translateX(20px)" : "translateX(0)" }}
                          />
                        </span>
                      )}
                    </button>
                  ) : isPurchase && f.key === "0" && modal.mode === "edit" ? (
                    // Editing a purchase: only its date changes
                    <div className="rounded-xl px-3 py-2.5 text-sm" style={{ background: t.cardAlt, color: t.text, border: `1px solid ${t.border}` }} title="El proveedor no se puede cambiar">
                      {val || "—"}
                    </div>
                  ) : isPurchase && f.key === "0" ? (
                    <div className="relative">
                      <input
                        type="text"
                        role="combobox"
                        aria-label="Buscar proveedor"
                        aria-autocomplete="list"
                        aria-expanded={supplierPickerOpen}
                        aria-controls="purchase-supplier-options"
                        value={supplierPickerOpen ? supplierPickerQuery : val}
                        placeholder="Buscar proveedor..."
                        autoComplete="off"
                        onFocus={() => {
                          setSupplierPickerQuery("")
                          setSupplierPickerOpen(true)
                        }}
                        onChange={(event) => {
                          setSupplierPickerQuery(event.target.value)
                          setSupplierPickerOpen(true)
                        }}
                        onBlur={() => {
                          if (requiredFormField) {
                            setFormFieldErrors(validateManagedForm(modal.section, formData, modal.mode))
                          }
                          setSupplierPickerOpen(false)
                          setSupplierPickerQuery("")
                        }}
                        aria-invalid={!!fieldValidationError}
                        className="w-full min-w-0 rounded-xl px-3.5 py-2.5 text-sm outline-none"
                        style={{
                          background: t.input,
                          border: `1.5px solid ${fieldValidationError ? C.red : supplierPickerOpen ? C.mustard : t.inputB}`,
                          color: val ? t.text : t.muted,
                        }}
                      />
                      {supplierPickerOpen && (
                        <div
                          id="purchase-supplier-options"
                          role="listbox"
                          className="absolute left-0 right-0 top-full z-30 mt-1 max-h-52 overflow-y-auto rounded-xl p-1 shadow-xl"
                          style={{ background: t.card, border: `1px solid ${t.border}` }}
                        >
                          {visibleFieldOptions?.filter((option) =>
                            normalizeName(option).includes(normalizeName(supplierPickerQuery.trim())),
                          ).length ? (
                            visibleFieldOptions
                              ?.filter((option) => normalizeName(option).includes(normalizeName(supplierPickerQuery.trim())))
                              .map((option) => (
                                <button
                                  key={option}
                                  type="button"
                                  role="option"
                                  aria-selected={option === val}
                                  onMouseDown={(event) => event.preventDefault()}
                                  onClick={() => {
                                    updateFieldValue(option)
                                    setSupplierPickerOpen(false)
                                    setSupplierPickerQuery("")
                                  }}
                                  className="w-full cursor-pointer rounded-lg px-3 py-2 text-left text-sm"
                                  style={{
                                    background: option === val ? `${C.mustard}18` : "transparent",
                                    color: t.text,
                                  }}
                                >
                                  {option}
                                </button>
                              ))
                          ) : (
                            <p className="px-3 py-2 text-center text-xs" style={{ color: t.muted }}>
                              {visibleFieldOptions?.length ? "Ningún proveedor coincide." : "No hay proveedores activos."}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  ) : f.type === "select" ? (
                    modal.section === "perdidas" && f.key === "0" && !isView ? (
                      <div className="relative">
                        <input
                          type="text"
                          role="combobox"
                          aria-label="Buscar insumo"
                          aria-autocomplete="list"
                          aria-expanded={lossPickerOpen === "supply"}
                          aria-controls="loss-supply-options"
                          value={lossPickerOpen === "supply" ? lossPickerQuery : val}
                          placeholder="Buscar insumo..."
                          autoComplete="off"
                          onFocus={() => {
                            setLossPickerQuery("")
                            setLossPickerOpen("supply")
                          }}
                          onChange={(event) => {
                            setLossPickerQuery(event.target.value)
                            setLossPickerOpen("supply")
                          }}
                          onBlur={() => {
                            setLossPickerOpen(null)
                            setLossPickerQuery("")
                            if (requiredFormField) {
                              setFormFieldErrors(validateManagedForm(modal.section, formData, modal.mode))
                            }
                          }}
                          aria-invalid={!!fieldValidationError}
                          className="w-full min-w-0 rounded-xl px-3.5 py-2.5 text-sm outline-none"
                          style={{
                            background: t.input,
                            border: `1.5px solid ${fieldValidationError ? C.red : lossPickerOpen === "supply" ? C.mustard : t.inputB}`,
                            color: val ? t.text : t.muted,
                          }}
                        />
                        {lossPickerOpen === "supply" && (
                          <div
                            id="loss-supply-options"
                            role="listbox"
                            className="absolute left-0 right-0 top-full z-30 mt-1 max-h-52 overflow-y-auto rounded-xl p-1 shadow-xl"
                            style={{ background: t.card, border: `1px solid ${t.border}` }}
                          >
                            {visibleFieldOptions?.filter((option) =>
                              normalizeName(option).includes(normalizeName(lossPickerQuery.trim())),
                            ).length ? (
                              visibleFieldOptions
                                ?.filter((option) => normalizeName(option).includes(normalizeName(lossPickerQuery.trim())))
                                .map((option) => (
                                  <button
                                    key={option}
                                    type="button"
                                    role="option"
                                    aria-selected={option === val}
                                    onMouseDown={(event) => event.preventDefault()}
                                    onClick={() => {
                                      updateFieldValue(option)
                                      setLossPickerOpen(null)
                                      setLossPickerQuery("")
                                    }}
                                    className="w-full cursor-pointer rounded-lg px-3 py-2 text-left text-sm"
                                    style={{
                                      background: option === val ? `${C.mustard}18` : "transparent",
                                      color: t.text,
                                    }}
                                  >
                                    {option}
                                  </button>
                                ))
                            ) : (
                              <p className="px-3 py-2 text-center text-xs" style={{ color: t.muted }}>
                                {visibleFieldOptions?.length ? "Ningún insumo coincide." : "Elige primero una compra con insumos registrados."}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    ) : isPedido && f.key === "0" && !isView ? (
                      // Only a client picked from the list counts; typed text that matches none leaves the field empty
                      <SuggestInput
                        key={`pedido-cliente-${modal.mode}-${modal.idx ?? "new"}`}
                        t={t}
                        initial={String(val ?? "")}
                        options={clientSuggestions(fieldOptions || [])}
                        onPick={(v) => updateFieldValue(v)}
                        onChange={(v) => { if (!(fieldOptions || []).includes(v) && val) updateFieldValue("") }}
                        empty="No hay clientes con ese nombre o documento"
                        placeholder="Buscar cliente por nombre o documento..."
                        inputProps={{
                          "aria-label": "Buscar cliente que recibe",
                          "aria-invalid": !!fieldValidationError,
                          onBlur: () => { if (requiredFormField) setFormFieldErrors(validateManagedForm(modal.section, formData, modal.mode)) },
                        }}
                        className="w-full min-w-0 rounded-xl px-3.5 py-2.5 text-sm outline-none"
                        style={{ background: t.input, border: `1.5px solid ${fieldValidationError ? C.red : t.inputB}`, color: t.text }}
                      />
                    ) : (
                    <select
                      value={val}
                      disabled={
                        isPrincipalAdminUser &&
                        modal.mode === "edit" &&
                        f.key === "3"
                      }
                      onChange={(e) => updateFieldValue(e.target.value)}
                      onBlur={() => {
                        if (requiredFormField) {
                          setFormFieldErrors(
                            validateManagedForm(modal.section, formData, modal.mode),
                          )
                        }
                      }}
                      aria-invalid={!!fieldValidationError}
                      className={`w-full min-w-0 rounded-xl text-sm outline-none cursor-pointer ${isUser || isRoles ? "px-3 py-2" : "px-3.5 py-2.5"}`}
                      style={{
                        background: t.input,
                        border: `1.5px solid ${fieldValidationError ? C.red : t.inputB}`,
                        color: val ? t.text : t.muted,
                        cursor:
                          isPrincipalAdminUser && modal.mode === "edit" && f.key === "3"
                            ? "not-allowed"
                            : "pointer",
                      }}
                    >
                      <option value="">Selecciona...</option>
                      {visibleFieldOptions?.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                      {isSales && f.key === "1" && (
                        <option value="__new_client__">+ Registrar nuevo cliente</option>
                      )}
                    </select>
                    )
                  ) : f.type === "textarea" ? (
                    <textarea
                      value={val}
                      onChange={(e) =>
                        updateAdminField(modal.section, f.key, e.target.value)
                      }
                      onBlur={() =>
                        requiredFormField &&
                        setFormFieldErrors(
                          validateManagedForm(modal.section, formData, modal.mode),
                        )
                      }
                      aria-invalid={!isView && !!fieldValidationError}
                      rows={isPurchaseModule ? 2 : isRoles ? 2 : 3}
                      className={`w-full min-w-0 rounded-xl text-sm outline-none resize-none ${isRoles ? "px-3 py-2" : "px-3.5 py-2.5"}`}
                      style={{
                        background: t.input,
                        border: `1.5px solid ${fieldValidationError ? C.red : t.inputB}`,
                        color: t.text,
                      }}
                    />
                  ) : (
                    <input
                      type={f.type}
                      max={(isPurchase && f.key === "1") || (modal.section === "perdidas" && f.key === "4") || (isProduction && f.key === "3") || (isReturns && f.key === "5") ? getCurrentDateTimeParts().date : undefined}
                      min={(isPurchase && f.key === "1") || (modal.section === "perdidas" && f.key === "4") ? FIRST_DAY : undefined}
                      value={val}
                      inputMode={
                        (modal.section === "usuarios" && f.key === "2") ||
                        (isClient && ["2", "3"].includes(f.key)) ||
                        (isSupplier &&
                          ["1", "12"].includes(f.key)) ||
                        (isSupplier &&
                          f.key === "9" &&
                          formData["8"] !== "Pasaporte")
                          ? "numeric"
                          : undefined
                      }
                      onChange={(e) => updateFieldValue(e.target.value)}
                      readOnly={isAdminRoleRow && modal.mode === "edit" && f.key === "0"}
                      onBlur={() => {
                        if (requiredFormField) {
                          setFormFieldErrors(
                            validateManagedForm(modal.section, formData, modal.mode),
                          )
                        }
                      }}
                      aria-invalid={!isView && !!fieldValidationError}
                      className={`w-full min-w-0 rounded-xl text-sm outline-none ${isUser || isRoles ? "px-3 py-2" : "px-3.5 py-2.5"}`}
                      style={{
                        background: t.input,
                        border: `1.5px solid ${fieldValidationError ? C.red : t.inputB}`,
                        color: t.text,
                      }}
                    />
                  )}
                  {!isView && (
                    <FieldError msg={shownFieldError(f.key) || fieldValidationError} />
                  )}
                </div>
                {/* Next to the minimum: how this insumo's stock moves (fills the half and answers «¿dónde pongo el stock?») */}
                {isSupply && !isView && !sheetBeside && f.key === "5" && (
                  <div
                    className={`flex flex-col justify-center rounded-xl px-3.5 py-3 text-xs leading-relaxed sm:col-span-2 ${
                      modal.mode === "add" ? "lg:col-span-2 lg:col-start-3 lg:row-start-3 lg:row-span-2" : "lg:col-span-1 lg:col-start-4 lg:row-start-4"
                    }`}
                    style={{ background: `${C.mustard}0D`, border: `1px solid ${C.mustard}26`, color: t.muted }}
                  >
                    {modal.mode === "add" ? (
                      <>
                        <div className="mb-1 font-bold" style={{ color: "var(--admin-heading-gold)" }}>Empieza en 0</div>
                        <span><strong style={{ color: t.text }}>Sube</strong> con cada compra y <strong style={{ color: t.text }}>baja</strong> con la producción y las pérdidas, en números enteros de {String(formData["2"] || "g, ml o und")}.</span>
                        <span className="mt-1.5">El mínimo es desde cuánto te avisamos que queda poco.</span>
                      </>
                    ) : (
                      <span>Con <strong style={{ color: t.text }}>{Number(formData["5"] || 0).toLocaleString("es-CO")} {String(formData["2"] || "und")}</strong> o menos te avisamos que queda poco.</span>
                    )}
                  </div>
                )}
                </Fragment>
              )
              })}
              {isPurchase && !isView && (() => {
                const items = parsePurchaseItems(formData["6"])
                const total = items.reduce((sum, item) => sum + item.total, 0)
                const line = (label: string, value: string) => (
                  <div className="flex items-baseline justify-between gap-3 text-xs">
                    <span style={{ color: t.muted }}>{label}</span>
                    <span className="min-w-0 truncate text-right font-semibold" style={{ color: t.text }}>{value}</span>
                  </div>
                )
                return (
                  <aside
                    className="flex flex-col gap-2.5 rounded-xl p-4 sm:col-span-2 lg:col-span-1 lg:col-start-1 lg:row-start-3"
                    style={{ background: `${C.mustard}0d`, border: `1px solid ${C.mustard}30` }}
                  >
                    <div className="flex items-center gap-2">
                      <span className="h-4 w-1 rounded-full" style={{ background: C.mustard }} />
                      <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: t.text, fontFamily: "League Spartan, sans-serif" }}>
                        Resumen de la compra
                      </h4>
                    </div>
                    {line("Proveedor", String(formData["0"] || "Sin elegir"))}
                    {line("Fecha", formData["1"] ? formatDateLabel(String(formData["1"])) : "—")}
                    {line("Insumos", `${items.length} ${items.length === 1 ? "insumo" : "insumos"}`)}
                    <div className="flex items-baseline justify-between border-t pt-2.5" style={{ borderColor: `${C.mustard}30` }}>
                      <span className="text-sm font-semibold" style={{ color: t.text }}>Total</span>
                      <span className="text-xl font-bold tabular-nums" style={{ color: C.mustard }}>{fmt(total)}</span>
                    </div>
                    <p className="mt-auto text-[11px] leading-relaxed" style={{ color: t.muted }}>
                      {modal.mode === "edit"
                        ? "Al guardar solo cambia la fecha: el stock y el costo de los insumos quedan igual."
                        : "Al guardar, el stock de cada insumo sube y su costo queda con el precio de esta compra."}
                    </p>
                  </aside>
                )
              })()}
              {isProduction && !isView && (
                <aside
                  className="flex flex-col gap-3 rounded-xl p-4 sm:col-span-3 lg:col-span-1 lg:col-start-2 lg:row-start-2"
                  style={{ background: `${C.mustard}0d`, border: `1px solid ${C.mustard}30` }}
                >
                  <div className="flex items-center gap-2">
                    <span className="h-4 w-1 rounded-full" style={{ background: C.mustard }} />
                    <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: t.text, fontFamily: "League Spartan, sans-serif" }}>
                      Cómo avanza la orden
                    </h4>
                  </div>
                  <ol className="flex flex-col gap-2 text-xs">
                    {[
                      ["Recibido · Confirmado", "Todavía puedes editar los productos."],
                      ["En cocina", "Se descuentan los insumos de cada ficha técnica. Si falta stock, no deja avanzar."],
                      ["En camino · Entregado", "Salió de cocina: lo preparado entra al inventario. Su pedido y su venta pasan al mismo estado."],
                    ].map(([state, what], index) => (
                      <li key={state} className="flex gap-2.5 rounded-lg px-3 py-2" style={{ background: t.card }}>
                        <span
                          className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-[10px] font-bold"
                          style={{ background: "var(--brand-gold-gradient)", color: "var(--brand-gold-ink)" }}
                        >
                          {index + 1}
                        </span>
                        <span>
                          <span className="block font-semibold" style={{ color: t.text }}>{state}</span>
                          <span style={{ color: t.muted }}>{what}</span>
                        </span>
                      </li>
                    ))}
                  </ol>
                </aside>
              )}
            </>
          )}
          {isClient && !isView && clientFormError && (
            <div className="rounded-xl px-3 py-2.5 text-xs font-medium sm:col-span-2" style={{ background: `${C.red}10`, color: C.red }}>
              {clientFormError}
            </div>
          )}
          {/* Section-specific view detail extras */}
          {/* Purchase module: real related data */}
          {isView && modal.section === "cat-insumos" && row && (() => {
            // The category at a glance: how its insumos are doing (the ones below their minimum first) and who sells them
            const supplies = (rows.insumos || []).filter((s) => normalizeName(s[1]) === normalizeName(row[0]))
            const activeSupplies = supplies.filter((s) => isActiveStatus(s[12]))
            const isLowRow = (s: (string | number)[]) => isActiveStatus(s[12]) && Number(s[4]) <= Number(s[5])
            const low = supplies.filter(isLowRow)
            const value = supplies.reduce((sum, s) => sum + (Number(s[4]) || 0) * (Number(s[3]) || 0), 0)
            const names = new Set(supplies.map((s) => normalizeName(s[0])))
            const suppliers = (rows.proveedores || []).filter((p) => splitList(String(p[7] ?? "")).some((n) => names.has(normalizeName(n))))
            const active = isActiveStatus(row[2] || "Activa")
            const description = String(row[1] ?? "").trim()
            const sorted = [...supplies].sort(
              (a, b) => Number(isLowRow(b)) - Number(isLowRow(a)) || Number(isActiveStatus(b[12])) - Number(isActiveStatus(a[12])) || String(a[0]).localeCompare(String(b[0]), "es"),
            )
            const openSupply = (name: string) => {
              const idx = (rows.insumos || []).findIndex((r) => String(r[0]) === name)
              closeModal()
              setSection("insumos")
              if (idx >= 0) setTimeout(() => openView("insumos", idx), 0)
            }
            return (
              <div className="flex flex-col gap-4 sm:col-span-2">
                <div className="flex items-start gap-3 rounded-2xl px-4 py-3.5" style={{ background: t.cardAlt, border: `1px solid ${t.border}` }}>
                  <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl" style={{ background: `${C.mustard}14`, color: "var(--admin-heading-gold)" }}>
                    {Ico.shopping}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-lg font-bold leading-tight break-words" style={{ color: t.text }}>{String(row[0])}</div>
                    <p className="mt-0.5 text-sm leading-snug" style={{ color: description ? t.muted : t.subtle }}>
                      {description || "Sin descripción."}
                    </p>
                  </div>
                  <span
                    className="flex-shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold"
                    style={active ? { background: "rgba(58,109,94,0.14)", color: "#2E7D60" } : { background: `${C.red}14`, color: C.red }}
                  >
                    {String(row[2] || "Activa")}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    ["Insumos", String(activeSupplies.length), supplies.length > activeSupplies.length ? `+ ${supplies.length - activeSupplies.length} inactivos` : "activos", t.text],
                    ["Bajo el mínimo", String(low.length), low.length ? "por comprar" : "todo al día", low.length ? C.red : "#2E7D60"],
                    ["Valor en stock", fmt(Math.round(value)), "a costo de compra", "var(--admin-heading-gold)"],
                    ["Proveedores", String(suppliers.length), suppliers.length ? "la surten" : "sin proveedor", t.text],
                  ].map(([label, text, note, color]) => (
                    <div key={label} className="rounded-xl px-3.5 py-3" style={{ background: t.input, border: `1px solid ${t.border}` }}>
                      <div className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: t.muted }}>{label}</div>
                      <div className="mt-0.5 text-xl font-bold leading-tight tabular-nums" style={{ color }}>{text}</div>
                      <div className="text-[11px]" style={{ color: t.muted }}>{note}</div>
                    </div>
                  ))}
                </div>
                <div>
                  <div className="mb-2 flex items-baseline justify-between gap-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: t.text, fontFamily: "League Spartan, sans-serif" }}>
                      Insumos de la categoría
                    </h4>
                    {supplies.length > 0 && <span className="text-[11px]" style={{ color: t.muted }}>Toca uno para ver su detalle</span>}
                  </div>
                  {supplies.length === 0 ? (
                    <p className="rounded-xl px-3 py-4 text-center text-sm" style={{ color: t.muted, background: t.input }}>Ningún insumo usa esta categoría todavía.</p>
                  ) : (
                    // Two columns; only a very big category scrolls inside
                    <div className="grid max-h-[46vh] gap-2 overflow-y-auto pr-0.5 sm:grid-cols-2 lg:grid-cols-3" style={{ scrollbarWidth: "thin" }}>
                      {sorted.map((s) => {
                        const isLow = isLowRow(s)
                        const on = isActiveStatus(s[12])
                        const unit = String(s[2] ?? "und")
                        const stock = Number(s[4]) || 0
                        const minimum = Number(s[5]) || 0
                        const color = !on ? t.muted : stock <= 0 || isLow ? C.red : "#2E7D60"
                        const fill = minimum > 0 ? Math.min(100, Math.round((stock / (minimum * 2)) * 100)) : 100
                        return (
                          <button
                            key={String(s[0])}
                            type="button"
                            onClick={() => openSupply(String(s[0]))}
                            className="flex min-w-0 cursor-pointer flex-col gap-1.5 px-3 py-2 text-left transition-colors hover:brightness-[0.98]"
                            // A card, not one of the panel's pill buttons: its own corners and the body font
                            style={{ borderRadius: 12, fontFamily: "Outfit, sans-serif", fontWeight: 400, background: isLow ? `${C.red}0A` : t.card, border: `1px solid ${isLow ? `${C.red}33` : t.border}`, opacity: on ? 1 : 0.55 }}
                          >
                            <span className="flex min-w-0 items-center justify-between gap-2">
                              <span className="min-w-0 truncate text-sm font-semibold" style={{ color: t.text }}>{String(s[0])}</span>
                              <span className="flex-shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ background: `${color}18`, color }}>
                                {!on ? "Inactivo" : stock <= 0 ? "Agotado" : isLow ? "Bajo el mínimo" : "Bien"}
                              </span>
                            </span>
                            <span className="h-1.5 overflow-hidden rounded-full" style={{ background: t.input }}>
                              <span className="block h-full rounded-full" style={{ width: `${fill}%`, background: color }} />
                            </span>
                            <span className="flex justify-between gap-2 text-[11px] tabular-nums" style={{ color: t.muted }}>
                              <span className="min-w-0 truncate" style={{ color: isLow ? C.red : t.text }}>{qtyLabel(stock, unit, packOf(s))}</span>
                              <span className="flex-shrink-0">mín. {minimum.toLocaleString("es-CO")} {unit}</span>
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            )
          })()}
          {isView && modal.section === "perdidas" && row && (() => {
            // [0 insumo, 1 cantidad ("2 kg"), 2 motivo, 3 responsable, 4 fecha, 5 origen, 6 estado,
            //  7 devoluciones ("N kg: motivo" por línea), 8 total devuelto, 10 id_compra]
            const unit = String(row[1]).split(" ").slice(1).join(" ") || "und"
            const qtyNow = parseFloat(String(row[1]).replace(",", ".")) || 0
            const returned = parseFloat(String(row[8] ?? "").replace(",", ".")) || 0
            const fullyReturned = isReturnedLoss(row)
            // A full return keeps the original quantity; a partial one lowers it by what went back
            const lostAtFirst = fullyReturned ? qtyNow : qtyNow + returned
            const stillLost = fullyReturned ? 0 : qtyNow
            const purchase = (rows.compras || []).find((c) => isLossOfPurchase(row, c))
            const bought = purchase
              ? parsePurchaseLines(purchase[6]).filter((l) => normalizeName(l.name) === normalizeName(row[0]))
              : []
            const returns = String(row[7] ?? "").split("\n").map((l) => l.trim()).filter(Boolean)
            const status = String(row[6] || "Registrada")
            const n = (v: number) => `${v.toLocaleString("es-CO")} ${unit}`
            const box = { background: t.input, border: `1px solid ${t.border}` }
            const title = (text: string) => (
              <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wide" style={{ color: t.muted }}>{text}</div>
            )
            return (
              <div className="flex flex-col gap-3 sm:col-span-2">
                <div className="flex items-start gap-3 rounded-xl px-4 py-3" style={{ background: t.cardAlt, border: `1px solid ${t.border}` }}>
                  <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl" style={{ background: `${C.red}12`, color: C.red }}>
                    {Ico.alert}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-base font-bold break-words" style={{ color: t.text }}>{String(row[0])}</div>
                    <div className="mt-0.5 text-xs" style={{ color: t.muted }}>
                      {String(row[2] || "Sin motivo")} · {String(row[4] || "—")} · {String(row[3] || "Sin responsable")}
                    </div>
                  </div>
                  <span
                    className="flex-shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold"
                    style={{ background: badgeSt(status)?.bg ?? t.input, color: badgeSt(status)?.color ?? t.muted }}
                  >
                    {status}
                  </span>
                </div>
                <div>
                  {title("Qué se perdió")}
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      ["Se perdió", n(lostAtFirst), t.text],
                      ["Sigue perdido", n(stillLost), stillLost ? C.red : "#2E7D60"],
                      ["Valor perdido", lossValue(row) > 0 ? fmt(Math.round(lossValue(row))) : "—", stillLost ? C.red : t.text],
                    ].map(([label, text, color]) => (
                      <div key={label} className="rounded-xl px-3 py-2.5" style={box}>
                        <div className="text-[10px] font-semibold" style={{ color: t.muted }}>{label}</div>
                        <div className="mt-0.5 text-sm font-bold" style={{ color }}>{text}</div>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  {title("Compra de origen")}
                  {purchase ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs" style={box}>
                      <span style={{ color: t.text }}>
                        <strong>Compra #{String(purchase[DB_SYNC.compras.idIndex] ?? "—")}</strong> · {String(purchase[0])} · {String(purchase[1])}
                        {!isActiveStatus(purchase[5]) && <span style={{ color: C.red }}> · Anulada</span>}
                      </span>
                      <span style={{ color: t.muted }}>
                        {bought.length
                          ? `Se compraron ${bought.reduce((s, l) => s + l.quantity, 0).toLocaleString("es-CO")} ${unit} × ${fmt(bought[0].unitPrice)}`
                          : "Ese insumo ya no está en la compra"}
                      </span>
                    </div>
                  ) : (
                    <p className="rounded-xl px-3 py-2.5 text-xs" style={{ ...box, color: t.muted }}>
                      {String(row[5] ?? "").trim() || "Pérdida registrada sin una compra asociada."}
                    </p>
                  )}
                </div>
                <div>
                  {title(`Devuelto a la compra${returned ? ` · ${n(returned)}` : ""}`)}
                  {returns.length ? (
                    <div className="overflow-hidden rounded-xl" style={{ border: `1px solid ${C.mustard}40` }}>
                      {returns.map((line, i) => {
                        // "3 kg: el proveedor lo cambió"
                        const [amount, ...why] = line.split(":")
                        return (
                          <div
                            key={i}
                            className="flex items-start gap-3 px-3 py-2 text-xs"
                            style={{ background: `${C.mustard}0D`, borderTop: i ? `1px solid ${C.mustard}30` : undefined }}
                          >
                            <strong className="flex-shrink-0" style={{ color: C.mustard }}>{why.length ? amount.trim() : "—"}</strong>
                            <span className="min-w-0 break-words" style={{ color: t.text }}>{(why.length ? why.join(":") : line).trim()}</span>
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <p className="rounded-xl px-3 py-2.5 text-xs" style={{ ...box, color: t.muted }}>No se ha devuelto nada a la compra.</p>
                  )}
                </div>
              </div>
            )
          })()}
          {isView && isPurchase && (() => {
            const items = parsePurchaseItems(row?.[6])
            const annulled = String(row?.[5]) === "Anulado"
            const info = (label: string, value: string) => (
              <div className="min-w-0">
                <div className="text-[11px]" style={{ color: t.muted }}>{label}</div>
                <div className="truncate text-sm" style={{ color: t.text }}>{value}</div>
              </div>
            )
            return (
              <div className="flex min-w-0 flex-col gap-3 sm:col-span-2">
                <div className="flex flex-wrap items-center gap-3 rounded-xl px-4 py-3" style={{ background: t.cardAlt }}>
                  <span
                    className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg"
                    style={{ background: `${C.mustard}14`, color: C.mustard }}
                  >
                    {Ico.cart}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px]" style={{ color: t.muted }}>Compra a</div>
                    <div className="break-words text-base font-semibold" style={{ color: t.text }}>{String(row?.[0] ?? "—")}</div>
                  </div>
                  <span
                    className="rounded-full px-2.5 py-1 text-[10px] font-semibold"
                    style={{ background: annulled ? `${C.red}18` : "rgba(58,109,94,0.14)", color: annulled ? C.red : "#2E7D60" }}
                  >
                    {String(row?.[5] ?? "Activo")}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3 rounded-xl px-4 py-3 sm:grid-cols-3" style={{ border: `1px solid ${t.border}` }}>
                  {info("Fecha de compra", formatViewValue(cfg.fields[1], String(row?.[1] ?? "")))}
                  {info("Registrada el", formatViewValue(cfg.fields[2], String(row?.[2] ?? "")))}
                  {info("Insumos", `${items.length} ${items.length === 1 ? "insumo" : "insumos"}`)}
                </div>
                <div className="min-w-0 overflow-hidden rounded-xl" style={{ border: `1px solid ${t.border}` }}>
                  <div
                    className="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-x-4 px-4 py-2 text-[11px] sm:grid-cols-[minmax(0,1fr)_7rem_7rem_7rem]"
                    style={{ background: t.cardAlt, color: t.muted }}
                  >
                    <span>Insumo</span>
                    <span className="hidden text-right sm:block">Cantidad</span>
                    <span className="text-right">Precio unit.</span>
                    <span className="text-right">Total</span>
                  </div>
                  {items.length ? (
                    items.map((item, index) => {
                      const unit = String(supplyInfo(item.name)?.[2] ?? "und")
                      return (
                        <div
                          key={`${item.name}-${index}`}
                          className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-4 border-t px-4 py-2.5 text-sm sm:grid-cols-[minmax(0,1fr)_7rem_7rem_7rem]"
                          style={{ borderColor: t.border, color: t.text }}
                        >
                          <span className="min-w-0">
                            <span className="block break-words">{item.name}</span>
                            {item.pack && (
                              <span className="block text-[11px]" style={{ color: C.mustard }}>Vino en: {item.pack}</span>
                            )}
                            <span className="block text-[11px] sm:hidden" style={{ color: t.muted }}>
                              {Number(item.quantity).toLocaleString("es-CO")} {unit}
                            </span>
                          </span>
                          <span className="hidden text-right sm:block" style={{ color: t.muted }}>
                            {Number(item.quantity).toLocaleString("es-CO")} {unit}
                          </span>
                          <span className="text-right" style={{ color: t.muted }}>{fmt(Number(item.unitPrice || 0))}</span>
                          <span className="text-right">{fmt(item.total)}</span>
                        </div>
                      )
                    })
                  ) : (
                    <div className="border-t px-4 py-4 text-center text-xs" style={{ borderColor: t.border, color: t.muted }}>
                      No se registraron insumos comprados.
                    </div>
                  )}
                  <div className="flex items-center justify-end gap-3 border-t px-4 py-3" style={{ borderColor: t.border }}>
                    <span className="text-sm" style={{ color: t.muted }}>Total</span>
                    <span className="text-lg font-semibold" style={{ color: C.mustard }}>{fmt(Number(row?.[4] || 0))}</span>
                  </div>
                </div>
                {(() => {
                  // Losses sent from this purchase: what was lost, why, and what went back to the purchase
                  const losses = row ? (rows.perdidas || []).filter((l) => isLossOfPurchase(l, row)) : []
                  return (
                    <div className="min-w-0">
                      <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wide" style={{ color: t.muted }}>
                        Pérdidas de esta compra{losses.length ? ` (${losses.length})` : ""}
                      </div>
                      {losses.length ? (
                        <div className="flex flex-col gap-2">
                          {losses.map((loss, i) => {
                            // Same reading as the loss detail: [1 cantidad ("2 kg"), 2 motivo, 3 responsable, 4 fecha,
                            //  6 estado, 7 devoluciones ("N kg: motivo" por línea), 8 total devuelto]
                            const unit = String(loss[1]).split(" ").slice(1).join(" ") || "und"
                            const qtyNow = parseFloat(String(loss[1]).replace(",", ".")) || 0
                            const returned = parseFloat(String(loss[8] ?? "").replace(",", ".")) || 0
                            const fully = isReturnedLoss(loss)
                            const lostAtFirst = fully ? qtyNow : qtyNow + returned
                            const stillLost = fully ? 0 : qtyNow
                            const n = (v: number) => `${v.toLocaleString("es-CO")} ${unit}`
                            const status = String(loss[6] || "Registrada")
                            const returns = String(loss[7] ?? "").split("\n").map((l) => l.trim()).filter(Boolean)
                            return (
                              <div key={i} className="overflow-hidden rounded-xl" style={{ border: `1px solid ${t.border}` }}>
                                <div className="flex flex-wrap items-start justify-between gap-2 px-3 py-2.5" style={{ background: t.cardAlt }}>
                                  <div className="min-w-0">
                                    <div className="text-sm font-semibold break-words" style={{ color: t.text }}>
                                      {String(loss[0])} · <span style={{ color: C.red }}>se perdieron {n(lostAtFirst)}</span>
                                    </div>
                                    <div className="mt-0.5 text-[11px]" style={{ color: t.muted }}>
                                      Por qué: <strong style={{ color: t.text }}>{String(loss[2] || "Sin motivo")}</strong> · {String(loss[4] || "—")} ·{" "}
                                      {String(loss[3] || "Sin responsable")}
                                    </div>
                                  </div>
                                  <span
                                    className="flex-shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold"
                                    style={{ background: badgeSt(status)?.bg ?? t.input, color: badgeSt(status)?.color ?? t.muted }}
                                  >
                                    {status}
                                  </span>
                                </div>
                                <div className="px-3 py-2 text-xs" style={{ color: t.text }}>
                                  {returns.length ? (
                                    <>
                                      <div className="mb-1" style={{ color: t.muted }}>
                                        Devuelto a la compra: <strong style={{ color: C.mustard }}>{n(returned)}</strong>
                                        {" · "}sigue perdido: <strong style={{ color: stillLost ? C.red : "#2E7D60" }}>{n(stillLost)}</strong>
                                      </div>
                                      {returns.map((line, j) => {
                                        // "3 kg: el proveedor lo cambió"
                                        const [amount, ...why] = line.split(":")
                                        return (
                                          <div key={j} className="flex items-start gap-2 py-0.5">
                                            <strong className="flex-shrink-0" style={{ color: C.mustard }}>{why.length ? amount.trim() : "—"}</strong>
                                            <span className="min-w-0 break-words">{(why.length ? why.join(":") : line).trim()}</span>
                                          </div>
                                        )
                                      })}
                                    </>
                                  ) : (
                                    <span style={{ color: t.muted }}>No se ha devuelto nada a la compra: siguen perdidos {n(stillLost)}.</span>
                                  )}
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      ) : (
                        <p className="rounded-xl px-3 py-2.5 text-xs" style={{ background: t.input, border: `1px solid ${t.border}`, color: t.muted }}>
                          No se ha registrado ninguna pérdida de esta compra.
                        </p>
                      )}
                    </div>
                  )
                })()}
              </div>
            )
          })()}
          {isView && modal.section === "cat-producto" && row && (() => {
            const products = (rows.producto || []).filter(
              (product) => normalizeName(product[1]) === normalizeName(row[0]),
            )
            return (
              <div className="rounded-xl px-4 py-3 text-sm sm:col-span-2" style={{ border: `1px solid ${t.border}` }}>
                <div className="mb-2.5 text-[10px] font-bold uppercase tracking-wider" style={{ color: C.mustard, fontFamily: "League Spartan, sans-serif" }}>
                  Productos en esta categoría ({products.length})
                </div>
                {products.length ? (
                  <div className="grid gap-1.5 sm:grid-cols-2">
                    {products
                      .map((product) => String(product[0]))
                      .sort((a, b) => a.localeCompare(b))
                      .map((name) => (
                        <div
                          key={name}
                          className="flex min-w-0 items-center gap-2 rounded-lg px-3 py-2"
                          style={{ background: t.cardAlt, color: t.text }}
                        >
                          <span className="h-1.5 w-1.5 flex-shrink-0 rounded-full" style={{ background: C.mustard }} />
                          <span className="min-w-0 truncate" title={name}>{name}</span>
                        </div>
                      ))}
                  </div>
                ) : (
                  <div style={{ color: t.muted }}>Ningún producto usa esta categoría todavía.</div>
                )}
              </div>
            )
          })()}
          {isView && isProduction && row && (() => {
            const items = getProductionOrderItems(row)
            // Products first, then additions, then drinks
            const groupOf = (item: ProductionItem) => {
              const category = normalizeName(String(item.category || rows.producto?.find((p) => p[0] === item.name)?.[1] || ""))
              if (item.name.startsWith("Gaseosa ") || category === "bebidas" || category === "gaseosas") return 2
              if (item.parentId || category === "adiciones") return 1
              return 0
            }
            const groups = ["Productos", "Adiciones", "Bebidas"]
              .map((title, g) => ({ title, list: items.filter((item) => groupOf(item) === g) }))
              .filter((group) => group.list.length)
            const history = parseProductionHistory(row[12])
            const times = productionTimes(row)
            const status = String(row[8] || "Recibido")
            // Shop orders keep [15] = order code and [16] = comment; orders made in the panel keep the comment in [15]
            const orderCode = /^PED-/i.test(String(row[15] ?? "")) ? String(row[15]) : ""
            const comment = String(row[16] || (orderCode ? "" : row[15]) || "").trim()
            // "17 oct 2026" and "18:34" (some old records saved "6:37:44 PM")
            const shortDate = (value: string | number | undefined) => {
              const d = new Date(`${String(value ?? "").slice(0, 10)}T00:00:00`)
              return Number.isNaN(d.getTime()) ? String(value ?? "—") : d.toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" })
            }
            const shortTime = (value: string | number | undefined) => {
              const m = /^(\d{1,2}):(\d{2})(?::\d{2})?\s*([ap])?\.?\s*m?\.?$/i.exec(String(value ?? "").trim())
              if (!m) return String(value ?? "—")
              let h = Number(m[1]) % 12 + (m[3]?.toLowerCase() === "p" ? 12 : 0)
              if (!m[3]) h = Number(m[1])
              return `${String(h).padStart(2, "0")}:${m[2]}`
            }
            const info = (label: string, value: string, color: string = t.text) => (
              <div className="min-w-0 rounded-xl px-3 py-2.5" style={{ background: t.cardAlt }}>
                <div className="text-[11px]" style={{ color: t.muted }}>{label}</div>
                <div className="truncate text-sm" style={{ color }}>{value}</div>
              </div>
            )
            const title = (text: string) => (
              <h4 className="mb-2 text-[10px] font-bold uppercase tracking-wider" style={{ color: C.mustard, fontFamily: "League Spartan, sans-serif" }}>{text}</h4>
            )
            return (
              <div className="grid gap-4 sm:col-span-2 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                <div className="min-w-0 rounded-2xl px-4 py-3" style={{ border: `1px solid ${t.border}` }}>
                  {title(`Productos de la orden (${items.length})`)}
                  {/* More than 4 products: two columns, so a big order isn't a long scroll */}
                  <div className={`gap-x-6 ${items.length > 4 ? "sm:columns-2" : ""}`}>
                    {groups.map((group) => (
                      <div key={group.title} className="mb-3 last:mb-0">
                        <div className="mb-1 break-after-avoid text-[11px]" style={{ color: t.muted }}>{group.title}</div>
                        {group.list.map((item, index) => (
                          <div
                            key={`${item.name}-${index}`}
                            className="flex break-inside-avoid items-baseline justify-between gap-3 border-b py-1.5 last:border-b-0"
                            style={{ borderColor: t.border }}
                          >
                            <span className="min-w-0">
                              <span className="block break-words text-sm" style={{ color: t.text }}>{item.name}</span>
                              {item.sauces?.length ? (
                                <span className="block text-[11px]" style={{ color: t.muted }}>
                                  Salsas: {item.sauces.join(", ")}
                                </span>
                              ) : null}
                              {item.note ? (
                                <span className="block text-[11px] font-semibold" style={{ color: C.red }}>Nota: {item.note}</span>
                              ) : null}
                              {(() => {
                                // The cook reads the ficha técnica here, without leaving the order
                                const product = rows.producto?.find((p) => p[0] === item.name)
                                const recipe = getProductRecipe(product)
                                const steps = String(product?.[8] ?? "").trim()
                                if (!product || (!recipe.length && !steps)) return null
                                return (
                                  <details className="mt-1">
                                    <summary className="cursor-pointer text-[11px] font-semibold" style={{ color: C.mustard }}>
                                      Ver ficha técnica
                                    </summary>
                                    <div className="mt-1.5 rounded-lg px-2.5 py-2 text-[11px]" style={{ background: t.cardAlt, color: t.text }}>
                                      {recipe.length > 0 && (
                                        <ul className="mb-1.5 list-disc pl-4">
                                          {recipe.map((ingredient: { name: string; quantity: number; unit: string }) => (
                                            <li key={ingredient.name}>
                                              {ingredient.name}: {ingredient.quantity.toLocaleString("es-CO")} {ingredient.unit}
                                              {item.quantity > 1 ? ` (× ${item.quantity} = ${(ingredient.quantity * item.quantity).toLocaleString("es-CO")} ${ingredient.unit})` : ""}
                                            </li>
                                          ))}
                                        </ul>
                                      )}
                                      {steps && <p className="whitespace-pre-wrap break-words" style={{ color: t.muted }}>{steps}</p>}
                                    </div>
                                  </details>
                                )
                              })()}
                              {item.parentId ? (
                                <span className="block text-[11px]" style={{ color: t.muted }}>
                                  Adición de {items.find((parent) => parent.id === item.parentId)?.name ?? "producto"}
                                </span>
                              ) : null}
                              {(item.reuse || item.onlySupplies) && (
                                <span className="block text-[11px]" style={{ color: t.muted }}>
                                  {item.reuse
                                    ? "Se reutiliza (no descuenta)"
                                    : `Solo ${item.onlySupplies!.map((part: { name: string }) => part.name).join(", ")}`}
                                </span>
                              )}
                            </span>
                            <span className="flex-shrink-0 text-sm" style={{ color: t.muted }}>
                              ×{item.quantity.toLocaleString("es-CO")} {item.unit && item.unit !== "unidad" ? item.unit : ""}
                            </span>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex min-w-0 flex-col gap-3">
                  <div className="grid grid-cols-2 gap-2">
                    {info("Estado", status, status === "Producto no conforme" ? C.red : ["En camino", "Entregado"].includes(status) ? "#2E7D60" : t.text)}
                    {info(orderCode ? "Pedido" : "Prioridad", orderCode || `#${String(row[3] ?? "—")}`)}
                    {info("Creada", `${shortDate(times.created.date)} · ${shortTime(times.created.time)}`)}
                    {info("Actualizada", `${shortDate(times.updated.date)} · ${shortTime(times.updated.time)}`)}
                  </div>
                  {row[9] ? info("Salida de producción", String(row[9]), C.mustard) : null}
                  {comment ? (
                    <div className="rounded-xl px-3 py-2.5" style={{ background: t.cardAlt }}>
                      <div className="text-[11px]" style={{ color: t.muted }}>Comentario</div>
                      <div className="whitespace-pre-wrap break-words text-sm" style={{ color: t.text }}>{comment}</div>
                    </div>
                  ) : null}
                  <div className="rounded-2xl px-4 py-3" style={{ border: `1px solid ${t.border}` }}>
                    {title("Actualizaciones")}
                    <ol className="relative flex flex-col gap-2.5">
                      {history.map((update, index) => (
                        <li key={`${update.status}-${update.date}-${index}`} className="flex items-center gap-2.5">
                          <span
                            className="h-2.5 w-2.5 flex-shrink-0 rounded-full"
                            style={{ background: update.status === "Producto no conforme" ? C.red : index === history.length - 1 ? C.mustard : t.inputB }}
                          />
                          <span className="min-w-0 flex-1 truncate text-sm" style={{ color: update.status === "Producto no conforme" ? C.red : t.text }}>
                            {update.status}
                          </span>
                          <span className="flex-shrink-0 text-[11px]" style={{ color: t.muted }}>{shortDate(update.date)} · {shortTime(update.time)}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              </div>
            )
          })()}
          {isView && isPedido && row && (
            <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 sm:col-span-2 md:grid-flow-row-dense md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
              {(() => {
                const badge = (text: string, ok: boolean, warn = false) => (
                  <span
                    className="rounded-full px-2.5 py-1 text-[10px] font-semibold"
                    style={
                      ok
                        ? { background: "rgba(46,125,96,0.12)", color: "#2E7D60" }
                        : warn
                          ? { background: `${C.red}12`, color: C.red }
                          : { background: `${C.mustard}16`, color: C.mustard }
                    }
                  >
                    {text}
                  </span>
                )
                const info = (label: string, value: string) => (
                  <div className="min-w-0 rounded-xl px-3 py-2.5" style={{ background: t.cardAlt }}>
                    <div className="text-[11px]" style={{ color: t.muted }}>{label}</div>
                    <div className="break-words text-sm" style={{ color: t.text }}>{value || "—"}</div>
                  </div>
                )
                const title = (text: string) => (
                  <h4 className="mb-2 text-[10px] font-bold uppercase tracking-wider" style={{ color: C.mustard, fontFamily: "League Spartan, sans-serif" }}>{text}</h4>
                )
                const productionOrders = (rows.produccion || []).filter((order) => String(order[15] ?? "") === String(row[0]))
                const groups = orderDetails
                  .filter((line) => !line.parentId)
                  .map((line) => [line, ...orderDetails.filter((child) => child.parentId === line.id)])
                // The order's total includes its delivery; the products alone are the subtotal
                const productsTotal = orderDetails.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0)
                const total = Math.max(Number(row[6]) || 0, productsTotal)
                const delivery = productsTotal > 0 ? Math.max(0, total - productsTotal) : 0
                const comment = String(row[12] ?? "").trim()
                // Who changed what and when (store orders; the backend keeps it in historial_estados_pedido)
                const history = loadOrders().find((order) => order.id === String(row[0]))?.history ?? []
                return (
                  <>
                    <div className="rounded-2xl px-4 py-3 md:col-span-2" style={{ background: t.cardAlt }}>
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl" style={{ background: `${C.mustard}14`, color: C.mustard }}>
                          {Ico.orders}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="break-words text-base font-semibold" style={{ color: t.text }}>{String(row[0])}</span>
                            {badge(`Pago: ${panelPaymentLabel(String(row[8] || "Pendiente"))}`, String(row[8]) === "Pagado", String(row[8]) === "Rechazado")}
                            {/* The client sent a proof the app didn't recognize as a transfer: seen before scrolling to it */}
                            {loadOrders().find((order) => order.id === String(row[0]))?.proofs?.at(-1)?.doubtful &&
                              badge("⚠ Comprobante dudoso", false, true)}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs" style={{ color: t.muted }}>
                            <span className="font-semibold" style={{ color: t.text }}>{String(row[1] || "Sin cliente")}</span>
                            {/* Modality isn't shown: it follows the type and payment method by itself */}
                            {[String(row[3] ?? ""), String(row[4] ?? ""), row[9] ? `Producción ${String(row[9]).toLowerCase()}` : ""]
                              .filter(Boolean)
                              .map((part) => (
                                <span key={part}>· {part}</span>
                              ))}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-[11px]" style={{ color: t.muted }}>Total</div>
                          <div className="text-xl font-semibold tabular-nums" style={{ color: C.mustard }}>{fmt(total)}</div>
                        </div>
                      </div>
                      {/* Where the order is: the steps it went through, the current one, and the ones ahead */}
                      {(() => {
                        const current = String(row[7] || "Recibido")
                        const steps = [...(current === "Por confirmar" ? ["Por confirmar"] : []), ...ORDER_STEPS]
                        const at = steps.indexOf(current)
                        if (current === "Cancelado")
                          return (
                            <div className="mt-3 rounded-xl px-3 py-2 text-center text-xs font-bold" style={{ background: `${C.red}12`, color: C.red }}>
                              Pedido cancelado
                            </div>
                          )
                        return (
                          <ol className="mt-3 flex items-start" aria-label={`Estado del pedido: ${current}`}>
                            {steps.map((step, index) => {
                              const done = index < at
                              const now = index === at
                              const color = done || now ? (current === "Entregado" ? "#2E7D60" : C.mustard) : t.border
                              return (
                                <li key={step} className="relative flex min-w-0 flex-1 flex-col items-center gap-1">
                                  {index > 0 && (
                                    <span aria-hidden="true" className="absolute right-1/2 top-[9px] h-0.5 w-full -translate-x-[10px]" style={{ background: index <= at ? color : t.border }} />
                                  )}
                                  <span
                                    className="relative z-[1] flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold"
                                    style={{
                                      background: done || now ? color : t.card,
                                      color: done || now ? "#fff" : t.muted,
                                      border: `2px solid ${color}`,
                                      boxShadow: now ? `0 0 0 4px ${color}26` : undefined,
                                    }}
                                  >
                                    {done || (now && current === "Entregado") ? "✓" : index + 1}
                                  </span>
                                  {/* On a phone only the current step keeps its name (five would collide) */}
                                  <span className={`truncate px-0.5 text-center text-[11px] ${now ? "" : "hidden sm:block"}`} style={{ color: now ? t.text : t.muted, fontWeight: now ? 700 : 500 }}>
                                    {step}
                                  </span>
                                </li>
                              )
                            })}
                          </ol>
                        )
                      })()}
                    </div>
                    {(() => {
                      const request = loadOrders().find((order) => order.id === String(row[0]))?.returnRequest
                      return request ? (
                        <div className="rounded-2xl px-4 py-3 text-sm md:col-span-2" style={{ background: `${C.red}0D`, border: `1px solid ${C.red}33` }}>
                          <div className="font-semibold" style={{ color: C.red }}>
                            El cliente pidió la devolución · {new Date(request.requestedAt).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" })}
                          </div>
                          <div className="mt-0.5" style={{ color: t.text }}>«{request.reason}»</div>
                          {request.products?.map((line) => <div key={line.lineId} className="text-xs" style={{ color: t.text }}>{line.quantity} × {line.name}{line.note ? ` · ${line.note}` : ""}</div>)}
                          <div className="mt-1 text-xs" style={{ color: t.muted }}>
                            {request.exchange
                              ? `Cambio por ${request.exchange.product}. Diferencia: ${fmt(request.exchange.difference)}. ${request.exchange.newOrderId ? "Cambio aprobado." : "Apruébalo en Ventas › Devoluciones."}`
                              : "Regístrala en Ventas › Devoluciones con la venta de este pedido."}
                          </div>
                        </div>
                      ) : null
                    })()}
                    <div className="flex min-w-0 flex-col gap-3">
                    {(() => {
                      // Who receives it: may be someone other than the account that ordered
                      const o = loadOrders().find((order) => order.id === String(row[0]))
                      if (!o || !(o.nombre || o.telefono || o.direccion)) return null
                      const other = !!o.nombre && o.nombre.trim().toLowerCase() !== String(row[1] ?? "").trim().toLowerCase()
                      return (
                        <div className="rounded-2xl px-4 py-3" style={{ border: `1px solid ${t.border}` }}>
                          <div className="flex flex-wrap items-center gap-2">
                            {title("Recibe el pedido")}
                            {other && (
                              <span className="mb-2 rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ background: `${C.mustard}14`, color: C.mustard }}>
                                Otra persona · pidió {String(row[1] || "el cliente")}
                              </span>
                            )}
                          </div>
                          <div className="grid gap-x-4 gap-y-1.5 text-sm sm:grid-cols-[auto_minmax(0,1fr)]">
                            {[
                              [Ico.user, o.nombre || "—"],
                              [Ico.phone, o.telefono || "—"],
                              [o.tipoEntrega === "domicilio" ? Ico.mapPin : Ico.orders, o.tipoEntrega === "domicilio" ? [o.direccion, o.barrio].filter(Boolean).join(" · ") || "—" : "Recoge en el local"],
                            ].map(([icon, value], index) => (
                              <div key={index} className={`flex min-w-0 items-start gap-2 ${index === 2 ? "sm:col-span-2" : ""}`}>
                                <span className="mt-0.5 flex h-4 w-4 flex-shrink-0 items-center justify-center [&>svg]:h-4 [&>svg]:w-4" style={{ color: C.mustard }}>{icon}</span>
                                <span className="min-w-0 break-words" style={{ color: t.text }}>{value}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )
                    })()}
                    {/* The proof up here, beside «Aprobar comprobante» (right): seen without scrolling */}
              {(proofOf(modal.idx!) || paymentProofDraft) && (
                <div className="rounded-2xl px-4 py-3" style={{ border: `1px solid ${t.border}` }}>
                  <h4 className="mb-2 text-xs font-bold uppercase tracking-wide" style={{ color: t.text }}>
                    Comprobante de transferencia
                  </h4>
                  {/* The image (a phone capture: tall and narrow) beside its validator, so no width goes to waste */}
                  <div className="grid gap-3 sm:grid-cols-[minmax(0,150px)_minmax(0,1fr)] sm:items-start">
                  {/* Click it to see it big (another click closes it) */}
                  <ProofImage
                    src={proofOf(modal.idx!) || paymentProofDraft}
                    alt={`Comprobante de pago de ${String(row?.[0] ?? "pedido")}`}
                    className="max-h-56 w-full rounded-xl object-contain object-top"
                    zoomClassName={PROOF_ZOOM}
                  />
                  <div className="min-w-0 [&>*:first-child]:mt-0">
                  {(() => {
                    // Validator: what the system already checked when the client sent it, and what's left for you
                    const shopOrder = loadOrders().find((order) => order.id === row?.[0])
                    const proofs = shopOrder?.proofs ?? []
                    const last = proofs[proofs.length - 1]
                    const total = Number(row?.[6]) || shopOrder?.total || 0
                    const deposit = shopOrder?.deposit
                    const owed = deposit ? (String(row?.[8]) === "Abonado" ? total - deposit : deposit) : total
                    const check = (ok: boolean | null, text: string) => (
                      <li className="flex items-start gap-1.5">
                        <span className="mt-px font-bold" style={{ color: ok === null ? t.muted : ok ? "#2E7D60" : C.red }}>{ok === null ? "•" : ok ? "✓" : "✗"}</span>
                        <span style={{ color: t.text }}>{text}</span>
                      </li>
                    )
                    return (
                      <>
                        {last && (
                          <div className="mt-2 rounded-xl px-3 py-2.5 text-xs" style={{ background: t.cardAlt, border: `1px solid ${t.border}` }}>
                            <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wide" style={{ color: C.mustard }}>Validador de la transferencia</div>
                            {last.doubtful && (
                              <p role="alert" className="mb-2 rounded-lg px-2.5 py-2 font-semibold leading-snug" style={{ background: `${C.red}12`, color: C.red, border: `1px solid ${C.red}33` }}>
                                ⚠ No parece un comprobante real: la app no encontró datos de una transferencia (banco, valor, «exitosa») en la imagen y el cliente la envió igual. Revísala con cuidado en la app del banco antes de aprobar.
                              </p>
                            )}
                            {last.reference || last.amount ? (
                              <ul className="flex flex-col gap-1">
                                {last.reference && check(true, `Referencia ${last.reference}: no se ha usado en otro pedido`)}
                                {check(true, "La imagen no se repite en otro pedido")}
                                {check(null, `El cliente dice que transfirió ${fmt(last.amount ?? 0)}: confírmalo en la app del banco`)}
                              </ul>
                            ) : (
                              <p style={{ color: t.muted }}>Confirma en la app del banco que llegaron {fmt(owed)}.</p>
                            )}
                            {(() => {
                              // What the bank shows was received, and from it what the client still owes
                              const status = String(row?.[8] || "Pendiente")
                              const paidBefore = deposit && status === "Abonado" ? deposit : 0
                              // What the client declared, or else what they had to send (approving confirms it arrived)
                              const typed = receivedAmount === "" ? String(last.amount ?? owed) : receivedAmount
                              const received = Number(typed) || 0
                              const left = total - paidBefore - received
                              const coversDeposit = !!deposit && !paidBefore && received >= deposit
                              const suggestion = left <= 0 || coversDeposit
                              const line = (label: string, value: string, color: string = t.text, strong = false) => (
                                <div className="flex items-baseline justify-between gap-3">
                                  <span style={{ color: t.muted }}>{label}</span>
                                  <span className={`tabular-nums ${strong ? "text-sm font-bold" : "font-semibold"}`} style={{ color }}>{value}</span>
                                </div>
                              )
                              return status === "Pagado" ? null : (
                                <div className="mt-2.5 rounded-lg px-3 py-2.5" style={{ background: t.card, border: `1px solid ${t.border}` }}>
                                  <div className="flex flex-col gap-1">
                                    {line("Total del pedido", fmt(total))}
                                    {paidBefore > 0 && line("Ya pagó (abono)", `− ${fmt(paidBefore)}`)}
                                    {line("Recibido ahora", `− ${fmt(received)}`)}
                                    <div className="mt-1 border-t pt-1.5" style={{ borderColor: t.border }}>
                                      {left > 0
                                        ? line(coversDeposit ? "Debe pagar al recibir" : "Le falta por pagar", fmt(left), coversDeposit ? "var(--admin-heading-gold)" : C.red, true)
                                        : line(left < 0 ? `No debe nada · sobran ${fmt(-left)}` : "No debe nada más", "✓ Pagado completo", "#2E7D60", true)}
                                    </div>
                                    {received > 0 && received < owed && (
                                      <p className="mt-1 font-semibold" style={{ color: C.red }}>
                                        No alcanza para lo que debía transferir ahora ({fmt(owed)}{deposit && !paidBefore ? ", el abono del 50%" : ""}).
                                      </p>
                                    )}
                                  </div>
                                  {/* «Aprobar comprobante» (below) sets the payment and sends the order to production */}
                                  {suggestion && received >= owed && status === "Pendiente de verificación" && (
                                    <p className="mt-2 font-semibold" style={{ color: "#2E7D60" }}>
                                      ✓ Cubre lo que debía: al aprobar el comprobante, el pago queda «{left > 0 ? "Abonado" : "Pagado"}».
                                    </p>
                                  )}
                                </div>
                              )
                            })()}
                          </div>
                        )}
                        {proofs.length > 1 && (
                          <div className="mt-2">
                            <div className="mb-1 text-[11px] font-semibold" style={{ color: t.muted }}>Todos los comprobantes ({proofs.length}) · toca uno para verlo grande</div>
                            <div className="grid grid-cols-4 gap-1.5">
                              {proofs.map((proof, index) => (
                                <div key={index} className="overflow-hidden rounded-lg" style={{ border: `1px solid ${t.border}` }}>
                                  <ProofImage src={shopOrder ? proofSrc(shopOrder, proof, index) : proof.image ?? ""} alt={`Comprobante ${index + 1}${proof.reference ? ` · ref. ${proof.reference}` : ""}`} className="h-20 w-full object-cover" zoomClassName={PROOF_ZOOM} />
                                  {proof.amount ? <div className="truncate px-1 text-[10px]" style={{ color: t.muted }}>{fmt(proof.amount)}</div> : null}
                                  {proof.doubtful && <div className="truncate px-1 text-[10px] font-bold" style={{ color: C.red }} title="No parece un comprobante real">⚠ Dudoso</div>}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    )
                  })()}
                  </div>
                  </div>
                </div>
              )}
                    <div className="rounded-2xl px-4 py-3" style={{ border: `1px solid ${t.border}` }}>
                      {title(`Productos (${groups.length})`)}
                      {groups.length ? (
                        <div className={`gap-x-6 ${groups.length > 4 ? "sm:columns-2" : ""}`}>
                          {groups.map((group) => (
                            <div key={group[0].id} className="mb-2 break-inside-avoid border-b pb-2 last:border-b-0" style={{ borderColor: t.border }}>
                              {(() => {
                                // The product's additions and drinks show only when its "Más detalles" is open
                                const [main, ...extras] = group
                                const open = orderDetailOpen.includes(main.id)
                                return (
                                  <>
                                    <div className="flex items-center justify-between gap-3 py-0.5 text-sm">
                                      <span className="min-w-0 break-words" style={{ color: t.text }}>
                                        {main.product}
                                        <span style={{ color: t.muted }}> ×{main.quantity}</span>
                                        {main.sauces?.length ? (
                                          <span className="block text-[11px]" style={{ color: t.muted }}>Salsas: {main.sauces.join(", ")}</span>
                                        ) : null}
                                        {main.note ? (
                                          <span className="block text-[11px] font-semibold" style={{ color: C.red }}>Nota: {main.note}</span>
                                        ) : null}
                                      </span>
                                      <span className="flex flex-shrink-0 items-center gap-2">
                                        {extras.length > 0 && (
                                          <button
                                            type="button"
                                            aria-expanded={open}
                                            onClick={() =>
                                              setOrderDetailOpen((current) =>
                                                open ? current.filter((id) => id !== main.id) : [...current, main.id],
                                              )
                                            }
                                            className="cursor-pointer rounded-full px-2 py-0.5 text-[11px] font-semibold"
                                            style={{ background: `${C.mustard}14`, color: C.mustard }}
                                          >
                                            {open ? "− Menos" : `+ Más detalles (${extras.length})`}
                                          </button>
                                        )}
                                        <span style={{ color: t.text }}>{fmt(main.quantity * main.unitPrice)}</span>
                                      </span>
                                    </div>
                                    {open &&
                                      extras.map((line) => (
                                        <div key={line.id} className="flex items-baseline justify-between gap-3 py-0.5 pl-4 text-sm">
                                          <span className="min-w-0 break-words" style={{ color: t.muted }}>
                                            + {line.product}
                                            <span> ×{line.quantity}</span>
                                          </span>
                                          <span className="flex-shrink-0" style={{ color: t.muted }}>{fmt(line.quantity * line.unitPrice)}</span>
                                        </div>
                                      ))}
                                  </>
                                )
                              })()}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm" style={{ color: t.muted }}>No hay detalle de productos disponible.</p>
                      )}
                      {delivery > 0 && (
                        <div className="mt-2 space-y-0.5 border-t pt-2 text-sm" style={{ borderColor: t.border }}>
                          <div className="flex justify-between gap-3" style={{ color: t.muted }}>
                            <span>Productos</span>
                            <span>{fmt(productsTotal)}</span>
                          </div>
                          <div className="flex justify-between gap-3" style={{ color: t.muted }}>
                            <span>Domicilio</span>
                            <span>{fmt(delivery)}</span>
                          </div>
                        </div>
                      )}
                      <div className="mt-2 flex items-center justify-between border-t pt-2.5" style={{ borderColor: t.border }}>
                        <span className="text-sm" style={{ color: t.muted }}>Total</span>
                        <span className="text-lg font-semibold" style={{ color: C.mustard }}>{fmt(total)}</span>
                      </div>
                    </div>
                    </div>
              <div className="flex min-w-0 flex-col gap-3">
              {row && paymentSummary(row)}
              <div className="rounded-2xl px-4 py-3" style={{ border: `1px solid ${t.border}` }}>
                <h4 className="mb-2 text-[10px] font-bold uppercase tracking-wider" style={{ color: C.mustard, fontFamily: "League Spartan, sans-serif" }}>Gestión del pedido</h4>
                <div className="grid gap-2.5 sm:grid-cols-2">
              {(() => {
                const current = String(row?.[8] || "Pendiente")
                // Cash on delivery to an address: «Pagado» is the courier's or the admin's (or «Pagó en el local», below)
                const natural = nextPaymentStatus(current, String(row?.[5] ?? ""))
                const next = natural === "Pagado" && collectedAtDoor(row) && !canCollectAtDoor ? null : natural
                return (
                  <label className="flex flex-col gap-1.5 text-xs font-semibold" style={{ color: t.text }}>
                    Estado de pago
                    <select
                      value={current}
                      disabled={!next}
                      onChange={(event) => setOrderPayment(modal.idx!, event.target.value)}
                      className="w-full cursor-pointer rounded-lg px-3 py-2 text-sm disabled:cursor-default"
                      style={{
                        background: current === "Pagado" ? "rgba(46,125,96,0.10)" : t.card,
                        color: current === "Pagado" ? "#2E7D60" : t.text,
                        border: `1px solid ${t.border}`,
                      }}
                    >
                      {[current, ...(next ? [next] : [])].map((status) => (
                        <option key={status} value={status}>{panelPaymentLabel(status)}</option>
                      ))}
                    </select>
                  </label>
                )
              })()}
              {row && (
                <label className="flex flex-col gap-1.5 text-xs font-semibold" style={{ color: t.text }}>
                  Estado del pedido
                  <select
                    value={String(row?.[7] ?? "")}
                    onChange={(e) => setClientOrderStatus(modal.idx!, e.target.value)}
                    className="w-full rounded-lg px-3 py-2 text-sm"
                    style={{ background: t.card, color: t.text, border: `1px solid ${t.border}` }}
                  >
                    {(() => {
                      // Every status is listed; the ones already passed show in grey and can't be chosen (it only
                      // moves forward). Entregado and Cancelado are final.
                      const flow = [...((Number(row?.[6]) || 0) >= APPROVAL_MIN ? ["Por confirmar"] : []), ...ORDER_STEPS]
                      const current = String(row?.[7] ?? "")
                      const at = flow.indexOf(current)
                      const final = ["Entregado", "Cancelado"].includes(current)
                      return [...new Set([current, ...flow, "Cancelado"])].filter(Boolean).map((status) => {
                        // To an address «Entregado» is the courier's (pickup or at the shop: the admin's)
                        const courierOnly = status === "Entregado" && status !== current && isHomeDelivery(row) && !isCourier
                        const passed = status !== current && (final || courierOnly || (status !== "Cancelado" && flow.indexOf(status) < at))
                        return (
                          <option key={status} value={status} disabled={passed} style={passed ? { color: "#9a958c" } : undefined}>
                            {courierOnly ? "Entregado (lo marca el domiciliario)" : status}
                          </option>
                        )
                      })
                    })()}
                  </select>
                </label>
              )}
                </div>
                <p className="mt-1.5 text-[11px]" style={{ color: t.muted }}>
                  {String(row?.[8]) === "Pagado"
                    ? "Pagado: la venta ya quedó registrada."
                    : collectedAtDoor(row) && !canCollectAtDoor
                      ? "Se paga al recibirlo: el domiciliario o el administrador lo deja «Pagado»; «Entregado», el domiciliario."
                      : isHomeDelivery(row) && !isCourier && String(row?.[7]) !== "Entregado"
                        ? "Es a domicilio: lo marca «Entregado» el domiciliario cuando se lo entrega al cliente."
                      : "Los estados solo avanzan; al pasar el pago a «Pagado» se crea la venta."}
                  {" "}Su orden de producción y su venta van en el mismo estado{loadOrders().some((order) => order.id === row?.[0]) ? ", y el cliente lo ve en su pedido" : ""}.
                </p>
                <div className="mt-2.5 flex flex-col gap-2 empty:hidden">
              {/* The courier hands it over and gets paid (same route as the mobile app) */}
              {row && isCourier && isHomeDelivery(row) && String(row[7]) === "En camino" && (() => {
                const due = amountDue(row)
                return (
                  <div className="rounded-xl px-3 py-2.5" style={{ background: t.cardAlt, border: `1px solid ${t.border}` }}>
                    <div className="text-xs font-bold" style={{ color: t.text }}>Entrega del domiciliario</div>
                    {due > 0 ? (
                      <label className="mt-1.5 flex flex-col gap-1 text-[11px] font-semibold" style={{ color: t.muted }}>
                        Efectivo recibido (debe {fmt(due)})
                        <span className="flex items-center gap-2 rounded-lg px-3 py-1.5" style={{ background: t.input, border: `1.5px solid ${t.inputB}` }}>
                          <span>$</span>
                          <input
                            type="text"
                            inputMode="numeric"
                            aria-label="Efectivo recibido"
                            value={(courierCash || String(due)) ? Number(courierCash || due).toLocaleString("es-CO") : ""}
                            onChange={(event) => setCourierCash(event.target.value.replace(/\D/g, ""))}
                            className="w-full bg-transparent text-sm font-semibold tabular-nums outline-none"
                            style={{ color: t.text }}
                          />
                        </span>
                      </label>
                    ) : (
                      <p className="mt-1 text-[11px]" style={{ color: t.muted }}>Ya está pagado: solo falta entregarlo.</p>
                    )}
                    <button
                      type="button"
                      disabled={due > 0 && Number(courierCash || due) < due}
                      onClick={() => deliverOrder(modal.idx!)}
                      className="mt-2 w-full cursor-pointer rounded-xl py-2.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40"
                      style={{ background: "var(--brand-gold-gradient)", color: "var(--brand-gold-ink)" }}
                    >
                      {due > 0 ? `Confirmar entrega y cobro de ${fmt(Number(courierCash || due))}` : "Confirmar entrega"}
                    </button>
                  </div>
                )
              })()}
              {row && !isCourier && collectedAtDoor(row) && !["Pagado", "Rechazado"].includes(String(row[8])) && !["Cancelado", "Entregado"].includes(String(row[7])) && (
                <button
                  type="button"
                  onClick={() => markPaidAtShop(modal.idx!)}
                  className="w-full cursor-pointer rounded-xl py-2 text-xs font-bold"
                  style={{ background: `${C.mustard}14`, color: C.mustard }}
                >
                  El cliente pagó en el local
                </button>
              )}
              {loadOrders().some((order) => order.id === row?.[0]) && ORDER_TO_PRODUCTION[String(row?.[7])] && (
                <button
                  type="button"
                  onClick={() => setClientOrderStatus(modal.idx!, String(row?.[7]))}
                  className="w-full cursor-pointer rounded-xl py-2 text-xs font-bold"
                  style={{ background: `${C.mustard}14`, color: C.mustard }}
                >
                  Sincronizar producción con «{String(row?.[7])}»
                </button>
              )}
              {String(row?.[8]) === "Rechazado" && (
                <p className="rounded-xl px-3 py-2.5 text-xs" style={{ background: `${C.red}10`, color: C.red }}>
                  Comprobante rechazado: {String(row?.[11] || "Sin motivo registrado.")}
                </p>
              )}
              {(isTransferPaymentMethod(String(row?.[4] ?? "")) || proofOf(modal.idx!)) &&
              String(row?.[8]) === "Pendiente de verificación" ? (
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentRejectionTarget(modal.idx!)
                      setPaymentRejectionReason("")
                      setPaymentRejectionError("")
                    }}
                    className="flex-1 cursor-pointer rounded-xl py-2.5 text-sm font-bold"
                    style={{ background: `${C.red}12`, color: C.red }}
                  >
                    Rechazar comprobante
                  </button>
                  <button
                    type="button"
                    disabled={!proofOf(modal.idx!)}
                    onClick={() => approveOrderForProduction(modal.idx!)}
                    className="flex-1 cursor-pointer rounded-xl py-2.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40"
                    style={{ background: "var(--brand-gold-gradient)", color: "var(--brand-gold-ink)" }}
                  >
                    Aprobar comprobante y enviar a producción
                  </button>
                </div>
              ) : String(row?.[9]) === "Autorizada" ? (
                <p className="text-center text-sm font-semibold" style={{ color: "#2E7D60" }}>
                  Pago aprobado y producción autorizada.
                </p>
              ) : String(row?.[9]) === "Enviada a producción" ? (
                <p className="text-center text-sm font-semibold" style={{ color: "#2E7D60" }}>
                  Ya se envió a producción.
                </p>
              ) : String(row?.[8]) !== "Rechazado" && (
                <button
                  type="button"
                  disabled={
                    (String(row?.[5]) !== "Contraentrega" &&
                      (String(row?.[8]) !== "Pagado" || !proofOf(modal.idx!))) ||
                    ["Autorizada", "Enviada a producción"].includes(String(row?.[9]))
                  }
                  onClick={() => approveOrderForProduction(modal.idx!)}
                  className="w-full cursor-pointer rounded-xl py-2.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40"
                  style={{ background: "var(--brand-gold-gradient)", color: "var(--brand-gold-ink)" }}
                >
                  Confirmar pedido y enviar a producción
                </button>
              )}
                </div>
              </div>
              {/* Production order, specifications and history beside the products: the left column stays short */}
                    {(comment || productionOrders.length > 0) && (
                      <div className="grid gap-3">
                        {comment && (
                          <div className={`rounded-2xl px-4 py-3 `} style={{ border: `1px solid ${t.border}` }}>
                            {title("Especificaciones")}
                            <p className="whitespace-pre-line text-sm [overflow-wrap:anywhere]" style={{ color: t.text }}>{comment}</p>
                          </div>
                        )}
                        {productionOrders.length > 0 && (
                          <div className={`rounded-2xl px-4 py-3 `} style={{ border: `1px solid ${t.border}` }}>
                            {title("Orden de producción")}
                            {productionOrders.map((order) => (
                              <div key={String(order[0])} className="flex items-center justify-between gap-2 text-sm">
                                <span style={{ color: t.text }}>{String(order[0])}</span>
                                {badge(String(order[8] || "Recibido"), ["En camino", "Entregado"].includes(String(order[8])), String(order[8]) === "Producto no conforme")}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                    {history.length > 0 && (
                      <div className="rounded-2xl px-4 py-3 " style={{ border: `1px solid ${t.border}` }}>
                        {title("Historial")}
                        <ol className="relative ml-1.5 border-l pl-4" style={{ borderColor: t.border }}>
                          {[...history].reverse().map((entry, i) => (
                            <li key={`${entry.fecha}-${i}`} className="relative pb-1.5 last:pb-0">
                              <span
                                aria-hidden="true"
                                className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full"
                                style={{ background: i === 0 ? C.mustard : t.border, boxShadow: `0 0 0 3px ${t.card}` }}
                              />
                              <div className="flex flex-wrap items-baseline gap-x-2 text-sm">
                                <span className="font-semibold" style={{ color: t.text }}>{entry.estado}</span>
                                <span className="text-xs" style={{ color: t.muted }}>
                                {new Date(entry.fecha).toLocaleString("es-CO", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                                {entry.usuario ? ` · ${entry.usuario}` : ""}
                                </span>
                              </div>
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}
              </div>
                  </>
                )
              })()}
            </div>
          )}
          {isView && isSales && row && (() => {
            const info = (label: string, value: string) => (
              <div className="min-w-0 rounded-xl px-3 py-2.5" style={{ background: t.cardAlt }}>
                <div className="text-[11px]" style={{ color: t.muted }}>{label}</div>
                <div className="break-words text-sm" style={{ color: t.text }}>{value || "—"}</div>
              </div>
            )
            const title = (text: string) => (
              <h4 className="mb-2 text-[10px] font-bold uppercase tracking-wider" style={{ color: C.mustard, fontFamily: "League Spartan, sans-serif" }}>{text}</h4>
            )
            const groups = saleOrderLines
              .filter((line) => !line.parentId)
              .map((line) => [line, ...saleOrderLines.filter((child) => child.parentId === line.id)])
            const date = new Date(`${String(row[3] ?? "").slice(0, 10)}T00:00:00`)
            const dateText = Number.isNaN(date.getTime())
              ? String(row[3] ?? "—")
              : formatDateLabel(String(row[3]).slice(0, 10))
            const proof = saleOrderIndex >= 0 ? proofOf(saleOrderIndex) : ""
            return (
              <div className="grid min-w-0 gap-3 sm:col-span-2 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                <div className="flex flex-wrap items-center gap-3 rounded-2xl px-4 py-3 md:col-span-2" style={{ background: t.cardAlt }}>
                  <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl" style={{ background: `${C.mustard}14`, color: C.mustard }}>
                    {Ico.cash}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] uppercase tracking-wider" style={{ color: t.muted }}>{String(row[0])}</div>
                    <div className="break-words text-base font-semibold" style={{ color: t.text }}>{String(row[2] || "Sin cliente")}</div>
                    <div className="text-xs" style={{ color: t.muted }}>{dateText}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px]" style={{ color: t.muted }}>Total</div>
                    <div className="text-xl font-semibold" style={{ color: C.mustard }}>{fmt(Number(row[7]) || 0)}</div>
                  </div>
                </div>
                <div className="md:col-start-2">{paymentSummary(rows.pedidos?.find((order) => String(order[0]) === String(row[9])), row)}</div>
                {/* Products on the left from the top; payment, sale data, order and proof stack on the right */}
                <div className="self-start rounded-2xl px-4 py-3 md:col-start-1 md:row-span-4 md:row-start-2" style={{ border: `1px solid ${t.border}` }}>
                  {title(`Productos (${groups.length})`)}
                  {groups.length ? (
                    groups.map((group) => {
                      const [main, ...extras] = group
                      const open = orderDetailOpen.includes(main.id)
                      return (
                        <div key={main.id} className="border-b py-1.5 last:border-b-0" style={{ borderColor: t.border }}>
                          <div className="flex items-center justify-between gap-3 text-sm">
                            <span className="min-w-0">
                              <span className="block break-words" style={{ color: t.text }}>
                                {main.product}<span style={{ color: t.muted }}> ×{main.quantity}</span>
                              </span>
                              <span className="block text-[11px]" style={{ color: t.muted }}>{fmt(main.unitPrice)} c/u</span>
                            </span>
                            <span className="flex flex-shrink-0 items-center gap-2">
                              {extras.length > 0 && (
                                <button
                                  type="button"
                                  aria-expanded={open}
                                  onClick={() =>
                                    setOrderDetailOpen((current) => (open ? current.filter((id) => id !== main.id) : [...current, main.id]))
                                  }
                                  className="cursor-pointer rounded-full px-2 py-0.5 text-[11px] font-semibold"
                                  style={{ background: `${C.mustard}14`, color: C.mustard }}
                                >
                                  {open ? "− Menos detalles" : `+ Más detalles (${extras.length})`}
                                </button>
                              )}
                              <span style={{ color: t.text }}>{fmt(main.quantity * main.unitPrice)}</span>
                            </span>
                          </div>
                          {open &&
                            extras.map((line) => (
                              <div key={line.id} className="flex items-baseline justify-between gap-3 py-0.5 pl-4 text-sm">
                                <span className="min-w-0 break-words" style={{ color: t.muted }}>+ {line.product} ×{line.quantity}</span>
                                <span className="flex-shrink-0" style={{ color: t.muted }}>{fmt(line.quantity * line.unitPrice)}</span>
                              </div>
                            ))}
                        </div>
                      )
                    })
                  ) : (
                    <p className="text-sm" style={{ color: t.muted }}>No hay detalle de productos disponible.</p>
                  )}
                  <div className="mt-2 flex items-center justify-between border-t pt-2.5" style={{ borderColor: t.border }}>
                    <span className="text-sm" style={{ color: t.muted }}>Total</span>
                    <span className="text-lg font-semibold" style={{ color: C.mustard }}>{fmt(Number(row[7]) || 0)}</span>
                  </div>
                </div>
                <div className="flex flex-col gap-3 self-start">
                  <div className="rounded-2xl px-4 py-3" style={{ border: `1px solid ${t.border}` }}>
                    {title("Datos de la venta")}
                    <dl className="flex flex-col gap-2 text-sm">
                      {([
                        ["Vendedor", String(row[1] || "—")],
                        ["Tipo de venta", saleTypeOf(row[4]) || "—"],
                        ["Método de pago", String(row[5] || "—")],
                      ] as const).map(([label, value]) => (
                        <div key={label} className="flex items-baseline justify-between gap-3">
                          <dt style={{ color: t.muted }}>{label}</dt>
                          <dd className="min-w-0 break-words text-right" style={{ color: t.text }}>{value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                  {String(row[9] ?? "").trim() && String(row[9]) !== "Sin pedido" ? (
                    <div className="flex items-center justify-between gap-3 rounded-2xl px-4 py-3" style={{ border: `1px solid ${t.border}` }}>
                      <div className="min-w-0">
                        <div className="text-[11px]" style={{ color: t.muted }}>Pedido asociado</div>
                        <div className="text-sm font-semibold" style={{ color: t.text }}>{String(row[9])}</div>
                      </div>
                      {(() => {
                        // Live: the order's current status (the saved one if the order is gone)
                        const status = String((rows.pedidos || []).find((p) => String(p[0]) === String(row[9]))?.[7] ?? row[10] ?? "").trim()
                        return status ? (
                          <span
                            className="rounded-full px-2.5 py-1 text-[10px] font-semibold"
                            style={status === "Entregado" ? { background: "rgba(46,125,96,0.12)", color: "#2E7D60" } : { background: `${C.mustard}16`, color: C.mustard }}
                          >
                            {status}
                          </span>
                        ) : null
                      })()}
                    </div>
                  ) : (
                    <div className="rounded-2xl px-4 py-3 text-sm" style={{ background: t.cardAlt, color: t.muted }}>Venta directa, sin pedido asociado.</div>
                  )}
                </div>
                {proof && (
                  <div className="rounded-2xl px-4 py-3" style={{ border: `1px solid ${t.border}` }}>
                    {title("Comprobante de pago")}
                    <ProofImage src={proof} alt="Comprobante de pago" className="max-h-72 w-full rounded-lg object-contain" zoomClassName={PROOF_ZOOM} />
                  </div>
                )}
              </div>
            )
          })()}
          {/* Roles permissions matrix */}
          {isRoles && !isView && (
            <div className="sm:col-span-2">
              <RolesPermMatrix
                roleName={isAdminRoleRow ? String(row?.[0]) : formData["0"] || ""}
                // A new role keeps its checks under a fixed draft key, so typing the name never loses them
                permissionKey={modal.mode === "edit" && row ? String(row[0] ?? "") : "__nuevo_rol__"}
              />
            </div>
          )}
          {isRoles && isView && row && (
            <RolesPermMatrix roleName={String(row[0])} readOnly={true} />
          )}
        </div>
        {saveError && (
          <p
            role="alert"
            className="mx-5 mt-3 rounded-xl px-3 py-2 text-xs font-semibold"
            style={{ background: `${C.red}14`, color: C.red, border: `1px solid ${C.red}40` }}
          >
            {saveError} Lo que escribiste sigue aquí: corrige y vuelve a guardar.
          </p>
        )}
        <div className={inline ? `sticky bottom-0 z-10 rounded-b-2xl ${isPedido && !isView ? "lg:flex" : ""}` : "contents"} style={inline ? { background: t.card } : undefined}>
        {isPedido && !isView && (() => {
          // Always in sight while picking products: how many and how much so far (and the 50% deposit if it applies)
          const units = pedidoOrderLines.filter((line) => !line.parentId).reduce((sum, line) => sum + line.quantity, 0)
          const total = pedidoOrderLines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0)
          const payment = derivePedidoPayment(String(formData["3"] ?? ""), !!paymentProofDraft, String(formData["2"] ?? ""), total)
          return (
            <div
              role="status"
              aria-live="polite"
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-2.5 lg:flex-1"
              style={{ borderTop: `1px solid ${t.border}`, background: `${C.mustard}10` }}
            >
              <span className="text-sm" style={{ color: t.muted }}>
                {units ? `${units} ${units === 1 ? "producto" : "productos"} en el pedido` : "Aún no hay productos"}
                {payment.modalidad === "Abono 50%" && (
                  <span className="ml-2 font-semibold" style={{ color: C.mustard }}>· abono 50%: {fmt(Math.ceil(total / 2))}</span>
                )}
              </span>
              <span className="text-lg font-bold tabular-nums" style={{ color: t.text }}>
                Total <span style={{ color: C.mustard }}>{fmt(total)}</span>
              </span>
            </div>
          )
        })()}
        <div
          className={`px-5 flex gap-3 ${isUser || isRoles ? "py-3" : "py-4"} ${isPedido && !isView ? "lg:w-[28rem] lg:flex-none" : ""}`}
          style={{ borderTop: `1px solid ${t.border}` }}
        >
          <button
            onClick={requestCloseModal}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold cursor-pointer transition-colors"
            style={{ background: t.input, color: t.muted }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "rgba(182,140,28,0.12)"
              e.currentTarget.style.color = C.mustard
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = t.input
              e.currentTarget.style.color = t.muted
            }}
          >
            {isView ? "Cerrar" : "Cancelar"}
          </button>
          {isSales && modal.mode !== "add" && row && (
            <button
              type="button"
              disabled={!!saleReturnBlock(row)}
              title={saleReturnBlock(row) || "Registrar una devolución de esta venta"}
              onClick={() => {
                const saleCode = String(row[0])
                setSection("devoluciones")
                openAdd("devoluciones")
                setFormData((current) => ({ ...current, "1": saleCode }))
              }}
              className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-semibold hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              style={{ background: `${C.red}12`, color: C.red }}
            >
              {Ico.undo} Registrar devolución
            </button>
          )}
          {/* An order past «Confirmado» (en cocina, en camino, entregado, cancelado) is no longer edited from its detail */}
          {isView && !isProduction && (isPurchaseModule || isProduct) && !isSupplyProductView && !isSales && !isReturns && modal.idx !== null && !anulled[modal.section]?.has(modal.idx) && statusValue !== "Anulado" && modal.section !== "roles" && canDo(modal.section, "EDITAR") && !(modal.section === "perdidas" && isReturnedLoss(row ?? undefined)) && !(modal.section === "pedidos" && !["", "Por confirmar", "Pendiente", "Recibido", "Confirmado"].includes(String(row?.[7] ?? ""))) && (
            <button
              onClick={() => openEdit(modal.section, modal.idx!)}
              className="flex-1 py-2.5 rounded-xl text-sm font-bold cursor-pointer hover:opacity-90"
              style={{ background: "var(--brand-gold-gradient)", color: "var(--brand-gold-ink)" }}
            >
              Editar
            </button>
          )}
          {isView && isPurchase && row && statusValue !== "Anulado" && canDo("perdidas", "CREAR") && (() => {
            // «Enviar a pérdida» from the purchase detail: pick which bought insumo was lost (up to what's left)
            const lostSoFar = (name: string) =>
              (rows.perdidas || [])
                .filter((l) => !isReturnedLoss(l) && isLossOfPurchase(l, row) && String(l[0]) === name)
                .reduce((sum, l) => sum + (parseFloat(String(l[1])) || 0), 0)
            const items = [...new Set(parsePurchaseItems(row[6]).map((i) => i.name))].map((name) => ({
              name,
              left: parsePurchaseItems(row[6]).filter((i) => i.name === name).reduce((sum, i) => sum + Number(i.quantity || 0), 0) - lostSoFar(name),
            }))
            const open = (name: string, max: number) => {
              const now = new Date()
              setLossError("")
              setLossDraft({
                insumo: name,
                unit: String(supplyInfo(name)?.[2] ?? "und"),
                max,
                qty: "",
                motivo: "",
                responsable: user?.name ?? "",
                fecha: [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-"),
                origin: purchaseLabel(row),
                purchaseId: String(row[DB_SYNC.compras.idIndex] ?? ""),
              })
            }
            const style = { background: `${C.red}12`, color: C.red, border: `1.5px solid ${C.red}40` }
            const cls = "flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-bold hover:opacity-90"
            if (items.length === 1)
              return (
                <button type="button" disabled={!(items[0].left > 0)} onClick={() => open(items[0].name, items[0].left)} className={`${cls} disabled:cursor-not-allowed disabled:opacity-40`} style={style}>
                  {Ico.alert} Enviar a pérdida
                </button>
              )
            return (
              // Several insumos: a small list opens above the button
              <details className="relative flex-1">
                <summary className={`${cls} list-none [&::-webkit-details-marker]:hidden`} style={style}>
                  {Ico.alert} Enviar a pérdida
                </summary>
                <div className="absolute bottom-full left-0 right-0 z-20 mb-2 max-h-60 overflow-y-auto rounded-xl py-1 shadow-lg" style={{ background: t.card, border: `1px solid ${t.border}` }}>
                  <p className="px-3 py-1.5 text-[11px] font-semibold" style={{ color: t.muted }}>¿Qué insumo se perdió?</p>
                  {items.map((item) => (
                    <button
                      key={item.name}
                      type="button"
                      disabled={!(item.left > 0)}
                      onClick={(e) => {
                        e.currentTarget.closest("details")?.removeAttribute("open")
                        open(item.name, item.left)
                      }}
                      className="flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-40"
                      style={{ color: t.text }}
                    >
                      <span className="min-w-0 truncate">{item.name}</span>
                      <span className="flex-shrink-0 text-[11px]" style={{ color: t.muted }}>
                        {item.left > 0 ? `quedan ${item.left.toLocaleString("es-CO")} ${String(supplyInfo(item.name)?.[2] ?? "")}` : "ya todo en pérdida"}
                      </span>
                    </button>
                  ))}
                </div>
              </details>
            )
          })()}
          {modal.section === "perdidas" && modal.mode !== "add" && canDo("perdidas", "EDITAR") && String(row?.[5] ?? "").startsWith("Compra a ") && !isReturnedLoss(row ?? undefined) && !isLossPurchaseAnnulled(row ?? undefined) && (
            <button
              type="button"
              onClick={() => {
                setLossReturnError("")
                setLossReturnQty(String(parseFloat(String(row?.[1] ?? "")) || ""))
                setLossReturnReason("")
              }}
              className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-semibold hover:opacity-90"
              style={{ background: `${C.mustard}14`, color: C.mustard, border: `1.5px solid ${C.mustard}40` }}
            >
              {Ico.undo} Devolver a compra
            </button>
          )}
          {!isView && !(isPnc && modal.mode === "add" && !pncManual) && !choosingSupplierType && (
            <button
              onClick={() =>
                // New purchase: summary + confirmation first (if it's incomplete, saveModal shows what's missing)
                isPurchase && modal.mode === "add" && formData["0"] && parsePurchaseItems(formData["6"]).length
                  ? setPurchaseConfirmOpen(true)
                  : saveModal()
              }
              disabled={saving}
              className="admin-save-shine flex-1 py-2.5 rounded-xl text-sm font-bold cursor-pointer hover:opacity-90 disabled:cursor-wait disabled:opacity-70"
              style={{ background: "var(--brand-gold-gradient)", color: "var(--brand-gold-ink)" }}
            >
              {saving ? "Guardando…" : "Guardar"}
            </button>
          )}
        </div>
        </div>
      </div>
      {lossReturnReason !== null && modal.section === "perdidas" && row && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center px-4"
          style={{ background: "rgba(0,0,0,0.6)" }}
          onClick={(e) => {
            e.stopPropagation()
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="loss-return-title"
            className="w-full max-w-md overflow-hidden rounded-2xl"
            style={{ background: t.card, border: `1px solid ${t.border}`, boxShadow: "0 12px 48px rgba(0,0,0,0.22)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-6 pt-6 pb-4" style={{ borderBottom: `1px solid ${t.border}` }}>
              <span
                className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl"
                style={{ background: `${C.mustard}14`, color: C.mustard }}
              >
                {Ico.undo}
              </span>
              <div className="min-w-0">
                <h3 id="loss-return-title" className="text-base font-semibold" style={{ color: t.text, fontFamily: "League Spartan, sans-serif" }}>
                  Devolver a compra
                </h3>
                <p className="text-xs" style={{ color: t.muted }}>
                  Lo que devuelvas vuelve al stock de «{String(row[0])}».
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-3 px-6 py-5">
              <div className="rounded-xl px-4 py-3 text-xs" style={{ background: t.cardAlt, color: t.muted }}>
                {String(row[5])} · pérdida por {String(row[2] || "—").toLowerCase()}
              </div>
              <label className="flex flex-col gap-1.5 text-xs font-medium" style={{ color: t.muted }}>
                Cantidad a devolver
                <div
                  className="flex items-center gap-2 rounded-xl px-3"
                  style={{ background: t.input, border: `1.5px solid ${t.inputB}` }}
                >
                  <input
                    type="text"
                    inputMode="decimal"
                    value={lossReturnQty}
                    onChange={(e) => {
                      setLossReturnQty(e.target.value)
                      setLossReturnError("")
                    }}
                    className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none"
                    style={{ color: t.text }}
                  />
                  <span className="text-xs" style={{ color: t.muted }}>
                    {String(row[1]).split(" ").slice(1).join(" ") || "und"}
                  </span>
                </div>
                <span className="text-[11px] font-normal">
                  Perdido: {String(row[1])}. Si devuelves una parte, la pérdida queda con el resto y se puede seguir editando.
                </span>
              </label>
              <label className="flex flex-col gap-1.5 text-xs font-medium" style={{ color: t.muted }}>
                ¿Por qué se devuelve a la compra?
                <textarea
                    rows={3}
                  value={lossReturnReason}
                  onChange={(e) => {
                    setLossReturnReason(e.target.value)
                    setLossReturnError("")
                  }}
                  placeholder="Ej: el proveedor lo cambió por uno en buen estado"
                  className="resize-none rounded-xl px-3 py-2.5 text-sm outline-none"
                  style={{ background: t.input, border: `1.5px solid ${lossReturnError ? C.red : t.inputB}`, color: t.text }}
                />
              </label>
              {lossReturnError && (
                <p className="rounded-lg px-3 py-2 text-xs font-medium" style={{ background: `${C.red}10`, color: C.red }} role="alert">
                  {lossReturnError}
                </p>
              )}
              <p className="text-[11px]" style={{ color: t.muted }}>
                Si devuelves todo, la pérdida queda como «{RETURNED_LOSS}» y ya no se podrá editar.
              </p>
            </div>
            <div className="flex gap-3 px-6 pt-4 pb-6" style={{ borderTop: `1px solid ${t.border}` }}>
              <button
                type="button"
                disabled={lossReturnSaving}
                onClick={() => setLossReturnReason(null)}
                className="flex-1 cursor-pointer rounded-xl py-3 text-sm font-semibold"
                style={{ background: t.input, color: t.muted }}
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={lossReturnSaving}
                onClick={returnLossToPurchase}
                className="flex-1 cursor-pointer rounded-xl py-3 text-sm font-bold hover:opacity-90 disabled:opacity-60"
                style={{ background: "var(--brand-gold-gradient)", color: "var(--brand-gold-ink)" }}
              >
                {lossReturnSaving ? "Devolviendo..." : "Devolver a compra"}
              </button>
            </div>
          </div>
        </div>
      )}
      {purchaseConfirmOpen && isPurchase && (() => {
        const items = parsePurchaseItems(formData["6"])
        const total = items.reduce((sum, item) => sum + item.total, 0)
        const date = String(formData["1"] ?? "")
        return (
          <div
            className="fixed inset-0 z-[60] flex items-center justify-center px-4 py-6"
            style={{ background: "rgba(0,0,0,0.6)" }}
            onClick={(e) => {
              e.stopPropagation()
              setPurchaseConfirmOpen(false)
            }}
          >
            <div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="purchase-confirm-title"
              className="flex max-h-full w-full max-w-xl flex-col overflow-hidden rounded-2xl"
              style={{ background: t.card, border: `1px solid ${t.border}`, boxShadow: "0 12px 48px rgba(0,0,0,0.22)" }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3 px-6 pt-6 pb-4" style={{ borderBottom: `1px solid ${t.border}` }}>
                <span
                  className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl"
                  style={{ background: `${C.mustard}14`, color: C.mustard }}
                >
                  {Ico.cart}
                </span>
                <div className="min-w-0">
                  <h3 id="purchase-confirm-title" className="text-lg font-semibold" style={{ color: t.text, fontFamily: "League Spartan, sans-serif" }}>
                    Resumen de la compra
                  </h3>
                  <p className="truncate text-sm" style={{ color: t.muted }}>
                    {String(formData["0"] || "—")}
                    {date && ` · ${formatViewValue(cfg.fields[1], date)}`}
                  </p>
                </div>
              </div>
              <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-6 py-5" style={{ scrollbarWidth: "thin" }}>
                <div className="flex items-center justify-between text-[11px] uppercase tracking-wider" style={{ color: t.muted }}>
                  <span>{items.length} {items.length === 1 ? "insumo" : "insumos"}</span>
                  <span>Total</span>
                </div>
                <div className="-mt-2 flex flex-col gap-2">
                  {items.map((item, index) => (
                    <div
                      key={`${item.name}-${index}`}
                      className="flex items-center gap-3 rounded-xl px-4 py-3"
                      style={{ background: t.cardAlt }}
                    >
                      <span
                        className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-xs font-semibold"
                        style={{ background: `${C.mustard}18`, color: C.mustard }}
                      >
                        {index + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block break-words text-sm" style={{ color: t.text }}>{item.name}</span>
                        <span className="block text-xs" style={{ color: t.muted }}>
                          {Number(item.quantity).toLocaleString("es-CO")} {String(supplyInfo(item.name)?.[2] ?? "und")} ×{" "}
                          {fmt(Number(item.unitPrice || 0))}
                        </span>
                      </span>
                      <span className="flex-shrink-0 text-sm" style={{ color: t.text }}>{fmt(item.total)}</span>
                    </div>
                  ))}
                </div>
                <div
                  className="flex items-center justify-between rounded-xl px-4 py-3.5"
                  style={{ background: `${C.mustard}12`, border: `1px solid ${C.mustard}35` }}
                >
                  <span className="text-sm" style={{ color: t.text }}>Total de la compra</span>
                  <span className="text-xl font-semibold" style={{ color: C.mustard }}>{fmt(total)}</span>
                </div>
              </div>
              <div className="px-6 pt-4 pb-6" style={{ borderTop: `1px solid ${t.border}` }}>
                <p className="text-center text-sm" style={{ color: t.text }}>
                  ¿Estás seguro de que no vas a agregar más insumos?
                </p>
                <p className="mt-1 mb-4 text-center text-xs" style={{ color: t.muted }}>
                  Se sumará al stock y después no podrás cambiar la cantidad ni el precio.
                </p>
                <div className="flex gap-3">
                  <button
                    type="button"
                    autoFocus
                    onClick={() => setPurchaseConfirmOpen(false)}
                    className="flex-1 cursor-pointer rounded-xl py-3 text-sm font-semibold"
                    style={{ background: t.input, color: t.muted }}
                  >
                    Agregar más
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => {
                      setPurchaseConfirmOpen(false)
                      saveModal()
                    }}
                    className="flex-1 cursor-pointer rounded-xl py-3 text-sm font-bold hover:opacity-90"
                    style={{ background: "var(--brand-gold-gradient)", color: "var(--brand-gold-ink)" }}
                  >
                    Sí, registrar compra
                  </button>
                </div>
              </div>
            </div>
          </div>
        )
      })()}
      {technicalSheetOpen && isProduct && !isView && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center px-4 py-6"
          style={{ background: "rgba(0,0,0,0.55)" }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-tech-sheet-title"
            className="flex w-full max-w-2xl flex-col overflow-hidden rounded-2xl"
            style={{ background: t.card, border: `1px solid ${t.border}`, maxHeight: "90vh" }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: `1px solid ${t.border}` }}>
              <div>
                <h3 id="product-tech-sheet-title" className="font-semibold" style={{ color: t.text }}>Ficha técnica del producto</h3>
                <p className="mt-1 text-xs" style={{ color: t.muted }}>{formData["0"] || "Producto"} · versión {formData["6"] || getAutoTechVersion(rows.producto || [])}</p>
              </div>
              <button type="button" onClick={() => setTechnicalSheetOpen(false)} className="flex h-8 w-8 items-center justify-center rounded-xl cursor-pointer" style={{ background: t.input, color: t.muted }} aria-label="Cerrar ficha técnica">{Ico.x}</button>
            </div>
            <div className="flex flex-col gap-4 overflow-y-auto px-5 py-4" style={{ scrollbarWidth: "thin" }}>
              {(() => {
                const controlSt = { background: t.input, border: `1px solid ${t.inputB}`, color: t.text }
                const supplyOf = (name: string) => rows.insumos?.find((item) => item[0] === name)
                const costOf = (ingredient: TechnicalIngredient) => {
                  const supply = supplyOf(ingredient.name)
                  const cost = convertQty(ingredient.quantity, ingredient.unit, String(supply?.[2] ?? ingredient.unit), packOf(supply)) * Number(supply?.[3] || 0)
                  return Number.isFinite(cost) ? cost : 0
                }
                const pickedSupply = supplyOf(technicalIngredientSelect)
                const pickedUnit = technicalIngredientUnit || String(pickedSupply?.[2] ?? "")
                const draftQty = Number(technicalIngredientQuantity)
                const draftCost = pickedSupply && draftQty > 0
                  ? costOf({ name: technicalIngredientSelect, quantity: draftQty, unit: pickedUnit })
                  : 0
                const updateIngredient = (index: number, patch: Partial<TechnicalIngredient>) =>
                  setTechnicalIngredients((current) => current.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)))
                const addStep = () => {
                  const step = technicalStepDraft.trim()
                  if (!step) return
                  setTechnicalSteps((current) => [...current, step])
                  setTechnicalStepDraft("")
                }
                const saveStepEdit = () => {
                  if (!technicalStepEdit) return
                  const text = technicalStepEdit.text.trim()
                  if (!text) return
                  setTechnicalSteps((current) => current.map((step, i) => (i === technicalStepEdit.index ? text : step)))
                  setTechnicalStepEdit(null)
                }
                const totalCost = technicalIngredients.reduce((sum, ingredient) => sum + costOf(ingredient), 0)
                return (
                  <>
                    <section className="flex flex-col gap-3">
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: t.text, fontFamily: "League Spartan, sans-serif" }}>
                          Insumos
                        </h4>
                        <p className="text-[11px]" style={{ color: t.muted }}>
                          Lo que lleva una unidad del producto. Puedes usar otra unidad del mismo tipo (por ejemplo ml para un insumo en litros).
                        </p>
                      </div>
                      <div className="grid items-end gap-2 rounded-xl p-3 sm:grid-cols-[minmax(0,1fr)_5.5rem_5rem_auto]" style={{ background: t.cardAlt }}>
                        {(() => {
                          const query = normalizeName(technicalIngredientSearch ?? "")
                          const options = getAvailableInsumos()
                            .filter((name) => !technicalIngredients.some((item) => item.name === name))
                            .filter((name) => {
                              const supply = supplyOf(name)
                              return !query || normalizeName(name).includes(query) || normalizeName(String(supply?.[1] ?? "")).includes(query)
                            })
                            .sort((x, y) => x.localeCompare(y))
                          const pick = (name: string) => {
                            setTechnicalIngredientSelect(name)
                            setTechnicalIngredientUnit("")
                            setTechnicalIngredientSearch(null)
                            setTechnicalSheetError("")
                          }
                          const open = technicalIngredientSearch !== null
                          return (
                            <div className="relative flex min-w-0 flex-col gap-1 text-[11px]" style={{ color: t.muted }}>
                              <label htmlFor="tech-supply-search">Insumo</label>
                              <div className="search-control flex items-center gap-2 rounded-full px-2.5" style={controlSt}>
                                <span className="flex-shrink-0" style={{ color: t.muted }}>{Ico.search}</span>
                                <input
                                  id="tech-supply-search"
                                  role="combobox"
                                  aria-expanded={open}
                                  aria-controls="tech-supply-list"
                                  autoComplete="off"
                                  value={open ? technicalIngredientSearch : technicalIngredientSelect}
                                  placeholder="Busca un insumo..."
                                  onFocus={() => setTechnicalIngredientSearch("")}
                                  onChange={(event) => setTechnicalIngredientSearch(event.target.value)}
                                  onBlur={() => setTimeout(() => setTechnicalIngredientSearch(null), 150)}
                                  onKeyDown={(event) => {
                                    if (event.key === "Enter" && options.length) {
                                      event.preventDefault()
                                      pick(options[0])
                                    }
                                    if (event.key === "Escape") setTechnicalIngredientSearch(null)
                                  }}
                                  className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none"
                                  style={{ color: t.text }}
                                />
                                {(open ? technicalIngredientSearch : technicalIngredientSelect) && (
                                  <button
                                    type="button"
                                    className="search-clear"
                                    aria-label="Limpiar búsqueda de insumos"
                                    onMouseDown={(event) => event.preventDefault()}
                                    onClick={() => {
                                      setTechnicalIngredientSearch(null)
                                      setTechnicalIngredientSelect("")
                                    }}
                                  >
                                    ×
                                  </button>
                                )}
                              </div>
                              {open && (
                                <div
                                  id="tech-supply-list"
                                  role="listbox"
                                  className="absolute top-full right-0 left-0 z-20 mt-1 max-h-56 overflow-y-auto rounded-xl p-1 shadow-xl"
                                  style={{ background: t.card, border: `1px solid ${t.border}`, scrollbarWidth: "thin" }}
                                >
                                  {options.length ? (
                                    options.map((name) => {
                                      const supply = supplyOf(name)
                                      return (
                                        <button
                                          key={name}
                                          type="button"
                                          role="option"
                                          aria-selected={technicalIngredientSelect === name}
                                          // mousedown runs before the input blur closes the list
                                          onMouseDown={(event) => {
                                            event.preventDefault()
                                            pick(name)
                                          }}
                                          className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left hover:opacity-80"
                                          style={{ background: technicalIngredientSelect === name ? `${C.mustard}14` : "transparent" }}
                                        >
                                          <span className="min-w-0">
                                            <span className="block truncate text-sm" style={{ color: t.text }}>{name}</span>
                                            <span className="block text-[10px]" style={{ color: t.muted }}>{String(supply?.[1] || "Sin categoría")}</span>
                                          </span>
                                          <span className="flex-shrink-0 text-[11px]" style={{ color: t.muted }}>
                                            {fmt(Number(supply?.[3] || 0))} / {String(supply?.[2] ?? "und")}
                                          </span>
                                        </button>
                                      )
                                    })
                                  ) : (
                                    <p className="px-2.5 py-3 text-center text-xs" style={{ color: t.muted }}>
                                      No hay insumos que coincidan.
                                    </p>
                                  )}
                                </div>
                              )}
                            </div>
                          )
                        })()}
                        <label className="flex min-w-0 flex-col gap-1 text-[11px]" style={{ color: t.muted }}>
                          Cantidad
                          <input
                            aria-label="Cantidad del insumo"
                            type="number"
                            min="0.001"
                            step="any"
                            value={technicalIngredientQuantity}
                            onKeyDown={(event) => ["-", "+", "e", "E"].includes(event.key) && event.preventDefault()}
                            onChange={(event) => setTechnicalIngredientQuantity(event.target.value)}
                            className="w-full rounded-lg px-3 py-2 text-sm outline-none"
                            style={controlSt}
                          />
                        </label>
                        <label className="flex min-w-0 flex-col gap-1 text-[11px]" style={{ color: t.muted }}>
                          Unidad
                          <select
                            value={pickedUnit}
                            disabled={!pickedSupply}
                            onChange={(event) => setTechnicalIngredientUnit(event.target.value)}
                            className="w-full cursor-pointer rounded-lg px-2 py-2 text-sm outline-none disabled:cursor-default disabled:opacity-60"
                            style={controlSt}
                          >
                            {pickedSupply ? convertibleUnits(String(pickedSupply[2] ?? ""), packOf(pickedSupply)).map((unit) => (
                              <option key={unit} value={unit}>{unit}</option>
                            )) : <option value="">—</option>}
                          </select>
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            if (!pickedSupply || !(draftQty > 0)) {
                              setTechnicalSheetError("Selecciona un insumo y escribe una cantidad mayor que cero.")
                              return
                            }
                            setTechnicalIngredients((current) => [...current, { name: technicalIngredientSelect, quantity: draftQty, unit: pickedUnit }])
                            setTechnicalIngredientSelect("")
                            setTechnicalIngredientUnit("")
                            setTechnicalIngredientSearch(null)
                            setTechnicalIngredientQuantity("1")
                            setTechnicalSheetError("")
                          }}
                          className="flex cursor-pointer items-center justify-center gap-1 rounded-lg px-3 py-2 text-xs font-bold"
                          style={{ background: "var(--brand-gold-gradient)", color: "var(--brand-gold-ink)" }}
                        >
                          {Ico.plus} Agregar
                        </button>
                        {pickedSupply && (
                          <span className="text-[11px] sm:col-span-4" style={{ color: t.muted }}>
                            Precio: {fmt(Number(pickedSupply[3] || 0))} por {String(pickedSupply[2] ?? "und")}
                            {draftQty > 0 && <> · {draftQty.toLocaleString("es-CO")} {pickedUnit} = <span style={{ color: C.mustard }}>{fmt(Math.round(draftCost))}</span></>}
                          </span>
                        )}
                      </div>
                      {technicalIngredients.length ? (
                        <div className="overflow-hidden rounded-xl" style={{ border: `1px solid ${t.border}` }}>
                          {technicalIngredients.map((ingredient, index) => {
                            const supply = supplyOf(ingredient.name)
                            return (
                              <div
                                key={`${ingredient.name}-${index}`}
                                className="grid grid-cols-[minmax(0,1fr)_4.5rem_4.5rem_5rem_auto] items-center gap-2 border-b px-3 py-2 last:border-b-0"
                                style={{ borderColor: t.border }}
                              >
                                <span className="min-w-0">
                                  <span className="block truncate text-sm" style={{ color: t.text }}>{ingredient.name}</span>
                                  <span className="block text-[10px]" style={{ color: t.muted }}>
                                    {fmt(Number(supply?.[3] || 0))} / {String(supply?.[2] ?? ingredient.unit)}
                                  </span>
                                </span>
                                <input
                                  aria-label={`Cantidad de ${ingredient.name}`}
                                  type="number"
                                  min="0.001"
                                  step="any"
                                  value={ingredient.quantity}
                                  onKeyDown={(event) => ["-", "+", "e", "E"].includes(event.key) && event.preventDefault()}
                                  onChange={(event) => updateIngredient(index, { quantity: Number(event.target.value) })}
                                  className="w-full rounded-lg px-2 py-1.5 text-sm outline-none"
                                  style={{ ...controlSt, ...(ingredient.quantity > 0 ? {} : { border: `1.5px solid ${C.red}` }) }}
                                />
                                <select
                                  aria-label={`Unidad de ${ingredient.name}`}
                                  value={ingredient.unit}
                                  onChange={(event) => updateIngredient(index, { unit: event.target.value })}
                                  className="w-full cursor-pointer rounded-lg px-1.5 py-1.5 text-sm outline-none"
                                  style={controlSt}
                                >
                                  {convertibleUnits(String(supply?.[2] ?? ingredient.unit), packOf(supply)).map((unit) => (
                                    <option key={unit} value={unit}>{unit}</option>
                                  ))}
                                </select>
                                <span className="text-right text-sm" style={{ color: t.text }}>{fmt(Math.round(costOf(ingredient)))}</span>
                                <button
                                  type="button"
                                  onClick={() => setTechnicalIngredients((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg"
                                  style={{ background: `${C.red}10`, color: C.red }}
                                  aria-label={`Quitar ${ingredient.name}`}
                                >
                                  {Ico.x}
                                </button>
                              </div>
                            )
                          })}
                          <div className="flex items-center justify-between px-3 py-2.5 text-sm" style={{ background: `${C.mustard}0d` }}>
                            <span style={{ color: t.muted }}>Costo de los insumos por unidad</span>
                            <span className="font-semibold" style={{ color: C.mustard }}>{fmt(Math.round(totalCost))}</span>
                          </div>
                        </div>
                      ) : null}
                      {technicalIngredients.length > 0 ? (
                        renderProfit(Number(formData["2"] || 0), totalCost)
                      ) : (
                        <div className="rounded-xl px-3 py-4 text-center text-xs" style={{ background: t.input, color: t.muted }}>
                          Todavía no hay insumos en esta ficha.
                        </div>
                      )}
                    </section>
                    <section className="flex flex-col gap-3 border-t pt-4" style={{ borderColor: t.border }}>
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: t.text, fontFamily: "League Spartan, sans-serif" }}>
                          Cómo se prepara
                        </h4>
                        <p className="text-[11px]" style={{ color: t.muted }}>Pasos en orden, del primero al último.</p>
                      </div>
                      {technicalSteps.length > 0 && (
                        <ol className="flex flex-col gap-1.5">
                          {technicalSteps.map((step, index) => {
                            const editing = technicalStepEdit?.index === index
                            return (
                              <li key={`${index}-${step}`} className="flex items-center gap-2 rounded-lg px-2.5 py-2" style={{ background: t.cardAlt }}>
                                <span
                                  className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-[11px] font-semibold"
                                  style={{ background: `${C.mustard}18`, color: C.mustard }}
                                >
                                  {index + 1}
                                </span>
                                {editing ? (
                                  <>
                                    <input
                                      autoFocus
                                      aria-label={`Editar paso ${index + 1}`}
                                      value={technicalStepEdit.text}
                                      onChange={(event) => setTechnicalStepEdit({ index, text: event.target.value })}
                                      onKeyDown={(event) => {
                                        if (event.key === "Enter") {
                                          event.preventDefault()
                                          saveStepEdit()
                                        }
                                        if (event.key === "Escape") setTechnicalStepEdit(null)
                                      }}
                                      className="min-w-0 flex-1 rounded-lg px-2.5 py-1.5 text-sm outline-none"
                                      style={controlSt}
                                    />
                                    <button
                                      type="button"
                                      title="Guardar paso"
                                      aria-label={`Guardar paso ${index + 1}`}
                                      disabled={!technicalStepEdit.text.trim()}
                                      onClick={saveStepEdit}
                                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md disabled:opacity-40"
                                      style={{ color: "#2E7D60", background: "rgba(46,125,96,0.12)" }}
                                    >
                                      {Ico.check}
                                    </button>
                                    <button
                                      type="button"
                                      title="Cancelar"
                                      aria-label="Cancelar edición"
                                      onClick={() => setTechnicalStepEdit(null)}
                                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md"
                                      style={{ background: t.input, color: t.muted }}
                                    >
                                      {Ico.x}
                                    </button>
                                  </>
                                ) : (
                                  <>
                                    <span className="min-w-0 flex-1 break-words text-sm" style={{ color: t.text }}>{step}</span>
                                    <button
                                      type="button"
                                      title="Editar paso"
                                      aria-label={`Editar paso ${index + 1}`}
                                      onClick={() => setTechnicalStepEdit({ index, text: step })}
                                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md"
                                      style={{ color: C.mustard, background: `${C.mustard}14` }}
                                    >
                                      {Ico.edit}
                                    </button>
                                    <button
                                      type="button"
                                      aria-label={`Mover paso ${index + 1} arriba`}
                                      title="Mover arriba"
                                      disabled={index === 0}
                                      onClick={() => setTechnicalSteps((current) => {
                                        const next = [...current]
                                        ;[next[index - 1], next[index]] = [next[index], next[index - 1]]
                                        return next
                                      })}
                                      className="h-7 w-7 cursor-pointer rounded-md text-sm disabled:cursor-default disabled:opacity-30"
                                      style={{ background: t.input, color: t.text }}
                                    >
                                      ↑
                                    </button>
                                    <button
                                      type="button"
                                      aria-label={`Mover paso ${index + 1} abajo`}
                                      title="Mover abajo"
                                      disabled={index === technicalSteps.length - 1}
                                      onClick={() => setTechnicalSteps((current) => {
                                        const next = [...current]
                                        ;[next[index], next[index + 1]] = [next[index + 1], next[index]]
                                        return next
                                      })}
                                      className="h-7 w-7 cursor-pointer rounded-md text-sm disabled:cursor-default disabled:opacity-30"
                                      style={{ background: t.input, color: t.text }}
                                    >
                                      ↓
                                    </button>
                                    <button
                                      type="button"
                                      aria-label={`Quitar paso ${index + 1}`}
                                      title="Quitar paso"
                                      onClick={() => {
                                        setTechnicalSteps((current) => current.filter((_, stepIndex) => stepIndex !== index))
                                        setTechnicalStepEdit(null)
                                      }}
                                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md"
                                      style={{ background: `${C.red}10`, color: C.red }}
                                    >
                                      {Ico.trash}
                                    </button>
                                  </>
                                )}
                              </li>
                            )
                          })}
                        </ol>
                      )}
                      <div className="flex gap-2">
                        <input
                          type="text"
                          aria-label="Nuevo paso de preparación"
                          placeholder={`Paso ${technicalSteps.length + 1}: escribe una acción...`}
                          value={technicalStepDraft}
                          onChange={(event) => setTechnicalStepDraft(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              event.preventDefault()
                              addStep()
                            }
                          }}
                          className="min-w-0 flex-1 rounded-lg px-3 py-2 text-sm outline-none"
                          style={controlSt}
                        />
                        <button
                          type="button"
                          onClick={addStep}
                          disabled={!technicalStepDraft.trim()}
                          className="flex cursor-pointer items-center gap-1 rounded-lg px-3 py-2 text-xs font-bold disabled:cursor-default disabled:opacity-50"
                          style={{ background: "var(--brand-gold-gradient)", color: "var(--brand-gold-ink)" }}
                        >
                          {Ico.plus} Agregar paso
                        </button>
                      </div>
                    </section>
                  </>
                )
              })()}
              {technicalSheetError && <p className="text-xs font-medium" style={{ color: C.red }} role="alert">{technicalSheetError}</p>}
            </div>
            <div className="flex justify-end gap-2 px-5 py-4" style={{ borderTop: `1px solid ${t.border}` }}>
              <button type="button" onClick={() => setTechnicalSheetOpen(false)} className="rounded-xl px-4 py-2.5 text-sm font-semibold cursor-pointer" style={{ background: t.input, color: t.muted }}>Cancelar</button>
              <button
                type="button"
                onClick={() => {
                  // A step still being edited or typed is kept too
                  const steps = [
                    ...technicalSteps.map((step, index) =>
                      technicalStepEdit?.index === index && technicalStepEdit.text.trim() ? technicalStepEdit.text.trim() : step,
                    ),
                    ...(technicalStepDraft.trim() ? [technicalStepDraft.trim()] : []),
                  ]
                  setTechnicalStepEdit(null)
                  setTechnicalSteps(steps)
                  const recipe = JSON.stringify(technicalIngredients)
                  setFormData((current) => ({
                    ...current,
                    "5": `Ficha técnica - ${current["0"] || "Producto"}`,
                    "7": technicalIngredients.map((ingredient) => ingredient.name).join(", ") || current["7"] || "",
                    "8": JSON.stringify(steps),
                    "9": recipe,
                  }))
                  setTechnicalStepDraft("")
                  setTechnicalSheetOpen(false)
                  setTechnicalSheetError("")
                }}
                className="rounded-xl px-4 py-2.5 text-sm font-bold cursor-pointer"
                style={{ background: "var(--brand-gold-gradient)", color: "var(--brand-gold-ink)" }}
              >
                Guardar ficha
              </button>
            </div>
          </div>
        </div>
      )}
      {isPurchase && lossDraft && (() => {
        const motivos =
          MOD_CFG.perdidas.fields.find((field) => field.key === "2")?.options ?? []
        const updateLoss = (patch: Partial<typeof lossDraft>) => {
          setLossError("")
          setLossDraft((current) => (current ? { ...current, ...patch } : current))
        }
        // The loss can't be dated before its purchase
        const purchaseDate = String(
          (rows.compras || []).find((c) => String(c[DB_SYNC.compras.idIndex] ?? "") === lossDraft.purchaseId)?.[1] ?? "",
        ).slice(0, 10)
        const confirmLoss = () => {
          const qty = toDecimal(lossDraft.qty)
          if (!(qty > 0)) return setLossError("Escribe cuánto se perdió.")
          if (!Number.isInteger(qty)) return setLossError(`Va en números enteros de ${lossDraft.unit}.`)
          if (qty > lossDraft.max)
            return setLossError(
              `No puede ser más de lo comprado: máximo ${lossDraft.max.toLocaleString("es-CO")} ${lossDraft.unit}.`,
            )
          if (!lossDraft.motivo) return setLossError("Selecciona el motivo de la pérdida.")
          // The person sending it to loss is whoever is using this account
          const responsable = (user?.name ?? "").trim()
          if (!responsable) return setLossError("No se pudo identificar tu usuario; vuelve a iniciar sesión.")
          if (!lossDraft.fecha) return setLossError("Selecciona la fecha.")
          if (lossDraft.fecha > getCurrentDateTimeParts().date)
            return setLossError("La fecha de la pérdida no puede ser posterior a hoy.")
          if (purchaseDate && lossDraft.fecha < purchaseDate)
            return setLossError("La fecha de la pérdida no puede ser anterior a la fecha de la compra.")
          const lossRow: Row = [
            lossDraft.insumo,
            `${qty} ${lossDraft.unit}`,
            lossDraft.motivo,
            responsable,
            lossDraft.fecha,
            lossDraft.origin,
            "", "", "", "", // estado, devolución, cantidad devuelta, id (the backend fills them)
            lossDraft.purchaseId,
          ]
          setRows((current) => ({ ...current, perdidas: [lossRow, ...(current.perdidas || [])] }))
          syncRow("perdidas", lossRow, true)
          setPurchaseNotice(
            `Se envió a Pérdida de insumos: ${qty.toLocaleString("es-CO")} ${lossDraft.unit} de «${lossDraft.insumo}» (${lossDraft.motivo}).`,
          )
          setLossDraft(null)
          setLossError("")
        }
        const controlSt = { background: t.input, border: `1.5px solid ${t.inputB}`, color: t.text }
        // Active staff (any role but Cliente); the current value stays even if it isn't one of them
        const staff = (rows.usuarios || [])
          .filter((u) => isStaffRole(u[3]) && isActiveStatus(u[5]) && String(u[0] ?? "").trim())
          .map((u) => ({ name: String(u[0]).trim(), rol: String(u[3]) }))
        if (lossDraft.responsable && !staff.some((p) => p.name === lossDraft.responsable))
          staff.unshift({ name: lossDraft.responsable, rol: "" })
        const fieldLabel = "flex min-w-0 flex-col gap-1.5 text-xs font-medium"
        return (
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center px-4"
            style={{ background: "rgba(0,0,0,0.5)" }}
            onClick={(e) => {
              e.stopPropagation()
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="loss-dialog-title"
              className="w-full max-w-md overflow-hidden rounded-2xl"
              style={{ background: t.card, border: `1px solid ${t.border}`, boxShadow: "0 12px 48px rgba(0,0,0,0.22)" }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3 px-6 pt-6 pb-4" style={{ borderBottom: `1px solid ${t.border}` }}>
                <span
                  className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl"
                  style={{ background: `${C.red}14`, color: C.red }}
                >
                  {Ico.alert}
                </span>
                <div className="min-w-0">
                  <h3 id="loss-dialog-title" className="text-base font-semibold" style={{ color: t.text, fontFamily: "League Spartan, sans-serif" }}>
                    Enviar a pérdida de insumos
                  </h3>
                  <p className="text-xs" style={{ color: t.muted }}>Lo que se pierda se descuenta del stock.</p>
                </div>
              </div>
              <div className="flex flex-col gap-4 px-6 py-5">
                <div className="rounded-xl px-4 py-3" style={{ background: t.cardAlt }}>
                  <div className="text-sm" style={{ color: t.text }}>{lossDraft.insumo}</div>
                  <div className="text-xs" style={{ color: t.muted }}>{lossDraft.origin}</div>
                </div>
                <label className={fieldLabel} style={{ color: t.muted }}>
                  Cantidad perdida
                  <div
                    className="flex items-center gap-2 rounded-xl px-3"
                    style={controlSt}
                  >
                    <input
                      type="text"
                      inputMode="decimal"
                      autoFocus
                      value={lossDraft.qty}
                      onChange={(e) => updateLoss({ qty: e.target.value })}
                      placeholder="0"
                      className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none"
                      style={{ color: t.text }}
                    />
                    <span className="text-xs" style={{ color: t.muted }}>{lossDraft.unit}</span>
                  </div>
                  <span className="text-[11px] font-normal">
                    Máximo {lossDraft.max.toLocaleString("es-CO")} {lossDraft.unit} (lo comprado que aún no se ha perdido)
                  </span>
                </label>
                <label className={fieldLabel} style={{ color: t.muted }}>
                  Motivo
                  <select
                    value={lossDraft.motivo}
                    onChange={(e) => updateLoss({ motivo: e.target.value })}
                    className="cursor-pointer rounded-xl px-3 py-2.5 text-sm outline-none"
                    style={{ ...controlSt, color: lossDraft.motivo ? t.text : t.muted }}
                  >
                    <option value="">Selecciona el motivo...</option>
                    {motivos.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_10rem]">
                  <label className={fieldLabel} style={{ color: t.muted }}>
                    Persona responsable
                    {/* Always the person using this account: it can't be chosen */}
                    <div className="min-w-0 truncate rounded-xl px-3 py-2.5 text-sm" style={{ ...controlSt, background: t.cardAlt }} title="Quien envía la pérdida es quien usa esta cuenta">
                      {user?.name || "—"}
                    </div>
                  </label>
                  <label className={fieldLabel} style={{ color: t.muted }}>
                    Fecha
                    <input
                      type="date"
                      value={lossDraft.fecha}
                      max={getCurrentDateTimeParts().date}
                      min={purchaseDate || undefined}
                      onChange={(e) => {
                        const today = getCurrentDateTimeParts().date
                        const v = e.target.value > today ? today : e.target.value
                        updateLoss({ fecha: purchaseDate && v && v < purchaseDate ? purchaseDate : v })
                      }}
                      className="min-w-0 rounded-xl px-3 py-2.5 text-sm outline-none"
                      style={controlSt}
                    />
                  </label>
                </div>
                {lossError && (
                  <p className="rounded-lg px-3 py-2 text-xs font-medium" style={{ background: `${C.red}10`, color: C.red }} role="alert">
                    {lossError}
                  </p>
                )}
              </div>
              <div className="flex gap-3 px-6 pt-4 pb-6" style={{ borderTop: `1px solid ${t.border}` }}>
                <button
                  type="button"
                  onClick={() => setLossDraft(null)}
                  className="flex-1 cursor-pointer rounded-xl py-3 text-sm font-semibold"
                  style={{ background: t.input, color: t.muted }}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={confirmLoss}
                  className="flex-1 cursor-pointer rounded-xl py-3 text-sm font-bold hover:opacity-90"
                  style={{ background: C.red, color: "#fff" }}
                >
                  Enviar a pérdida
                </button>
              </div>
            </div>
          </div>
        )
      })()}
    </div>
  )
}
