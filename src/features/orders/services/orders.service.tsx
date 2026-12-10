import { neighborhoodNameFromAddress } from "@/data/barrios"
import { allMenuProducts } from "@/features/menu/data/products"
import { orderDbId } from "@/features/orders/utils/orders"
import { api } from "@/shared/services/api"
import type { DbRecord, Order, User } from "@/shared/types"

// A copy of the orders from the backend, in memory (a client tab only holds its own, the admin tab all of them).
// It used to live in sessionStorage: with the proofs' images it filled up (~70 orders) and, as the error was ignored,
// the panel kept showing the old list. Each reload of the page reads them again from the backend.
let orders: Order[] = []
try {
  sessionStorage.removeItem("orders")
} catch {
  // storage blocked: nothing to clean up
}
export const loadOrders = (): Order[] => orders

export const saveOrders = (next: Order[]) => {
  orders = next
}

// A proof from a list comes without its image: «pedido:<id>:<position>[:<hash>]» says where to fetch it (the hash
// makes a new ref when a proof is removed and the others move up)
const REMOTE_PROOF = /^pedido:(\d+):(\d+)(?::[\w-]+)?$/
export const remoteProof = (orderId: string, index: number, hash?: string) =>
  `pedido:${orderDbId(orderId)}:${index}${hash ? `:${hash}` : ""}`
export const isRemoteProof = (src: string) => REMOTE_PROOF.test(src)
const proofImages = new Map<string, Promise<string>>()
// Only an image the browser can open: a bad one (cut off, a PDF) fails here instead of showing a broken icon
const openable = (src: string) => {
  const img = new Image()
  img.src = src
  return img.decode().then(() => src)
}
export const loadProofImage = (ref: string) => {
  const match = REMOTE_PROOF.exec(ref)
  if (!match) return openable(ref)
  let image = proofImages.get(ref)
  if (!image) {
    image = api<{ imagen: string }>(`/pedidos/${match[1]}/comprobantes/${match[2]}`).then((r) => openable(r.imagen))
    // A failed one is asked again next time
    image.catch(() => proofImages.delete(ref))
    proofImages.set(ref, image)
  }
  return image
}
type Proof = NonNullable<Order["proofs"]>[number]
// The image of a proof: already here (one order) or where to fetch it (lists)
export const proofSrc = (order: Order, proof: Proof, position: number) => proof.image || remoteProof(order.id, proof.index ?? position, proof.hash)
// The latest proof sent: the one the panel validates
export const latestProofSrc = (order?: Order) => {
  if (!order) return ""
  const last = order.proofs?.at(-1)
  return order.voucher || (last ? proofSrc(order, last, (order.proofs?.length ?? 1) - 1) : order.hasVoucher ? remoteProof(order.id, 0) : "")
}

