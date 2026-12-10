import { useId, useState } from "react"
import { getCatalogProducts } from "@/features/menu/utils/catalogProducts"
import { Ico } from "@/shared/components/icons"
import { normalizeName } from "@/shared/utils/format"

export default function MenuSearch({
  value,
  onChange,
  onSubmit,
  dark,
  featured,
  autoFocus,
}: {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  dark: boolean
  featured: boolean
  autoFocus: boolean
}) {
  const listId = useId()
  const [open, setOpen] = useState(false)
  const [highlighted, setHighlighted] = useState(-1)
  const query = normalizeName(value)
  const suggestions = open && query
    ? [...new Set(getCatalogProducts().catalogProducts.map((product) => product.name))]
        .map((name) => ({ name, match: normalizeName(name).indexOf(query) }))
        .filter(({ match, name }) => match >= 0 && normalizeName(name) !== query)
        .sort((a, b) => a.match - b.match)
        .slice(0, 5)
    : []
  const selected = suggestions[highlighted]
  const expanded = suggestions.length > 0
  const background = dark ? "#211D17" : "#fff"

  const submit = (suggestion?: string) => {
    if (suggestion !== undefined) onChange(suggestion)
    setOpen(false)
    setHighlighted(-1)
    onSubmit()
  }

  return (
    <form
      role="search"
      data-menu-search-theme={dark ? "dark" : undefined}
      className={`menu-search-control relative flex w-full items-center gap-2 rounded-full border px-3 shadow-lg ${featured ? "landing-header-search" : ""}`}
      style={{
        background,
        borderColor: featured ? "var(--header-gold)" : "var(--brand-gold)",
        color: dark ? "#F0E8D6" : "#18140a",
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
      onSubmit={(event) => {
        event.preventDefault()
        submit(selected?.name)
      }}
    >
      <button type="submit" aria-label="Buscar en el menú" className="grid size-7 shrink-0 cursor-pointer place-items-center">
        {Ico.search}
      </button>
      <input
        autoFocus={autoFocus}
        role="combobox"
        aria-label="Buscar productos en el menú"
        aria-autocomplete="list"
        aria-expanded={expanded}
        aria-controls={expanded ? listId : undefined}
        aria-activedescendant={selected ? `${listId}-${highlighted}` : undefined}
        autoComplete="off"
        placeholder="Buscar en el menú..."
        value={value}
        onFocus={() => {
          setOpen(true)
          setHighlighted(-1)
        }}
        onChange={(event) => {
          onChange(event.target.value)
          setOpen(true)
          setHighlighted(-1)
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape" && expanded) {
            event.preventDefault()
            setOpen(false)
            setHighlighted(-1)
          }
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            if (!query) return
            event.preventDefault()
            setOpen(true)
            const direction = event.key === "ArrowDown" ? 1 : -1
            setHighlighted((index) => Math.max(0, Math.min(index + direction, suggestions.length - 1)))
          }
        }}
        className="min-w-0 flex-1 bg-transparent text-sm outline-none"
      />
      {value && (
        <button type="button" aria-label="Limpiar búsqueda" className="grid size-7 shrink-0 cursor-pointer place-items-center" onClick={() => {
          onChange("")
          setHighlighted(-1)
        }}>
          {Ico.x}
        </button>
      )}
      {expanded && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Sugerencias del menú"
          className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-xl border border-current/15 p-1 shadow-xl"
          style={{ background }}
        >
          {suggestions.map(({ name }, index) => (
            <li
              key={name}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={highlighted === index}
              className="cursor-pointer rounded-lg px-3 py-2 text-sm hover:bg-[color-mix(in_srgb,var(--brand-gold)_15%,transparent)] aria-selected:bg-[color-mix(in_srgb,var(--brand-gold)_25%,transparent)]"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => submit(name)}
            >
              {name}
            </li>
          ))}
        </ul>
      )}
    </form>
  )
}
