/**
 * Headless Chromium draws WebGL with SwiftShader. Canvas antialiasing on that
 * software path makes each frame long enough that Playwright layout checks wait
 * behind the game loop, and a long smoke check can hit the 60-second test budget.
 * A tablet GPU keeps antialiasing. Software WebGL turns it off.
 */

const SOFTWARE_WEBGL = /swiftshader|llvmpipe|softpipe|software rasterizer/i

export function isSoftwareWebGL(rendererName: string): boolean {
  return SOFTWARE_WEBGL.test(rendererName)
}

export function readWebGLRendererName(
  createCanvas: () => HTMLCanvasElement = () => document.createElement('canvas'),
): string {
  try {
    const canvas = createCanvas()
    const gl = canvas.getContext('webgl')
    if (!gl) {
      return ''
    }
    const debug = gl.getExtension('WEBGL_debug_renderer_info')
    if (!debug) {
      return ''
    }
    const name = gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)
    return typeof name === 'string' ? name : ''
  } catch {
    return ''
  }
}

export function softwareWebGLAntialias(rendererName: string = readWebGLRendererName()): boolean {
  return !isSoftwareWebGL(rendererName)
}