export const orderFromDb = (p: DbRecord): Order => ({
  // Same format as the panel's orders (PED-0005): one numbering for every order
  id: `PED-${String(p.id_pedido).padStart(4, "0")}`,
  email: p.correo,
  cliente: p.cliente,
  date: new Date(p.creado_en).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" }),
  createdAt: new Date(p.creado_en).toISOString(),
  nombre: p.destinatario?.nombre || p.nombre_contacto || p.cliente,
  telefono: p.destinatario?.telefono || p.telefono_contacto || "",
  tipoEntrega: p.tipo_entrega || "domicilio",
  direccion: p.direccion_entrega || "",
  barrio: p.barrio || neighborhoodNameFromAddress(p.direccion_entrega || "") || undefined,
  barrioId: p.id_barrio || undefined,
  costoDomicilio: p.costo_domicilio_cop ?? null,
  estimacion: p.estimacion_inicial || undefined,
  notas: p.observacion || "",
  pago: p.metodo_pago || "Efectivo",
  // A list brings no images (voucher stays empty and each proof is fetched when shown); one order brings them
  voucher: p.comprobante || undefined,
  hasVoucher: !!p.comprobante || (Array.isArray(p.comprobantes) && p.comprobantes.length > 0),
  // Older proofs are just the image; newer ones carry the bank reference and the amount sent
  proofs: (Array.isArray(p.comprobantes) ? p.comprobantes : p.comprobante ? [p.comprobante] : []).map((x: string | DbRecord, i: number) =>
    typeof x === "string"
      ? { image: x, index: i }
      : {
          image: x.imagen ? String(x.imagen) : undefined,
          index: Number(x.indice ?? i),
          hash: x.hash ? String(x.hash) : undefined,
          reference: x.referencia || undefined,
          amount: Number(x.valor) || undefined,
          uploadedAt: x.subido_en || undefined,
          doubtful: !!x.dudoso,
        },
  ),
  items: p.items.map((it: DbRecord, i: number) => {
    const product = allMenuProducts().find((x) => x.name === it.producto)
    return {
      id: i + 1,
      orderLineId: Number(it.id_pedido_detalle) || undefined,
      name: it.producto,
      description: product?.desc,
      price: it.precio_unitario,
      qty: it.cantidad,
      img: product?.img || "",
      sauces: it.detalle?.salsas || [],
      note: it.detalle?.nota || undefined,
      additions: (it.detalle?.adiciones || []).map((a: DbRecord) => ({ name: a.nombre, qty: a.cantidad, price: a.precio })),
    }
  }),
  total: p.total,
  status: p.estado,
  paymentStatus: p.estado_pago,
  deposit: Number(p.abono) || undefined,
  mixed: !!p.pago_mixto,
  paymentRejectionReason: p.motivo_rechazo_pago || undefined,
  productionAuthorized: p.produccion_autorizada,
  productionRecords: p.registros_produccion,
  history: p.historial,
  returnRequest: p.devolucion ? {
    reason: String(p.devolucion.motivo ?? ""),
    requestedAt: String(p.devolucion.solicitada_en ?? ""),
    exchange: p.devolucion.cambio ? {
      product: String(p.devolucion.cambio.producto),
      price: Number(p.devolucion.cambio.precio),
      credit: Number(p.devolucion.cambio.credito),
      difference: Number(p.devolucion.cambio.diferencia),
      newOrderId: Number(p.devolucion.cambio.id_pedido_nuevo) || undefined,
    } : undefined,
    products: p.devolucion.productos?.map((line: DbRecord) => ({
      lineId: Number(line.id_pedido_detalle), name: String(line.producto), quantity: Number(line.cantidad), note: line.nota,
    })),
  } : undefined,
})

// Staff get every order; clients only their own
export const refreshOrders = async (role: User["role"]) => {
  const orders = (await api<DbRecord[]>(role === "admin" ? "/pedidos" : "/pedidos/mios")).map(orderFromDb)
  saveOrders(orders)
  window.dispatchEvent(new Event("orders-updated"))
  return orders
}

// Saves the panel's changes to a client order (status, payment, production)
// Resolves when saved: when it's marked «Pagado», the backend has created its sale by then
export const pushOrder = (id: string, extra: Record<string, unknown> = {}): Promise<unknown> => {
  const o = loadOrders().find((order) => order.id === id)
  if (!o) return Promise.resolve()
  return api(`/pedidos/${orderDbId(o.id)}`, "PATCH", {
    estado: o.status,
    estado_pago: o.paymentStatus,
    motivo_rechazo_pago: o.paymentRejectionReason ?? null,
    produccion_autorizada: !!o.productionAuthorized,
    registros_produccion: o.productionRecords ?? [],
    ...extra,
  }).catch((err) => {
    // The admin panel shows it in its red notice (a Windows alert would block the screen)
    const message = `El pedido ${o.id} no se guardó en la base de datos: ${(err as Error).message}`
    console.warn(message)
    window.dispatchEvent(new CustomEvent("app-error", { detail: message }))
  })
}

// Downscale to keep vouchers small enough for localStorage
export function readVoucher(file: File) {
  return new Promise<string>((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const s = Math.min(1, 1000 / Math.max(img.width, img.height))
      const c = document.createElement("canvas")
      c.width = img.width * s
      c.height = img.height * s
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(img.src)
      resolve(c.toDataURL("image/jpeg", 0.8))
    }
    img.onerror = reject
    img.src = URL.createObjectURL(file)
  })
}
