import { useEffect, useRef, useState } from 'react'
import { Camera } from 'lucide-react'
import { useI18n } from '../../i18n'

interface BD { detect(src: CanvasImageSource): Promise<{ rawValue: string }[]> }
type BDCtor = new (o: { formats: string[] }) => BD

/** Camera QR scanning where the browser supports BarcodeDetector; otherwise the demo simulator covers it. */
export function Scanner({ onResult }: { onResult: (text: string) => void }) {
  const { t } = useI18n()
  const [on, setOn] = useState(false)
  const [err, setErr] = useState(false)
  const video = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    if (!on) return
    const Ctor = (window as unknown as { BarcodeDetector?: BDCtor }).BarcodeDetector
    if (!Ctor || !navigator.mediaDevices?.getUserMedia) { setErr(true); setOn(false); return }
    let stream: MediaStream | undefined
    let raf = 0
    let stopped = false
    const det = new Ctor({ formats: ['qr_code'] })
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then((s) => {
      stream = s
      if (!video.current) return
      video.current.srcObject = s
      void video.current.play()
      const tick = async () => {
        if (stopped || !video.current) return
        try {
          const codes = await det.detect(video.current)
          if (codes[0]) { setOn(false); onResult(codes[0].rawValue); return }
        } catch { /* keep scanning */ }
        raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    }).catch(() => { setErr(true); setOn(false) })
    return () => { stopped = true; cancelAnimationFrame(raf); stream?.getTracks().forEach((tr) => tr.stop()) }
  }, [on, onResult])

  return (
    <div className="grid gap-2">
      <button className="btn" onClick={() => { setErr(false); setOn((v) => !v) }}>
        <Camera size={18} /> {on ? t('play.scan.stop') : t('play.scan.camera')}
      </button>
      {on && <video ref={video} muted playsInline className="w-full rounded-xl border border-brass" />}
      {err && <p className="text-sm muted" role="status">{t('play.scan.noCamera')}</p>}
    </div>
  )
}
