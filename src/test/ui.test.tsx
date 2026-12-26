import { describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import App from '../App'
import { I18nProvider } from '../i18n'
import { ThemeProvider } from '../theme'
import { VenueProvider } from '../venueContext'
import { verifyToken } from '../lib/crypto'
import { sampleToken } from '../pages/Verify'

function renderApp(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <I18nProvider>
        <ThemeProvider>
          <VenueProvider>
            <App />
          </VenueProvider>
        </ThemeProvider>
      </I18nProvider>
    </MemoryRouter>,
  )
}

async function startQuest(user: ReturnType<typeof userEvent.setup>, opts: { hero?: string; pact?: string; pin?: string } = {}) {
  const hero = await screen.findByLabelText(/Hero nickname/i)
  if (opts.hero) await user.type(hero, opts.hero)
  await user.click(screen.getByRole('button', { name: opts.pact ?? '3' }))
  await user.type(screen.getByLabelText(/Secret Parent PIN/i), opts.pin ?? '1234')
  await user.click(screen.getByRole('button', { name: /Start the Living Quest/i }))
  await screen.findByText(/Treasure Map/i)
}

async function winStation(user: ReturnType<typeof userEvent.setup>, id: string) {
  await user.click(screen.getByTestId(`station-${id}`))
  for (let i = 0; i < 12 && !screen.queryByTestId('challenge-won'); i++) {
    const opts = screen.queryAllByRole('button', { name: /^(Clockwise|Red|A kart!|Two|Shout wheee!|Around 4|The bear|2|Spin|Warm gold|Big smile)$/ })
    if (opts.length) { await user.click(opts[0]); continue }
    const tap = screen.queryByRole('button', { name: /Tap together/ })
    if (tap) { await user.click(tap); continue }
    const team = screen.queryByRole('button', { name: /We did it/ })
    if (team) { await user.click(team); continue }
    // fall back: click the first option button inside the challenge
    const section = screen.getByTestId('prompt').parentElement!
    const btn = section.querySelectorAll('button')[1] as HTMLButtonElement
    await user.click(btn)
  }
  await screen.findByTestId('challenge-won')
  await user.click(screen.getByRole('button', { name: /Back to the map/i }))
}

describe('Landing', () => {
  it('shows the flagship promise, 3 pillars and the demo CTA', async () => {
    renderApp('/')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Turn any arcade or theme park into a living story')
    expect(screen.getByText('Zero-Tantrum Exit Ritual', { selector: 'h3' })).toBeInTheDocument()
    expect(screen.getByText('Queue-to-Quest', { selector: 'h3' })).toBeInTheDocument()
    expect(screen.getByText('Zero-Hardware Arcade Quests', { selector: 'h3' })).toBeInTheDocument()
    const cta = screen.getByRole('link', { name: /Try 60-Second Live Demo/i })
    expect(cta).toHaveAttribute('href', '/play')
  })
  it('links to every module and has an honest footer', () => {
    renderApp('/')
    for (const href of ['/play', '/lobby', '/studio', '/verify', '/pricing']) {
      expect(document.querySelector(`main a[href="${href}"]`), href).not.toBeNull()
    }
    expect(screen.getByText(/not live yet/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'ahmed@getneuraops.com' })).toHaveAttribute('href', 'mailto:ahmed@getneuraops.com')
  })
  it('toggles Arabic RTL and back to English LTR live', async () => {
    const user = userEvent.setup()
    renderApp('/')
    await user.click(screen.getByRole('button', { name: /Switch language/i }))
    expect(document.documentElement.dir).toBe('rtl')
    expect(document.documentElement.lang).toBe('ar')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('حوّل أي ملاهي')
    await user.click(screen.getByRole('button', { name: /تبديل اللغة/ }))
    expect(document.documentElement.dir).toBe('ltr')
  })
  it('switches between the two themes', async () => {
    const user = userEvent.setup()
    renderApp('/')
    expect(document.documentElement.dataset.theme).toBe('midnight')
    await user.click(screen.getByRole('button', { name: /Switch theme/i }))
    expect(document.documentElement.dataset.theme).toBe('daylight')
  })
})

