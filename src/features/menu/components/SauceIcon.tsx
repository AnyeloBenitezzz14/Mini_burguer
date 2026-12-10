import sauceBowls from "@/imports/iconos-salsas.png"
import { normalizeName } from "@/shared/utils/format"

const SAUCE_ICONS = new Map([
  ["salsa de la casa", { position: "52% 7%", filter: "saturate(0.55) brightness(0.96)", herbs: true, tint: "rgba(219, 216, 179, 0.42)" }],
  ["tartara", { position: "52% 7%", filter: "saturate(0.75) brightness(1.02)", herbs: true, parsley: true }],
  ["chowy", { position: "9% 93%", filter: "hue-rotate(-14deg) saturate(0.75) brightness(1.24)", herbs: true }],
  ["ajo", { position: "52% 7%", filter: "saturate(0.72) brightness(1.04)", parsley: true }],
  ["rosada", { position: "52% 7%", filter: "sepia(0.45) saturate(1.45)", tint: "rgba(255, 147, 58, 0.72)" }],
  ["pina", { position: "52% 93%" }],
  ["tomate", { position: "94% 7%" }],
  ["mostaza", { position: "9% 7%" }],
  ["mayonesa", { position: "52% 7%" }],
  ["bbq", { position: "94% 93%" }],
])

export default function SauceIcon({ name }: { name: string }) {
  const icon = SAUCE_ICONS.get(normalizeName(name).replace(/^salsa (?!de la casa$)(?:de )?/, ""))
  return (
    <span aria-hidden="true" className="relative block size-full">
    <span
      className="block size-full rounded-full bg-no-repeat"
      style={{
        backgroundImage: `url("${sauceBowls}")`,
        backgroundSize: "412.5% 394.6%",
        backgroundPosition: icon?.position ?? "9% 50%",
        filter: icon?.filter,
      }}
    />
    {(icon?.herbs || icon?.tint) && (
      <span
        className="absolute inset-[18%] rounded-full"
        style={{
          backgroundColor: icon.tint,
          backgroundImage: !icon.herbs ? undefined : icon.tint
            ? "radial-gradient(circle at 22% 33%, #65745199 0.65px, transparent 1px), radial-gradient(circle at 62% 68%, #76836288 0.55px, transparent 0.9px), radial-gradient(circle at 35% 77%, #53654899 0.55px, transparent 0.85px)"
            : "radial-gradient(circle at 22% 33%, #52722A 0.7px, transparent 1px), radial-gradient(circle at 62% 68%, #648737 0.6px, transparent 0.9px), radial-gradient(circle at 35% 77%, #395B22 0.55px, transparent 0.85px)",
          backgroundSize: "8px 9px, 7px 10px, 11px 7px",
        }}
      />
    )}
    {icon?.parsley && (
      <span
        className="absolute left-[30%] top-[30%] size-[40%] bg-[#315D24]"
        style={{ clipPath: "polygon(47% 96%, 49% 63%, 18% 71%, 5% 55%, 21% 51%, 9% 40%, 32% 40%, 44% 52%, 28% 22%, 34% 10%, 47% 24%, 48% 0%, 61% 13%, 61% 43%, 76% 23%, 91% 26%, 82% 38%, 98% 37%, 86% 57%, 57% 64%, 53% 96%)" }}
      />
    )}
    </span>
  )
}
