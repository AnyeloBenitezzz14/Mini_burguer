import { isFutureDashAnchor, shiftDashAnchor } from "@/features/admin/utils/dashboard"
import burgerPhoto from "@/imports/hamburguesa mini.jpg"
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
  const chartPeak = Math.max(6, ...chart.values, ...chart.values2)
  const tickMagnitude = 10 ** Math.floor(Math.log10(chartPeak / 6))
  const tickStep = Math.ceil(chartPeak / (6 * tickMagnitude)) * tickMagnitude
  const chartScale = tickStep * 6
  const chartTicks = Array.from({ length: 7 }, (_, index) => chartScale - index * tickStep)
  // Average sale sits with the other figures of the period (after «N.º de ventas»)
  const kpis = shownKPI.flatMap((k) =>
    k.label === "N.º de ventas"
      ? [k, { ...k, icon: Ico.trending, label: "Promedio por venta", val: periodSales.length ? money(totals.sales / periodSales.length) : "—", badge: "—", good: true }]
      : [k],
  )
  return (
    <div className="admin-dashboard @container/dashboard min-w-0 space-y-4">
      <div className={`grid min-w-0 gap-4 ${showsPeriod ? "@[55rem]/dashboard:grid-cols-[minmax(0,1fr)_minmax(20rem,30%)]" : ""}`}>
        <section className={`admin-dashboard-hero flex min-h-36 items-center ${dashboardIntroDone ? "" : "admin-dashboard-hero-enter"}`}>
          <div className="admin-dashboard-hero-art" aria-hidden="true">
            <div className="admin-dashboard-hero-photo">
              <img src={burgerPhoto} alt="" />
            </div>
          </div>
          <div className="admin-dashboard-greeting relative z-10 min-w-0">
            <h2 className="admin-dashboard-title break-words text-2xl leading-none font-bold sm:text-4xl">
              ¡Hola, {user?.name?.trim().split(/\s+/)[0] || "Administrador"}!
            </h2>
            <p className="mt-2 text-sm first-letter:uppercase sm:text-base" style={{ color: t.muted }}>
              {new Date().toLocaleDateString("es-CO", { weekday: "long", year: "numeric", month: "long", day: "numeric", timeZone: "America/Bogota" })}
            </p>
          </div>
        </section>
        {showsPeriod && (
          <div className="admin-dashboard-card flex min-w-0 flex-col items-center justify-center gap-2 p-3" style={card}>
            <div className="flex max-w-full flex-wrap justify-center gap-1.5">
              {([["hoy", "Día"], ["semana", "Semana"], ["mes", "Mes"], ["año", "Año"]] as const).map(([f, label]) => (
                <button
                  key={f}
                  onClick={() => setChartFilter(f)}
                  className="admin-dashboard-period-tab cursor-pointer rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors"
                  aria-pressed={chartFilter === f}
                >
                  {label}
                </button>
              ))}
            </div>
            {/* Which day / week / month / year */}
            <div className="flex max-w-full flex-wrap items-center justify-center gap-1.5">
              <button
                type="button"
                onClick={() => setChartAnchor(shiftDashAnchor(chartFilter, chartAnchor, -1))}
                aria-label="Periodo anterior"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-base font-bold transition-colors"
                style={{ background: t.input, color: t.muted, border: `1px solid ${t.border}` }}
              >
                <span className="rotate-90">{Ico.chevDown}</span>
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
                <span className="-rotate-90">{Ico.chevDown}</span>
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
            <span className="text-center text-xs font-medium first-letter:uppercase sm:text-sm" style={{ color: t.muted }}>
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
                <span aria-hidden="true" className="-rotate-90" style={{ color: C.mustard }}>{Ico.chevDown}</span>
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
        <div className={`grid min-w-0 grid-cols-1 gap-4 @[28rem]/dashboard:grid-cols-2 ${kpis.length > 2 ? "@[55rem]/dashboard:grid-cols-4" : ""}`}>
          {kpis.map(({ icon, label, val, badge, good }) => (
            <div key={label} className="admin-dashboard-card flex min-w-0 items-center gap-3 p-3 sm:p-4" style={card}>
              <span aria-hidden="true" className={`admin-dashboard-metric-icon ${label === "Devoluciones" ? "admin-dashboard-metric-icon-loss" : ""}`}>{icon}</span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="text-sm leading-tight font-medium" style={{ color: t.muted }}>{label}</span>
                  {badge !== "—" && (
                    <span
                      className="ml-auto shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold"
                      title={`vs ${prevPeriodLabel}`}
                      style={{ background: good ? "var(--dashboard-tint)" : "rgba(165,65,49,0.12)", color: good ? "var(--dashboard-icon)" : C.red }}
                    >
                      {badge}
                    </span>
                  )}
                </div>
                <div className="admin-dashboard-title mt-1 break-words text-2xl leading-none font-bold tabular-nums sm:text-3xl" style={{ color: t.text }}>
                  {val}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Sales vs losses of the period, and its best sellers */}
      {seesSales && (
        <div className="grid min-w-0 gap-4 @[54rem]/dashboard:grid-cols-[minmax(0,1fr)_minmax(16rem,30%)]">
          <div className="admin-dashboard-card min-w-0 p-4 sm:p-5" style={card}>
            <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-2">
              <h3 className="admin-dashboard-title mr-auto flex items-center gap-2 text-xl leading-tight font-bold">
                <span className="admin-dashboard-section-icon" aria-hidden="true">{Ico.chart}</span>
                Ventas vs Pérdidas
              </h3>
              <span className="flex items-center gap-1 text-xs" style={{ color: t.muted }}>
                <span className="size-2.5 rounded-full bg-[var(--dashboard-sales)]" /> Ventas {money(totals.sales)}
              </span>
              <span className="flex items-center gap-1 text-xs" style={{ color: t.muted }}>
                <span className="size-2.5 rounded-full bg-[var(--dashboard-loss)]" /> Pérdidas {money(totals.losses)}
              </span>
            </div>
            <div className="@container/chart min-w-0 pt-5 pb-1" role="region" aria-label="Gráfico de ventas y pérdidas">
              <div className="relative min-w-0">
                <div aria-hidden="true" className="absolute inset-x-0 top-0 flex h-40 flex-col justify-between">
                  {chartTicks.map((tick, index) => (
                    <div key={index} className="flex h-0 items-center gap-2" style={{ color: t.muted }}>
                      <span className="w-12 shrink-0 text-right text-[11px] tabular-nums">{money(Math.round(tick))}</span>
                      <span className="flex-1 border-t border-dashed" style={{ borderColor: t.border }} />
                    </div>
                  ))}
                </div>
                <ul className="relative ml-14 flex min-w-0 gap-1 @[34rem]/chart:gap-2">
                  {chart.values.map((sales, index) => {
                    const losses = chart.values2[index]
                    const label = chart.labels[index]
                    const description = label + ": ventas " + money(sales) + ", pérdidas " + money(losses)
                    return (
                      <li key={index} className="min-w-0 flex-1" title={description}>
                        <span className="sr-only">{description}</span>
                        <div aria-hidden="true" className="flex h-40 items-end justify-center gap-px @[34rem]/chart:gap-1">
                          {[sales, losses].map((value, series) => (
                            <div
                              key={series}
                              className="admin-chart-bar relative min-w-0 max-w-20 flex-1 rounded-t-md"
                              style={{
                                height: Math.max(2, value / chartScale * 160),
                                background: series === 0 ? "var(--dashboard-sales)" : "var(--dashboard-loss)",
                              }}
                            >
                              {value > 0 && (
                                <span className="absolute bottom-full left-1/2 mb-1 -translate-x-1/2 whitespace-nowrap rounded-full px-1.5 text-[10px] font-bold" style={{ background: t.card, color: t.text }}>
                                  {money(value)}
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                        <span aria-hidden="true" className="mx-auto mt-2 block w-fit text-center text-[0.7rem] leading-tight font-medium [writing-mode:vertical-rl] @[30rem]/chart:w-auto @[30rem]/chart:[writing-mode:horizontal-tb]" style={{ color: t.text }}>{label}</span>
                      </li>
                    )
                  })}
                </ul>
              </div>
            </div>
          </div>
          <div className="admin-dashboard-card min-w-0 p-4 sm:p-5" style={card}>
            <div className="mb-3 flex items-center gap-2">
              <span className="admin-dashboard-section-icon" aria-hidden="true">{Ico.crown}</span>
              <h3 className="admin-dashboard-title text-xl leading-tight font-bold">Más vendidos</h3>
            </div>
            <div className="space-y-2.5">
              {!TOP.length && <p className="text-xs" style={{ color: t.muted }}>No hay ventas en este periodo.</p>}
              {TOP.map((p, i) => (
                <div key={p.name}>
                  <div className="mb-1 flex items-center justify-between">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[var(--dashboard-tint)] text-sm font-bold text-[var(--dashboard-icon)]">{i + 1}</span>
                    <span className="mx-2 flex-1 truncate text-sm font-semibold" style={{ color: t.text }} title={p.name}>{p.name}</span>
                    <span className="text-sm font-semibold tabular-nums" style={{ color: t.text }}>{p.units}</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full" style={{ background: t.input }}>
                    <div className="h-1.5 rounded-full" style={{ width: `${p.pct}%`, background: "var(--dashboard-sales)" }} />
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
          className="admin-dashboard-card overflow-hidden p-4 sm:p-5"
          style={card}
        >
          <div className="mb-3 flex items-center gap-2">
            <span className="admin-dashboard-section-icon" aria-hidden="true">{Ico.bell}</span>
            <h3 className="admin-dashboard-title text-xl leading-tight font-bold">Alertas</h3>
            <span
              className="ml-auto grid size-7 place-items-center rounded-full text-sm font-bold text-white"
              style={{ background: "var(--dashboard-loss)" }}
            >
              {ALERTS.length}
            </span>
          </div>
          <div className="grid gap-3 @[34rem]/dashboard:grid-cols-2 @[70rem]/dashboard:grid-cols-4">
            {ALERTS.map((a) => (
              <button
                key={a.id}
                onClick={() => {
                  markNotificationRead(a.id)
                  setSection(a.target)
                }}
                className="admin-card-button admin-dashboard-alert flex cursor-pointer items-start gap-2.5 px-3 py-3 text-left"
                style={{ border: `1px solid ${t.border}` }}
              >
                <span
                  className="mt-0.5 flex-shrink-0"
                  style={{
                    color:
                      a.type === "danger"
                        ? "var(--dashboard-loss)"
                        : a.type === "warn"
                          ? "var(--dashboard-icon)"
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
