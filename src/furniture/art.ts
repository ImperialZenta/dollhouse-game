/**
 * Furniture drawings live under public/assets/furniture/.
 * Each catalog id has a base PNG and a tint mask. A missing base falls
 * back to the grey-box rectangle. The mask is drawn only after a swatch.
 */

export const FURNITURE_ART_DIR = '/assets/furniture'

export function furnitureBaseKey(itemId: string): string {
  return `furniture-art-${itemId}`
}

export function furnitureTintKey(itemId: string): string {
  return `furniture-art-${itemId}-tint`
}

export function furnitureBasePath(itemId: string): string {
  return `${FURNITURE_ART_DIR}/${itemId}.png`
}

export function furnitureTintPath(itemId: string): string {
  return `${FURNITURE_ART_DIR}/${itemId}-tint.png`
}
