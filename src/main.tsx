import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App'
import AccessGate from './components/AccessGate'
import { I18nProvider } from './i18n'
import { ThemeProvider } from './theme'
import { VenueProvider } from './venueContext'
import { initNativeShell } from './lib/native'

void initNativeShell('midnight')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <I18nProvider>
        <ThemeProvider>
          <VenueProvider>
            <AccessGate>
              <App />
            </AccessGate>
          </VenueProvider>
        </ThemeProvider>
      </I18nProvider>
    </BrowserRouter>
  </StrictMode>,
)

if ('serviceWorker' in navigator && import.meta.env.PROD && window.location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => undefined)
  })
}
