import { Star } from 'lucide-react'

export function SealRow({ count, total }: { count: number; total: number }) {
  return (
    <div className="flex flex-wrap justify-center gap-3" data-testid="seal-row" aria-label={`${count}/${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} data-testid={i < count ? 'seal-on' : 'seal-off'} className={`seal ${i < count ? 'on' : ''}`}>
          <Star size={38} className="gold" fill={i < count ? 'currentColor' : 'none'} strokeWidth={1.6} style={{ opacity: i < count ? 1 : 0.4 }} />
        </span>
      ))}
    </div>
  )
}
