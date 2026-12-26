import { Capacitor } from '@capacitor/core'
import { StatusBar, Style } from '@capacitor/status-bar'
import { SplashScreen } from '@capacitor/splash-screen'

export function isNativeApp(): boolean {
  try {
    return Capacitor.isNativePlatform()
  } catch {
    return false
  }
}

export async function initNativeShell(theme: 'midnight' | 'daylight' = 'midnight'): Promise<void> {
  if (!isNativeApp()) return
  try {
    await StatusBar.setStyle({ style: theme === 'midnight' ? Style.Dark : Style.Light })
  } catch {
    /* ignore */
  }
  try {
    await SplashScreen.hide({ fadeOutDuration: 280 })
  } catch {
    /* ignore */
  }
}
