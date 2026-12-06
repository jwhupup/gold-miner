import type { Item, ItemDef, ItemType, PowerType } from './types'
import { BAG_MAX_VALUE, BAG_MIN_VALUE } from './constants'

export const ITEM_DEFS: Record<ItemType, ItemDef> = {
  'gold-small': { type: 'gold-small', radius: 12, weight: 1, value: 25, color: '#f6c945' },
  'gold-medium': { type: 'gold-medium', radius: 22, weight: 2, value: 60, color: '#eeb82f' },
  'gold-large': { type: 'gold-large', radius: 34, weight: 3, value: 150, color: '#e8a60f' },
  'gold-giant': { type: 'gold-giant', radius: 44, weight: 9, value: 500, color: '#f0a512' },
  diamond: { type: 'diamond', radius: 10, weight: 2, value: 600, color: '#7fd4ff' },
  'stone-small': { type: 'stone-small', radius: 14, weight: 4, value: 15, color: '#8b8b8f' },
  'stone-large': { type: 'stone-large', radius: 30, weight: 8, value: 40, color: '#70747a' },
  bag: { type: 'bag', radius: 18, weight: 2, value: 0, color: '#a06a3c' },
  tnt: { type: 'tnt', radius: 14, weight: 1, value: 0, color: '#d84b3f' },
  'power-bomb': { type: 'power-bomb', radius: 14, weight: 1, value: 0, color: '#1a1a1a' },
  'power-boost': { type: 'power-boost', radius: 14, weight: 1, value: 0, color: '#5fe08a' },
}

export function createItem(type: ItemType, x: number, y: number, id: number): Item {
  const def = ITEM_DEFS[type]
  let value = def.value
  if (type === 'bag') {
    value = Math.floor(BAG_MIN_VALUE + Math.random() * (BAG_MAX_VALUE - BAG_MIN_VALUE))
  }
  return {
    id,
    type,
    x,
    y,
    radius: def.radius,
    weight: def.weight,
    value,
    seed: Math.random(),
  }
}

export function powerOf(itemType: ItemType): PowerType | null {
  if (itemType === 'power-bomb') return 'bomb'
  if (itemType === 'power-boost') return 'boost'
  return null
}
