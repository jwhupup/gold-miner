import type { ItemType } from './types'
import { TOTAL_LEVELS } from './constants'

export interface LevelConfig {
  target: number
  time: number
  spawns: Partial<Record<ItemType, number>>
}

export function getLevelConfig(level: number): LevelConfig {
  const target = Math.round(300 * Math.pow(1.22, level - 1) * 1.6)
  const time = 40
  const spawns: Partial<Record<ItemType, number>> = {
    'gold-small': 5 + level,
    'gold-medium': 3 + Math.floor(level / 2),
    'gold-large': Math.max(1, Math.floor(level / 3)),
    'gold-giant': 2 + Math.floor(Math.random() * 3),
    diamond: 2 + Math.floor(level / 2),
    'stone-small': 2 + Math.floor(level / 2),
    'stone-large': 1 + Math.floor(level / 2),
    bag: 1 + Math.floor(level / 3),
    tnt: level >= 2 ? Math.min(3, Math.floor(level / 2)) : 0,
    'power-bomb': 2 + Math.floor(level / 3),
    'power-boost': 1 + Math.floor(level / 6),
  }
  return { target, time, spawns }
}

export function isLastLevel(level: number): boolean {
  return level >= TOTAL_LEVELS
}

export function getCompetitiveSpawns(): Partial<Record<ItemType, number>> {
  return {
    'gold-small': 14,
    'gold-medium': 10,
    'gold-large': 6,
    'gold-giant': 2 + Math.floor(Math.random() * 3),
    diamond: 8,
    'stone-small': 6,
    'stone-large': 4,
    bag: 4,
    tnt: 4,
    'power-bomb': 8,
    'power-boost': 2,
  }
}