describe('Pricing', () => {
  it('shows Founders Circle and all three plans with monthly prices', () => {
    renderApp('/pricing')
    expect(screen.getByText(/Founders Circle — first 20 venues/)).toBeInTheDocument()
    expect(screen.getByText(/90 days complimentary, a 50% lifetime rate lock, and 0% commission/)).toBeInTheDocument()
    expect(screen.getByTestId('price-starter')).toHaveTextContent('$79')
    expect(screen.getByTestId('price-signature')).toHaveTextContent('$149')
    expect(screen.getByTestId('price-group')).toHaveTextContent('$299')
    expect(screen.getByText('Most Chosen')).toBeInTheDocument()
  })
  it('switches to annual pricing', async () => {
    const user = userEvent.setup()
    renderApp('/pricing')
    await user.click(screen.getByRole('button', { name: /Annual/ }))
    expect(screen.getByTestId('price-starter')).toHaveTextContent('$790')
    expect(screen.getByTestId('price-signature')).toHaveTextContent('$1,490')
    expect(screen.getByTestId('price-group')).toHaveTextContent('Custom annual')
  })
  it('has a prefilled mailto contact CTA', () => {
    renderApp('/pricing')
    const link = screen.getAllByRole('link', { name: 'Talk to us' })[0]
    expect(link.getAttribute('href')).toMatch(/^mailto:ahmed@getneuraops\.com\?subject=LUMENARK/)
  })
})

describe('Verify', () => {
  it('validates a sample certificate', async () => {
    const user = userEvent.setup()
    renderApp('/verify')
    await user.click(screen.getByRole('button', { name: /Try a sample certificate/ }))
    await user.click(screen.getByRole('button', { name: /Verify seal/ }))
    expect(await screen.findByTestId('verify-valid')).toHaveTextContent('Captain Atlas')
  })
  it('flags a tampered code as invalid', async () => {
    const user = userEvent.setup()
    renderApp('/verify')
    const t = sampleToken().split('.')
    t[1] = t[1].slice(0, -2) + (t[1].endsWith('AA') ? 'BB' : 'AA')
    await user.click(screen.getByLabelText('Verification code'))
    await user.paste(t.join('.'))
    await user.click(screen.getByRole('button', { name: /Verify seal/ }))
    expect(await screen.findByTestId('verify-invalid')).toBeInTheDocument()
  })
})

