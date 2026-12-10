import { api } from "@/shared/services/api"
import type { AuthData, User } from "@/shared/types"
import { loadLS, setToken } from "@/shared/utils/storage"

export const toUser = ({ token, usuario: u, permisos, requiere_cambio_contrasena }: AuthData): User => {
  setToken(token)
  return {
    permissions: permisos.filter((p) => p.privilegios.includes("VER")).map((p) => p.modulo),
    actions: Object.fromEntries(permisos.map((p) => [p.modulo, p.privilegios])),
    name: u.nombre || u.correo,
    email: u.correo.toLowerCase(),
    role: u.roles.includes("CLIENTE") ? "user" : "admin",
    roles: u.roles,
    docType: u.tipo_documento || undefined,
    cedula: u.documento || undefined,
    phone: u.telefono || undefined,
    addresses: u.direcciones?.length ? u.direcciones : undefined,
    mustChangePassword: !!(requiere_cambio_contrasena ?? u.requiere_cambio_contrasena),
  }
}

export const apiLogin = async (email: string, pass: string) =>
  toUser(await api<AuthData>("/auth/login", "POST", { correo: email.trim(), contrasena: pass }))

export const requestRegistrationCode = (u: User, password: string) =>
  api<void>("/auth/registro/solicitar", "POST", {
    correo: u.email,
    contrasena: password,
    nombre: u.name,
    tipo_documento: u.docType || undefined,
    documento: u.cedula || undefined,
    telefono: u.phone || undefined,
  })

// Both sign-up forms ask for the data policy (Ley 1581) before sending the code, so the account is created accepting it
export const verifyRegistrationCode = async (email: string, code: string) =>
  api<AuthData>("/auth/registro/verificar", "POST", { correo: email, codigo: code, acepta_datos: true })

export function getAdminAccountStatus(email: string): string | undefined {
  const statuses = loadLS<Record<string, string>>("adminUserStatuses", {})
  return statuses[email.trim().toLowerCase()]
}
