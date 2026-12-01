import { describe, expect, it } from 'vitest'
import itemsJson from '../data/items.json'
import { parseItems } from './items'

const shipped = [
  'bed',
  'table',
  'chair',
  'sofa',
  'lamp',
  'bookshelf',
  'stove',
  'fridge',
  'rug',
  'plant',
  'wardrobe',
  'desk',
]

describe('items.json', () => {
  it('lists the twelve pieces with a name, size, colour and taste tags', () => {
    const items = parseItems(itemsJson)

    expect(items.map((item) => item.id)).toEqual(shipped)
    for (const item of items) {
      expect(item.name.length).toBeGreaterThan(0)
      expect(item.size.width).toBeGreaterThan(0)
      expect(item.size.height).toBeGreaterThan(0)
      expect(item.colour).toMatch(/^#[0-9a-fA-F]{6}$/)
      expect(item.tags.length).toBeGreaterThan(0)
    }

    const tags = new Set(items.flatMap((item) => item.tags))
    expect(tags).toEqual(new Set(['cozy', 'kitchen', 'books', 'sittable']))
    expect(items.find((item) => item.id === 'bed')?.name).toBe('Bed')
  })

  it('shows a piece added in data, including a new tag, with no special case', () => {
    const items = parseItems({
      items: [
        ...itemsJson.items,
        {
          id: 'mirror',
          name: 'Mirror',
          size: { width: 0.8, height: 1.8 },
          colour: '#88aacc',
          tags: ['cozy', 'quiet'],
        },
      ],
    })

    expect(items).toHaveLength(13)
    expect(items[12]).toMatchObject({ id: 'mirror', name: 'Mirror', tags: ['cozy', 'quiet'] })
  })

  it('rejects a list that is not items.json', () => {
    expect(() => parseItems([])).toThrow(/list of items/)
    expect(() => parseItems({ items: [{ id: 'bed' }] })).toThrow(/needs a name/)
    expect(() =>
      parseItems({
        items: [
          { id: 'bed', name: 'Bed', size: { width: 1, height: 1 }, colour: '#112233', tags: ['cozy'] },
          { id: 'bed', name: 'Other', size: { width: 1, height: 1 }, colour: '#112233', tags: ['cozy'] },
        ],
      }),
    ).toThrow(/repeats the id bed/)
  })
})
