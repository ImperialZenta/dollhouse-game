/**
 * Illustrated furniture files under public/assets/furniture/.
 *
 * Each catalog id has a natural base PNG and a greyscale tint mask.
 * Load with HTMLImageElement so Phaser does not mint blob URLs while the
 * doll maker is opening. A missing file leaves that texture unset, and the
 * grey-box rectangle stays as the fallback.
 */

export function furnitureBaseKey(itemId: string): string {
  return `furniture-art-${itemId}`
}

export function furnitureTintKey(itemId: string): string {
  return `furniture-art-${itemId}-tint`
}

export function furnitureArtUrl(itemId: string, tint = false): string {
  return `/assets/furniture/${itemId}${tint ? '-tint' : ''}.png`
}

export function loadHtmlImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image()
    image.onload = () => {
      resolve(image)
    }
    image.onerror = () => {
      resolve(null)
    }
    image.src = url
  })
}

export interface TextureSink {
  textures: {
    exists(key: string): boolean
    addImage(key: string, source: HTMLImageElement): unknown
  }
}

async function addLoadedImage(scene: TextureSink, key: string, url: string): Promise<void> {
  if (scene.textures.exists(key)) {
    return
  }
  const image = await loadHtmlImage(url)
  if (!image || scene.textures.exists(key)) {
    return
  }
  scene.textures.addImage(key, image)
}

/** Load every catalog pair. Missing files are skipped so play can fall back. */
export async function loadFurnitureTextures(scene: TextureSink, itemIds: readonly string[]): Promise<void> {
  const jobs: Promise<void>[] = []
  for (const itemId of itemIds) {
    jobs.push(addLoadedImage(scene, furnitureBaseKey(itemId), furnitureArtUrl(itemId)))
    jobs.push(addLoadedImage(scene, furnitureTintKey(itemId), furnitureArtUrl(itemId, true)))
  }
  await Promise.all(jobs)
}

export function furnitureArtReady(scene: TextureSink, itemId: string): boolean {
  return scene.textures.exists(furnitureBaseKey(itemId))
}
