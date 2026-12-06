import { BASE_RETRACT_SPEED, HOOK_RADIUS, WEIGHT_FACTOR } from './constants'
import type { Item } from './types'

export function retractSpeed(weight: number, boostMultiplier = 1): number {
  return (BASE_RETRACT_SPEED / (1 + (weight - 1) * WEIGHT_FACTOR)) * boostMultiplier
}

export function hitItem(tipX: number, tipY: number, items: Item[]): Item | null {
  for (const item of items) {
    const dx = item.x - tipX
    const dy = item.y - tipY
    const dist = Math.hypot(dx, dy)
    if (dist <= item.radius + HOOK_RADIUS) {
      return item
    }
  }
  return null
}
