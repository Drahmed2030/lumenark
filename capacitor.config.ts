import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.aureliadigital.lumenark',
  appName: 'LUMENARK',
  webDir: 'dist',
  backgroundColor: '#070B14',
  ios: {
    contentInset: 'never',
    backgroundColor: '#070B14',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      launchAutoHide: true,
      backgroundColor: '#070B14',
      showSpinner: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#070B14',
    },
  },
}

export default config