describe('Play — Queue-to-Quest and Zero-Tantrum Exit', () => {
  it('requires a valid 4-digit PIN before starting', async () => {
    const user = userEvent.setup()
    renderApp('/play')
    await user.type(await screen.findByLabelText(/Secret Parent PIN/i), '12')
    await user.click(screen.getByRole('button', { name: /Start the Living Quest/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/exactly 4 digits/)
  })

  it('shows the demo label, setup, and the exact number of seals chosen', async () => {
    const user = userEvent.setup()
    renderApp('/play')
    expect(await screen.findByText(/Demo venue — sample only/)).toBeInTheDocument()
    await startQuest(user, { pact: '5' })
    expect(screen.getAllByTestId('seal-off')).toHaveLength(5)
    expect(screen.getByTestId('progress')).toHaveTextContent('0 of 5 seals')
  })

  it('scanning a station runs a 90-second challenge and awards the Courage Seal', async () => {
    const user = userEvent.setup()
    renderApp('/play')
    await startQuest(user, { pact: '3' })
    await winStation(user, 'carousel')
    expect(screen.getByTestId('progress')).toHaveTextContent('1 of 3 seals')
    expect(screen.getAllByTestId('seal-on')).toHaveLength(1)
    // same station again is politely refused
    await user.click(screen.getByTestId('station-carousel'))
    expect(await screen.findByText(/already hold this seal/)).toBeInTheDocument()
  })

  it('wrong PIN is rejected by Parent Whisper Mode', async () => {
    const user = userEvent.setup()
    renderApp('/play')
    await startQuest(user)
    await user.click(screen.getByRole('button', { name: 'Parent Whisper' }))
    await user.type(screen.getByLabelText(/Enter your 4-digit PIN/), '9999')
    await user.click(screen.getByRole('button', { name: 'Unlock' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/doesn’t match/)
    expect(screen.queryByTestId('whisper-panel')).toBeNull()
  })

  it('Parent Whisper +1/-1 silently changes seals', async () => {
    const user = userEvent.setup()
    renderApp('/play')
    await startQuest(user, { pact: '3' })
    await user.click(screen.getByRole('button', { name: 'Parent Whisper' }))
    await user.type(screen.getByLabelText(/Enter your 4-digit PIN/), '1234')
    await user.click(screen.getByRole('button', { name: 'Unlock' }))
    await user.click(await screen.findByRole('button', { name: /Add a seal/ }))
    expect(screen.getByTestId('whisper-count')).toHaveTextContent('1 of 3')
    await user.click(screen.getByRole('button', { name: /Remove a seal/ }))
    expect(screen.getByTestId('whisper-count')).toHaveTextContent('0 of 3')
  })

  it('Complete Quest Now opens the golden gate and reveals a signed Hero Certificate', async () => {
    const user = userEvent.setup()
    renderApp('/play')
    await startQuest(user, { hero: 'Captain Atlas', pact: '3' })
    await user.click(screen.getByRole('button', { name: 'Parent Whisper' }))
    await user.type(screen.getByLabelText(/Enter your 4-digit PIN/), '1234')
    await user.click(screen.getByRole('button', { name: 'Unlock' }))
    await user.click(await screen.findByRole('button', { name: /Complete Quest Now/ }))
    expect(await screen.findByTestId('ritual-opening')).toBeInTheDocument()
    const cert = await screen.findByTestId('certificate', undefined, { timeout: 6000 })
    expect(cert).toHaveTextContent('Captain Atlas')
    expect(cert).toHaveTextContent('Quest Complete! Chapter 2 unlocks on your next visit.')
    expect(screen.getByTestId('seal-id').textContent).toMatch(/^LMK-/)
    expect(screen.getByRole('button', { name: /Share Hero Card/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Save Next-Visit Reminder \(\.ics\)/ })).toBeInTheDocument()
    // the displayed code verifies offline
    const code = (screen.getByLabelText('Verification code') as HTMLTextAreaElement).value
    const r = verifyToken(code)
    expect(r.valid && r.payload.seals).toBe(3)
  }, 15000)

  it('collecting the final seal offers the Golden Seal Gate', async () => {
    const user = userEvent.setup()
    renderApp('/play')
    await startQuest(user, { pact: '3' })
    await winStation(user, 'carousel')
    await user.click(screen.getByRole('button', { name: 'Parent Whisper' }))
    await user.type(screen.getByLabelText(/Enter your 4-digit PIN/), '1234')
    await user.click(screen.getByRole('button', { name: 'Unlock' }))
    await user.click(await screen.findByRole('button', { name: /Add a seal/ }))
    await user.click(screen.getByRole('button', { name: /Add a seal/ }))
    await user.click(screen.getByRole('button', { name: 'Close' }))
    expect(await screen.findByTestId('ritual-ready')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Open the Golden Seal Gate/ }))
    expect(await screen.findByTestId('certificate', undefined, { timeout: 6000 })).toBeInTheDocument()
  }, 15000)
})

describe('Lobby', () => {
  it('renders the Trio, countdown ring, QR code and controls', async () => {
    renderApp('/lobby')
    expect(await screen.findByText('Challenge of the Hour')).toBeInTheDocument()
    expect(screen.getAllByTestId('trio-item')).toHaveLength(3)
    expect(screen.getByTestId('countdown')).toHaveTextContent(/\d\d:\d\d/)
    await waitFor(() => expect(screen.getByTestId('qr').innerHTML).toContain('<svg'))
    expect(screen.getByRole('button', { name: /Fullscreen/ })).toBeInTheDocument()
  })
})

describe('Studio', () => {
  it('lets a manager add a station, auto-suggest a Trio and generate an Ed25519 key', async () => {
    const user = userEvent.setup()
    renderApp('/studio')
    await user.type(await screen.findByLabelText('Venue name (English)'), 'Sunny Arcade')
    const before = screen.getAllByTestId('station-row').length
    await user.click(screen.getByRole('button', { name: /Add station/ }))
    expect(screen.getAllByTestId('station-row')).toHaveLength(before + 1)
    await user.click(screen.getByRole('button', { name: /Suggest a Trio/ }))
    expect(screen.getByText(/Perfect mix/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Generate venue key/ }))
    expect((await screen.findByTestId('key-fp')).textContent).toMatch(/^[0-9A-F]{4}-/)
  })
  it('renders a print poster with a real QR for every station', async () => {
    renderApp('/studio')
    await screen.findByLabelText('Venue name (English)')
    const posters = screen.getAllByTestId('poster')
    expect(posters.length).toBeGreaterThanOrEqual(7)
    await waitFor(() => expect(posters[0].querySelector('[data-testid="qr"] svg')).not.toBeNull())
  })
})
