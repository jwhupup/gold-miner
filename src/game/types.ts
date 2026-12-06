export type GamePhase =
  | 'idle'
  | 'playing'
  | 'levelComplete'
  | 'gameOver'
  | 'victory'

export type Mode = 'competitive' | 'cooperative'

export type HookPhase = 'swinging' | 'launching' | 'retracting'

export type PowerType = 'bomb' | 'boost'

export type ItemType =
  | 'gold-small'
  | 'gold-medium'
  | 'gold-large'
  | 'gold-giant'
  | 'diamond'
  | 'stone-small'
  | 'stone-large'
  | 'bag'
  | 'tnt'
  | 'power-bomb'
  | 'power-boost'

export interface ItemDef {
  type: ItemType
  radius: number
  weight: number
  value: number
  color: string
}

export interface Item {
  id: number
  type: ItemType
  x: number
  y: number
  radius: number
  weight: number
  value: number
  seed: number
}

export interface PlayerState {
  index: 0 | 1
  pivotX: number
  swingPhase: number
  hookAngle: number
  hookLength: number
  hookPhase: HookPhase
  grabbed: Item | null
  score: number
  roundScore: number
  inventory: Record<PowerType, number>
  selected: PowerType | null
  boostActive: boolean
}

export interface PlayerSnapshot {
  index: 0 | 1
  score: number
  roundScore: number
  inventory: Record<PowerType, number>
  selected: PowerType | null
  boostActive: boolean
}

export interface GameSnapshot {
  phase: GamePhase
  mode: Mode
  level: number
  levelTarget: number
  combinedScore: number
  timeLeft: number
  players: [PlayerSnapshot, PlayerSnapshot]
  winner: 0 | 1 | 2 | null
  paused: boolean
}

export interface Decor {
  x: number
  y: number
  r: number
  shade: number
}

export interface Effect {
  x: number
  y: number
  radius: number
  ttl: number
  max: number
  color: string
}

export interface FloatingText {
  text: string
  x: number
  y: number
  ttl: number
  max: number
  color: string
}
