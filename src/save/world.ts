/**
 * The live wardrobe and house a save is checked against.
 * Kept out of progress.ts so a Node test can import the save helpers
 * without loading JSON modules.
 */
import dollJson from '../data/doll.json'
import itemsJson from '../data/items.json'
import looksJson from '../data/looks.json'
import roomsJson from '../data/rooms.json'
import upgradesJson from '../data/upgrades.json'
import { parseLooks } from '../doll/looks'
import { parseItems } from '../furniture/items'
import { parseHouse } from '../house/layout'
import { parseUpgrades } from '../house/shop'
import type { SaveWorld } from './progress'

export function gameSaveWorld(): SaveWorld {
  return {
    body: dollJson.colours.body,
    catalog: parseLooks(looksJson),
    rooms: parseHouse(roomsJson).rooms.map((room) => ({
      id: room.id,
      width: room.size.width,
      locked: room.locked,
    })),
    items: parseItems(itemsJson).map((item) => ({ id: item.id, width: item.size.width })),
    upgrades: parseUpgrades(upgradesJson).map((upgrade) => upgrade.id),
  }
}
