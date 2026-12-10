import FieldError from "@/shared/components/FieldError"
import { C } from "@/shared/styles/theme"

// Ley 1581 de 2012: creating an account needs the person's authorization to process their data.
// The policy opens in another tab so the form isn't lost
export const DATA_POLICY_URL = "/tratamiento-de-datos.html"

export default function DataPolicyCheck({ checked, onChange, error }: { checked: boolean; onChange: (v: boolean) => void; error?: string }) {
  return (
    <div>
      <label className="flex cursor-pointer items-start gap-2 text-xs leading-snug" style={{ color: "rgba(30,30,30,0.75)" }}>
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          aria-invalid={!!error}
          className="mt-0.5 h-4 w-4 flex-shrink-0 cursor-pointer"
          style={{ accentColor: C.mustard }}
        />
        <span>
          Autorizo a El Parche Mini Burguer a tratar mis datos personales según la{" "}
          <a href={DATA_POLICY_URL} target="_blank" rel="noopener noreferrer" className="font-semibold underline" style={{ color: C.mustard }}>
            política de tratamiento de datos
          </a>{" "}
          (Ley 1581 de 2012). *
        </span>
      </label>
      <FieldError msg={error} />
    </div>
  )
}
