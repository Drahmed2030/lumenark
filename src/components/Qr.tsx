import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

/** Renders a real, scannable QR code (SVG) on an ivory plate. Generated locally. */
export function QrCode({ text, size = 160, className, label }: { text: string; size?: number; className?: string; label?: string }) {
  const [svg, setSvg] = useState('')
  useEffect(() => {
    let alive = true
    QRCode.toString(text, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#0B0F1A', light: '#F8F5EE' } })
      .then((s) => alive && setSvg(s))
      .catch(() => alive && setSvg(''))
    return () => { alive = false }
  }, [text])
  return (
    <div
      role="img"
      aria-label={label ?? 'QR code'}
      data-testid="qr"
      className={className}
      style={{ width: size, height: size, background: '#F8F5EE', borderRadius: 8, overflow: 'hidden', lineHeight: 0 }}
      dangerouslySetInnerHTML={{ __html: svg.replace('<svg', `<svg width="${size}" height="${size}"`) }}
    />
  )
}
