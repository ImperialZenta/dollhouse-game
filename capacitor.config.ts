import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.dollhouse.game',
  appName: 'Dollhouse',
  webDir: 'dist',
  backgroundColor: '#d9d3c7',
  loggingBehavior: 'none',
  zoomEnabled: false,
  android: {
    allowMixedContent: false,
    webContentsDebuggingEnabled: false,
    backgroundColor: '#d9d3c7',
  },
  server: {
    androidScheme: 'https',
    hostname: 'localhost',
  },
  plugins: {
    SystemBars: {
      hidden: true,
      insetsHandling: 'native',
      initialViewportFitValueHint: 'cover',
    },
  },
}

export default config
