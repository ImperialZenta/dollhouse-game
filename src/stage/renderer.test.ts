import { describe, expect, it } from 'vitest'
import { isSoftwareWebGL, softwareWebGLAntialias } from './renderer'

describe('software WebGL renderer choice', () => {
  it('treats SwiftShader and other software GL names as software', () => {
    expect(
      isSoftwareWebGL(
        'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)',
      ),
    ).toBe(true)
    expect(isSoftwareWebGL('llvmpipe (LLVM 15.0.7, 256 bits)')).toBe(true)
    expect(isSoftwareWebGL('Mali-G78')).toBe(false)
    expect(isSoftwareWebGL('')).toBe(false)
  })

  it('turns canvas antialiasing off only for software WebGL', () => {
    expect(softwareWebGLAntialias('SwiftShader')).toBe(false)
    expect(softwareWebGLAntialias('Adreno (TM) 730')).toBe(true)
  })
})
