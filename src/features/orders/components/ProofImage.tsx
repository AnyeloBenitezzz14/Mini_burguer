import { useEffect, useState } from "react"
import { isRemoteProof, loadProofImage } from "@/features/orders/services/orders.service"
import ZoomableImage from "@/shared/components/ZoomableImage"

// A payment proof. Its image may already be here, or — in the order lists, which don't carry the images — it is
// fetched when it shows up: «Cargando comprobante…» meanwhile and, if it fails, a message with «Reintentar»
export default function ProofImage({ src, alt, className, zoomClassName }: { src: string; alt: string; className?: string; zoomClassName?: string }) {
  const remote = isRemoteProof(src)
  const [image, setImage] = useState(remote ? "" : src)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (!remote) {
      setImage(src)
      return
    }
    let alive = true
    setImage("")
    setFailed(false)
    loadProofImage(src)
      .then((loaded) => alive && setImage(loaded))
      .catch(() => alive && setFailed(true))
    return () => {
      alive = false
    }
  }, [src, remote, attempt])
  if (image) return <ZoomableImage src={image} alt={alt} className={className} zoomClassName={zoomClassName} />
  return (
    <div
      role={failed ? "alert" : "status"}
      className={`${className ?? ""} flex min-h-16 flex-col items-center justify-center gap-1 px-2 text-center text-[11px]`}
      style={{ background: "rgba(127,127,127,0.10)", color: "inherit" }}
    >
      {failed ? (
        <>
          <span>No se pudo cargar el comprobante.</span>
          <button type="button" onClick={() => setAttempt((n) => n + 1)} className="cursor-pointer font-bold underline">
            Reintentar
          </button>
        </>
      ) : (
        <span className="animate-pulse">Cargando comprobante…</span>
      )}
    </div>
  )
}
