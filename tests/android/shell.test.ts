import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'

const root = join(dirname(fileURLToPath(import.meta.url)), '../..')

function read(relativePath: string): string {
  return readFileSync(join(root, relativePath), 'utf8')
}

it('wraps the Vite production build as a Capacitor Android app', () => {
  const config = read('capacitor.config.ts')
  expect(config).toContain("appId: 'com.dollhouse.game'")
  expect(config).toContain("appName: 'Dollhouse'")
  expect(config).toContain("webDir: 'dist'")
  expect(config).toContain("androidScheme: 'https'")
  expect(config).toContain('hidden: true')
  expect(read('package.json')).toContain('"android:apk"')
})

it('lets the tablet rotate so the turn-sideways prompt can still appear', () => {
  const manifest = read('android/app/src/main/AndroidManifest.xml')
  expect(manifest).toContain('android:screenOrientation="fullSensor"')
  expect(manifest).toContain('android:allowBackup="false"')
  expect(manifest).not.toContain('android:screenOrientation="portrait"')
  expect(manifest).not.toContain('android:screenOrientation="landscape"')
})

it('hides the system bars so the installed app plays fullscreen', () => {
  const activity = read('android/app/src/main/java/com/dollhouse/game/MainActivity.java')
  expect(activity).toContain('hideSystemBars')
  expect(activity).toContain('BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE')
  expect(activity).toContain('SYSTEM_UI_FLAG_IMMERSIVE_STICKY')
})

it('bundles the illustrated furniture files with the web build', () => {
  expect(read('src/furniture/art.ts')).toContain('/assets/furniture/')
  expect(existsSync(join(root, 'public/assets/furniture/chair.png'))).toBe(true)
  expect(existsSync(join(root, 'public/assets/furniture/chair-tint.png'))).toBe(true)
})
