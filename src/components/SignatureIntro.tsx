import { useEffect, useState } from 'react'
import { Emblem } from './Emblem'

const KEY = 'lumenark.signature.intro'
const HOLD_MS = 1050
const FADE_MS = 340

function alreadySeen(): boolean {
  try {
    return sessionStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

function markSeen(): void {
  try {
    sessionStorage.setItem(KEY, '1')
  } catch {
    /* private mode */
  }
}

/**
 * Aurelia Digital luxury stadium-night signature splash.
 * Obsidian, warm champagne gold, and emerald horizon glow — skippable on tap/click.
 */
export default function SignatureIntro() {
  const [phase, setPhase] = useState<'show' | 'fade' | 'gone'>(() => (alreadySeen() ? 'gone' : 'show'))

  useEffect(() => {
    if (phase === 'gone') return
    const t1 = window.setTimeout(() => setPhase('fade'), HOLD_MS)
    const t2 = window.setTimeout(() => {
      markSeen()
      setPhase('gone')
    }, HOLD_MS + FADE_MS)
    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (phase === 'gone') return null

  const dismiss = () => {
    markSeen()
    setPhase('gone')
  }

  return (
    <div
      className={`sig-intro ${phase === 'fade' ? 'sig-intro-out' : ''}`}
      role="dialog"
      aria-label="LUMENARK by Aurelia Digital"
      onClick={dismiss}
      onTouchStart={dismiss}
    >
      <div className="sig-aura" aria-hidden="true" />
      <div className="sig-crest">
        <Emblem size={88} />
      </div>
      <div className="sig-word display">LUMENARK</div>
      <div className="sig-line" />
      <div className="sig-sub">BY AURELIA DIGITAL</div>
      <button type="button" className="sig-skip" onClick={dismiss}>
        Skip · تخطي
      </button>
    </div>
  )
}
