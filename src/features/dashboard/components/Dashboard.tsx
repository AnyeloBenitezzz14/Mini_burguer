import { isFutureDashAnchor, shiftDashAnchor } from "@/features/admin/utils/dashboard"
import { Ico } from "@/shared/components/icons"
import { C } from "@/shared/styles/theme"
import { MONTHS_SHORT, toIsoDate } from "@/shared/utils/format"
import type { AdminPanelState } from "@/features/admin/types"
import type { ReactNode } from "react"

// One period (day, week, month or year, chosen at the top) drives every figure: the KPIs, the chart and the best sellers
export default function Dashboard(adminState: AdminPanelState): ReactNode {
  const {
    ALERTS,
    MY_MODULES,
    PENDING,
    openPending,
    prevPeriodLabel,
    TOP,
    chart,
    chartAnchor,
    chartFilter,
    dashboardIntroDone,
    markNotificationRead,
    money,
    period,
    periodSales,
    seesReturns,
    seesSales,
    setChartAnchor,
    setChartFilter,
    setSection,
    shownKPI,
    t,
    totals,
    user,
  } = adminState
  const showsPeriod = seesSales || seesReturns
  const card = { background: t.card, border: `1px solid ${t.border}` }
  // Average sale sits with the other figures of the period (after «N.º de ventas»)
  const kpis = shownKPI.flatMap((k) =>
    k.label === "N.º de ventas"
      ? [k, { ...k, icon: Ico.trending, label: "Promedio por venta", val: periodSales.length ? money(totals.sales / periodSales.length) : "—", badge: "—", good: true }]
      : [k],
  )
return (
  <div className="admin-dashboard min-w-0 space-y-4">
    <div className={`admin-dashboard-hero flex flex-wrap items-center justify-between gap-3 ${dashboardIntroDone ? "" : "admin-dashboard-hero-enter"}`}>
      <div className="relative z-10 min-w-0">
        <h2 className="font-bold text-xl sm:text-2xl" style={{ color: t.text }}>
          ¡Hola, {user?.name?.split(" ")[0] ?? "Admin"}!
        </h2>
        <p className="text-sm first-letter:uppercase" style={{ color: t.muted }}>
          {new Date().toLocaleDateString("es-CO", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
        </p>
      </div>
      {showsPeriod && (
        <div className="relative z-10 flex max-w-full flex-col items-end gap-1.5">
        <div
          className="flex max-w-full flex-wrap gap-1 rounded-xl p-1 shadow-sm"
          style={{ background: t.input, border: `1px solid ${t.border}` }}
        >
          {([["hoy", "Día"], ["semana", "Semana"], ["mes", "Mes"], ["año", "Año"]] as const).map(([f, label]) => (
            <button
              key={f}
              onClick={() => setChartFilter(f)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
              aria-pressed={chartFilter === f}
              style={{
                background: chartFilter === f ? t.card : "transparent",
                color: chartFilter === f ? t.text : t.muted,
                boxShadow: chartFilter === f ? "0 1px 3px rgba(0,0,0,0.12)" : undefined,
              }}
            >
              {label}
            </button>
          ))}
        </div>
        {/* Which day / week / month / year */}
        <div className="flex max-w-full flex-wrap items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => setChartAnchor(shiftDashAnchor(chartFilter, chartAnchor, -1))}
            aria-label="Periodo anterior"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-base font-bold transition-colors"
            style={{ background: t.input, color: t.muted, border: `1px solid ${t.border}` }}
          >
            ‹
          </button>
          {(chartFilter === "hoy" || chartFilter === "semana") && (
            <input
              type="date"
              value={toIsoDate(chartAnchor)}
              max={toIsoDate(new Date())}
              onClick={(e) => {
                const input = e.currentTarget
                if (typeof input.showPicker === "function") input.showPicker()
              }}
              onChange={(e) => {
                if (!e.target.value) return
                const selected = new Date(`${e.target.value}T00:00:00`)
                setChartAnchor(isFutureDashAnchor("hoy", selected) ? new Date() : selected)
              }}
              aria-label={chartFilter === "hoy" ? "Elegir día" : "Elegir un día de la semana"}
              className="h-9 w-40 cursor-pointer rounded-lg px-2.5 text-sm font-medium outline-none transition-colors"
              style={{ background: t.input, color: t.text, border: `1px solid ${t.border}` }}
            />
          )}
          {chartFilter === "mes" && (
            <select
              value={chartAnchor.getMonth()}
              onChange={(e) => setChartAnchor(new Date(chartAnchor.getFullYear(), Number(e.target.value), 1))}
              aria-label="Elegir mes"
              className="h-9 cursor-pointer rounded-lg px-3 text-sm outline-none"
              style={{ background: t.input, color: t.text, border: `1px solid ${t.border}` }}
            >
              {MONTHS_SHORT.map((m, i) => (
                <option
                  key={m}
                  value={i}
                  disabled={
                    chartAnchor.getFullYear() === new Date().getFullYear() &&
                    i > new Date().getMonth()
                  }
                >
                  {new Date(2000, i, 1).toLocaleDateString("es-CO", { month: "long" })}
                </option>
              ))}
            </select>
          )}
          {(chartFilter === "mes" || chartFilter === "año") && (
            <select
              value={chartAnchor.getFullYear()}
              onChange={(e) => setChartAnchor(new Date(Number(e.target.value), chartFilter === "mes" ? chartAnchor.getMonth() : 0, 1))}
              aria-label="Elegir año"
              className="h-9 cursor-pointer rounded-lg px-3 text-sm outline-none"
              style={{ background: t.input, color: t.text, border: `1px solid ${t.border}` }}
            >
              {Array.from({ length: 6 }, (_, i) => new Date().getFullYear() - 5 + i).map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => setChartAnchor(shiftDashAnchor(chartFilter, chartAnchor, 1))}
            disabled={isFutureDashAnchor(chartFilter, shiftDashAnchor(chartFilter, chartAnchor, 1))}
            aria-label="Periodo siguiente"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-base font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40"
            style={{ background: t.input, color: t.muted, border: `1px solid ${t.border}` }}
          >
            ›
          </button>
          <button
            type="button"
            onClick={() => setChartAnchor(new Date())}
            className="h-9 cursor-pointer rounded-lg px-3 text-sm font-semibold transition-colors"
            style={{ background: t.input, color: t.text, border: `1px solid ${t.border}` }}
          >
            Hoy
          </button>
        </div>
          <span className="text-xs font-semibold first-letter:uppercase" style={{ color: t.muted }}>
            Mostrando: {period.title}
          </span>
        </div>
      )}
    </div>

    {/* What needs attention now, before any total */}
    {PENDING.length > 0 && (
      <section aria-label="Necesita tu atención" className="admin-dashboard-card min-w-0 rounded-2xl p-3" style={card}>
        <h3 className="mb-2 text-sm font-semibold">Necesita tu atención</h3>
        <div className="grid min-w-0 gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {PENDING.map((p) => (
            <button
              key={p.one}
              type="button"
              onClick={() => openPending(p)}
              className="group flex min-w-0 cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left transition-colors"
              style={{ background: `${C.mustard}12`, border: `1px solid ${C.mustard}33` }}
            >
              <span className="font-black text-xl tabular-nums" style={{ fontFamily: "League Spartan, sans-serif", color: C.mustard }}>
                {p.count}
              </span>
              <span className="min-w-0 flex-1 text-sm leading-snug" style={{ color: t.text }}>
                {p.count === 1 ? p.one : p.many}
              </span>
              <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" style={{ color: C.mustard }}>→</span>
            </button>
          ))}
        </div>
      </section>
    )}

    {/* Roles without Ventas: their own modules */}
    {!seesSales && MY_MODULES.length > 0 && (
      <div className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-4">
        {MY_MODULES.map((m) => (
          <button
            key={m.key}
            type="button"
            onClick={() => setSection(m.key)}
            className="admin-dashboard-card min-w-0 cursor-pointer rounded-2xl px-4 py-3 text-left"
            style={card}
          >
            <div className="text-xs font-semibold" style={{ color: t.muted }}>{m.label}</div>
            <div className="font-black text-xl tabular-nums" style={{ fontFamily: "League Spartan, sans-serif", color: t.text }}>
              {m.pending ?? m.total}
            </div>
            <div className="text-xs" style={{ color: m.pending ? C.mustard : t.muted }}>
              {m.pending === null ? (m.total === 1 ? "registro" : "registros") : `en curso · ${m.total} en total`}
            </div>
          </button>
        ))}
      </div>
    )}

    {/* Figures of the chosen period, each against the period before */}
    {kpis.length > 0 && (
      <div className={`grid min-w-0 grid-cols-2 gap-3 ${kpis.length > 2 ? "lg:grid-cols-4" : ""}`}>
        {kpis.map(({ icon, label, val, badge, good }) => (
          <div key={label} className="admin-dashboard-card min-w-0 rounded-2xl px-4 py-3" style={card}>
            <div className="flex items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-1.5 text-xs font-semibold" style={{ color: t.muted }}>
                <span className="flex-shrink-0 [&>svg]:h-4 [&>svg]:w-4" style={{ color: label === "Devoluciones" ? C.red : C.mustard }}>{icon}</span>
                <span className="truncate">{label}</span>
              </span>
              {badge !== "—" && (
                <span
                  className="flex-shrink-0 rounded-full px-1.5 py-0.5 text-[11px] font-bold"
                  title={`vs ${prevPeriodLabel}`}
                  style={{ background: good ? "rgba(58,109,94,0.15)" : "rgba(165,65,49,0.12)", color: good ? "#2E7D60" : C.red }}
                >
                  {badge}
                </span>
              )}
            </div>
            <div className="mt-1 break-words font-black text-xl tabular-nums" style={{ fontFamily: "League Spartan, sans-serif", color: t.text }}>
              {val}
            </div>
          </div>
        ))}
      </div>
    )}

    {/* Sales vs losses of the period, and its best sellers */}
    {seesSales && (
    <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
      <div className="admin-dashboard-card min-w-0 rounded-2xl p-4" style={card}>
        <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1">
          <h3 className="font-semibold text-sm">Ventas vs Pérdidas</h3>
          <span className="flex items-center gap-1 text-xs" style={{ color: t.muted }}>
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: "#F2C230" }} /> Ventas {money(totals.sales)}
          </span>
          <span className="flex items-center gap-1 text-xs" style={{ color: t.muted }}>
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: C.red }} /> Pérdidas {money(totals.losses)}
          </span>
        </div>
        <div className="admin-chart-area relative" style={{ height: "120px" }}>
          <div className="absolute inset-0 flex items-end gap-1">
            {chart.values.map((v, i) => {
              const max = Math.max(1, ...chart.values, ...chart.values2) * 1.1
              const hV = Math.round((v / max) * 96)
              const hL = Math.round((chart.values2[i] / max) * 96)
              const valLabel = v ? money(v) : ""
              const lossLabel = chart.values2[i] ? money(chart.values2[i]) : ""
              return (
                <div
                  key={i}
                  className="flex-1 flex flex-col items-center gap-0.5"
                >
                  <div
                    className="flex items-end gap-0.5 w-full"
                    style={{ height: "96px" }}
                  >
                    <div className="flex-1 flex flex-col items-center justify-end">
                      <span
                        style={{
                          fontSize: "0.65rem",
                          color: "#D99E00",
                          fontWeight: 700,
                        }}
                      >
                        {valLabel}
                      </span>
                      <div
                        className="admin-chart-bar"
                        style={{
                          width: "100%",
                          height: `${hV}px`,
                          background: "#F2C230",
                          borderRadius: "6px 6px 2px 2px",
                          minHeight: "4px",
                          animationDelay: `${i * 45}ms`,
                        }}
                      />
                    </div>
                    <div className="flex-1 flex flex-col items-center justify-end">
                      <span
                        style={{
                          fontSize: "0.65rem",
                          color: "#A54131",
                          fontWeight: 700,
                        }}
                      >
                        {lossLabel}
                      </span>
                      <div
                        className="admin-chart-bar"
                        style={{
                          width: "100%",
                          height: `${hL}px`,
                          background: C.red,
                          borderRadius: "6px 6px 2px 2px",
                          minHeight: "4px",
                          animationDelay: `${i * 45 + 20}ms`,
                        }}
                      />
                    </div>
                  </div>
                  <span
                    style={{
                      color: t.text,
                      fontSize: "0.65rem",
                      fontWeight: 700,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      maxWidth: "40px",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {chart.labels[i]}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
      <div className="admin-dashboard-card min-w-0 rounded-2xl p-4" style={card}>
        <div className="mb-3 flex items-center gap-2">
          <span style={{ color: C.amber }}>{Ico.fire}</span>
          <h3 className="font-semibold text-sm">Más vendidos</h3>
        </div>
        <div className="space-y-2.5">
          {!TOP.length && <p className="text-xs" style={{ color: t.muted }}>No hay ventas en este periodo.</p>}
          {TOP.map((p, i) => (
            <div key={p.name}>
              <div className="mb-1 flex items-center justify-between">
                <span className="text-xs font-bold" style={{ color: i === 0 ? C.mustard : t.subtle }}>{i + 1}</span>
                <span className="mx-2 flex-1 truncate text-xs" style={{ color: t.text }} title={p.name}>{p.name}</span>
                <span className="text-xs tabular-nums" style={{ color: t.muted }}>{p.units}</span>
              </div>
              <div className="h-1.5 w-full rounded-full" style={{ background: t.input }}>
                <div className="h-1.5 rounded-full" style={{ width: `${p.pct}%`, background: i === 0 ? C.mustard : "rgba(182,140,28,0.35)" }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
    )}

    {ALERTS.length > 0 && (
    <div
      id="admin-alerts-section"
      className="admin-dashboard-card rounded-2xl overflow-hidden"
      style={{ background: t.card, border: `1px solid ${t.border}` }}
    >
      <div
        className="flex items-center gap-2 px-4 py-3"
        style={{ borderBottom: `1px solid ${t.border}` }}
      >
        <span style={{ color: C.red }}>{Ico.bell}</span>
        <span
          className="text-xs font-bold uppercase tracking-wide"
          style={{ color: t.text }}
        >
          Alertas
        </span>
        <span
          className="ml-auto text-xs px-2 py-0.5 rounded-full font-bold"
          style={{ background: `${C.red}20`, color: C.red }}
        >
          {ALERTS.length}
        </span>
      </div>
      <div className="grid gap-2 p-3 md:grid-cols-2 xl:grid-cols-4">
        {ALERTS.map((a) => (
          <button
            key={a.id}
            onClick={() => {
              markNotificationRead(a.id)
              setSection(a.target)
            }}
            className="flex items-start gap-2.5 rounded-xl px-3 py-2 text-left cursor-pointer"
            style={{ background: t.input, border: `1px solid ${t.border}` }}
          >
            <span
              className="mt-0.5 flex-shrink-0"
              style={{
                color:
                  a.type === "danger"
                    ? C.red
                    : a.type === "warn"
                      ? C.mustard
                      : "#4FC3F7",
              }}
            >
              {Ico.alert}
            </span>
            <span className="min-w-0">
              <span
                className="block text-xs font-semibold"
                style={{ color: t.text }}
              >
                {a.title}
              </span>
              <span
                className="block text-xs leading-snug break-words"
                style={{ color: t.muted }}
              >
                {a.message}
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
    )}
  </div>
)
}
