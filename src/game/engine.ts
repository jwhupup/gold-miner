import type {
  Decor,
  Effect,
  FloatingText,
  GamePhase,
  GameSnapshot,
  Item,
  ItemType,
  Mode,
  PlayerSnapshot,
  PlayerState,
} from './types'
import { Renderer } from './renderer'
import { createItem, powerOf } from './items'
import { getCompetitiveSpawns, getLevelConfig, isLastLevel } from './levels'
import { hitItem, retractSpeed } from './hook'
import { hookTip, swingAngle } from './miner'
import {
  BOOST_MULTIPLIER,
  COMPETITIVE_TIME,
  EXPLOSION_RADIUS_FRACTION,
  LAUNCH_SPEED,
  MAX_ROPE_HORIZONTAL,
  MAX_ROPE_VERTICAL,
  PIVOT_FRACTION,
  PLAYER_X_FRACTIONS,
  SWING_SPEED,
} from './constants'

function createPlayer(index: 0 | 1): PlayerState {
  return {
    index,
    pivotX: 0,
    swingPhase: index === 0 ? 0 : Math.PI,
    hookAngle: 0,
    hookLength: 0,
    hookPhase: 'swinging',
    grabbed: null,
    score: 0,
    roundScore: 0,
    inventory: { bomb: 0, boost: 0 },
    selected: null,
    boostActive: false,
  }
}

export class Game {
  private canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D
  private renderer: Renderer
  private onSnapshot: (s: GameSnapshot) => void

  private rafId = 0
  private last = 0
  private started = false

  private phase: GamePhase = 'idle'
  private mode: Mode = 'cooperative'
  private paused = false
  private winner: 0 | 1 | 2 | null = null

  private level = 0
  private levelTarget = 0
  private timeLeft = 0

  private w = 0
  private h = 0
  private pivotY = 0
  private maxRope = 0

  private players: [PlayerState, PlayerState] = [createPlayer(0), createPlayer(1)]

  private items: Item[] = []
  private effects: Effect[] = []
  private texts: FloatingText[] = []
  private decor: Decor[] = []
  private nextId = 0

  constructor(canvas: HTMLCanvasElement, onSnapshot: (s: GameSnapshot) => void) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d') as CanvasRenderingContext2D
    this.renderer = new Renderer(this.ctx)
    this.onSnapshot = onSnapshot
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect()
    const dpr = window.devicePixelRatio || 1
    this.canvas.width = Math.max(1, Math.round(rect.width * dpr))
    this.canvas.height = Math.max(1, Math.round(rect.height * dpr))
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    this.w = rect.width
    this.h = rect.height
    this.pivotY = this.h * PIVOT_FRACTION
    this.maxRope = Math.max(
      this.h * MAX_ROPE_VERTICAL,
      this.w * MAX_ROPE_HORIZONTAL,
    )
    for (const p of this.players) {
      p.pivotX = this.w * PLAYER_X_FRACTIONS[p.index]
    }
    this.regenerateDecor()
  }

  startGame(mode: Mode): void {
    this.mode = mode
    this.winner = null
    this.paused = false
    for (const p of this.players) {
      p.score = 0
      p.roundScore = 0
      p.inventory = { bomb: 0, boost: 0 }
      p.selected = 'bomb'
      this.resetHook(p)
    }
    if (mode === 'competitive') {
      this.beginCompetitive()
    } else {
      this.beginLevel(1)
    }
  }

  restart(): void {
    this.startGame(this.mode)
  }

  backToMenu(): void {
    this.phase = 'idle'
    this.paused = false
    this.winner = null
    this.items = []
    this.effects = []
    for (const p of this.players) {
      this.resetHook(p)
    }
    this.emit()
  }

  nextLevel(): void {
    if (this.mode === 'cooperative' && this.phase === 'levelComplete') {
      this.beginLevel(this.level + 1)
    }
  }

  launch(index: 0 | 1): void {
    if (this.phase !== 'playing' || this.paused) return
    const p = this.players[index]
    if (p.hookPhase === 'swinging') {
      p.hookPhase = 'launching'
    }
  }

  switchItem(index: 0 | 1): void {
    const p = this.players[index]
    p.selected = p.selected === 'bomb' ? 'boost' : 'bomb'
  }

  useItem(index: 0 | 1): void {
    if (this.phase !== 'playing' || this.paused) return
    const p = this.players[index]
    if (!p.selected || p.inventory[p.selected] <= 0) return

    if (p.selected === 'bomb') {
      if (p.hookPhase === 'retracting' && p.grabbed) {
        const item = p.grabbed
        p.grabbed = null
        p.inventory.bomb -= 1
        this.addEffect(item.x, item.y, 70, '#ff7a4d')
        p.hookLength = 0
        p.hookPhase = 'swinging'
      }
    } else if (p.selected === 'boost') {
      p.inventory.boost -= 1
      p.boostActive = true
    }
  }

  togglePause(): void {
    if (this.phase !== 'playing') return
    this.paused = !this.paused
  }

  destroy(): void {
    cancelAnimationFrame(this.rafId)
    this.started = false
  }

  private resetHook(p: PlayerState): void {
    p.swingPhase = p.index === 0 ? 0 : Math.PI
    p.hookAngle = 0
    p.hookLength = 0
    p.hookPhase = 'swinging'
    p.grabbed = null
    p.boostActive = false
  }

  private beginCompetitive(): void {
    this.level = 0
    this.levelTarget = 0
    this.timeLeft = COMPETITIVE_TIME
    this.items = this.generateItems(getCompetitiveSpawns())
    this.effects = []
    this.phase = 'playing'
    this.ensureLoop()
    this.emit()
  }

  private beginLevel(level: number): void {
    this.level = level
    const cfg = getLevelConfig(level)
    this.levelTarget = cfg.target
    this.timeLeft = cfg.time
    this.items = this.generateItems(cfg.spawns)
    this.effects = []
    for (const p of this.players) {
      p.roundScore = 0
      this.resetHook(p)
    }
    this.phase = 'playing'
    this.ensureLoop()
    this.emit()
  }

  private ensureLoop(): void {
    if (!this.started) {
      this.started = true
      this.last = performance.now()
      this.rafId = requestAnimationFrame(this.loop)
    }
  }

  private generateItems(spawns: Partial<Record<ItemType, number>>): Item[] {
    const items: Item[] = []
    const minX = this.w * 0.07
    const maxX = this.w * 0.93
    const minY = this.pivotY + this.h * 0.12
    const maxY = this.h * 0.94

    const types: ItemType[] = []
    for (const [type, count] of Object.entries(spawns) as [ItemType, number][]) {
      for (let i = 0; i < count; i++) types.push(type)
    }
    for (let i = types.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[types[i], types[j]] = [types[j], types[i]]
    }

    for (const type of types) {
      let x = 0
      let y = 0
      let placed = false
      for (let attempt = 0; attempt < 60 && !placed; attempt++) {
        x = minX + Math.random() * (maxX - minX)
        y = minY + Math.random() * (maxY - minY)
        placed = items.every((it) => {
          const dx = it.x - x
          const dy = it.y - y
          return Math.hypot(dx, dy) > it.radius + 46
        })
      }
      items.push(createItem(type, x, y, this.nextId++))
    }
    return items
  }

  private regenerateDecor(): void {
    const decor: Decor[] = []
    const count = Math.round((this.w * this.h) / 16000)
    const soilDepth = Math.max(1, this.h - this.pivotY)
    for (let i = 0; i < count; i++) {
      decor.push({
        x: Math.random() * this.w,
        y: this.pivotY + Math.random() * soilDepth,
        r: 1.5 + Math.random() * 4,
        shade: Math.random(),
      })
    }
    this.decor = decor
  }

  private loop = (t: number): void => {
    const dt = Math.min((t - this.last) / 1000, 0.05)
    this.last = t
    this.update(dt)
    this.render()
    this.emit()
    this.rafId = requestAnimationFrame(this.loop)
  }

  private update(dt: number): void {
    this.updateEffects(dt)
    this.updateTexts(dt)
    if (this.paused || this.phase !== 'playing') return

    this.timeLeft -= dt
    if (this.timeLeft <= 0) {
      this.timeLeft = 0
      this.onTimeUp()
      return
    }

    for (const p of this.players) {
      this.updatePlayer(p, dt)
    }
  }

  private updatePlayer(p: PlayerState, dt: number): void {
    if (p.hookPhase === 'swinging') {
      p.swingPhase += dt * SWING_SPEED
      p.hookAngle = swingAngle(p.swingPhase)
    } else if (p.hookPhase === 'launching') {
      p.hookLength += dt * LAUNCH_SPEED
      const tip = hookTip(p.pivotX, this.pivotY, p.hookAngle, p.hookLength)
      const hit = hitItem(tip.x, tip.y, this.items)
      if (hit) {
        if (hit.type === 'tnt') {
          this.explode(hit)
        } else {
          p.grabbed = hit
          this.items = this.items.filter((it) => it.id !== hit.id)
        }
        p.hookPhase = 'retracting'
      } else if (
        p.hookLength >= this.maxRope ||
        tip.y > this.h + 20 ||
        tip.x < -20 ||
        tip.x > this.w + 20
      ) {
        p.hookPhase = 'retracting'
      }
    } else if (p.hookPhase === 'retracting') {
      const weight = p.grabbed ? p.grabbed.weight : 1
      const boost = p.boostActive ? BOOST_MULTIPLIER : 1
      p.hookLength -= dt * retractSpeed(weight, boost)
      if (p.grabbed) {
        const tip = hookTip(p.pivotX, this.pivotY, p.hookAngle, p.hookLength)
        p.grabbed.x = tip.x
        p.grabbed.y = tip.y
      }
      if (p.hookLength <= 0) {
        p.hookLength = 0
        this.deliver(p)
      }
    }
  }

  private deliver(p: PlayerState): void {
    const item = p.grabbed
    p.grabbed = null
    if (item) {
      let text = ''
      let color = '#ffe27a'
      const power = powerOf(item.type)
      if (power) {
        p.inventory[power] += 1
        this.addEffect(item.x, item.y, 40, '#5ad4ff')
        if (power === 'bomb') {
          text = '炸药 +1'
          color = '#5aa0ff'
        } else {
          text = '加速 +1'
          color = '#5fe08a'
        }
      } else {
        p.score += item.value
        p.roundScore += item.value
        this.addEffect(item.x, item.y, 40, '#ffe27a')
        text = `+${item.value}`
        color = '#ffe27a'
      }
      this.addText(p.pivotX, this.pivotY - 50, text, color)
    }
    p.hookPhase = 'swinging'
    p.boostActive = false

    if (this.mode === 'cooperative' && this.combinedRound() >= this.levelTarget) {
      this.levelComplete()
    }
  }

  private explode(tnt: Item, chain: Set<number> = new Set<number>()): void {
    if (chain.has(tnt.id)) return
    chain.add(tnt.id)
    const radius = Math.min(this.w, this.h) * EXPLOSION_RADIUS_FRACTION
    const inRange = this.items.filter(
      (it) => Math.hypot(it.x - tnt.x, it.y - tnt.y) <= radius + it.radius,
    )
    this.items = this.items.filter(
      (it) => Math.hypot(it.x - tnt.x, it.y - tnt.y) > radius + it.radius,
    )
    for (const p of this.players) {
      if (
        p.grabbed &&
        Math.hypot(p.grabbed.x - tnt.x, p.grabbed.y - tnt.y) <=
          radius + p.grabbed.radius
      ) {
        p.grabbed = null
      }
    }
    this.addEffect(tnt.x, tnt.y, radius, '#ff7a4d')
    this.addEffect(tnt.x, tnt.y, radius * 0.5, '#ffe27a')
    for (const it of inRange) {
      if (it.type === 'tnt' && it.id !== tnt.id) {
        this.explode(it, chain)
      }
    }
  }

  private combinedRound(): number {
    return this.players[0].roundScore + this.players[1].roundScore
  }

  private levelComplete(): void {
    if (isLastLevel(this.level)) {
      this.phase = 'victory'
    } else {
      this.phase = 'levelComplete'
    }
  }

  private onTimeUp(): void {
    if (this.mode === 'cooperative') {
      this.phase =
        this.combinedRound() >= this.levelTarget ? 'levelComplete' : 'gameOver'
    } else {
      const a = this.players[0].score
      const b = this.players[1].score
      this.winner = a > b ? 0 : b > a ? 1 : 2
      this.phase = 'gameOver'
    }
  }

  private addEffect(x: number, y: number, radius: number, color: string): void {
    this.effects.push({ x, y, radius, ttl: 0.5, max: 0.5, color })
  }

  private addText(x: number, y: number, text: string, color: string): void {
    this.texts.push({ text, x, y, ttl: 1.1, max: 1.1, color })
  }

  private updateEffects(dt: number): void {
    if (this.effects.length === 0) return
    this.effects = this.effects.filter((e) => (e.ttl -= dt) > 0)
  }

  private updateTexts(dt: number): void {
    if (this.texts.length === 0) return
    this.texts = this.texts.filter((t) => (t.ttl -= dt) > 0)
  }

  private render(): void {
    this.renderer.draw({
      w: this.w,
      h: this.h,
      pivotY: this.pivotY,
      players: this.players.map((p) => ({
        index: p.index,
        pivotX: p.pivotX,
        hookAngle: p.hookAngle,
        hookLength: p.hookLength,
        hookPhase: p.hookPhase,
        grabbed: p.grabbed,
      })),
      items: this.items,
      decor: this.decor,
      effects: this.effects,
      texts: this.texts,
    })
  }

  private toSnapshot(p: PlayerState): PlayerSnapshot {
    return {
      index: p.index,
      score: p.score,
      roundScore: p.roundScore,
      inventory: { bomb: p.inventory.bomb, boost: p.inventory.boost },
      selected: p.selected,
      boostActive: p.boostActive,
    }
  }

  private emit(): void {
    this.onSnapshot({
      phase: this.phase,
      mode: this.mode,
      level: this.level,
      levelTarget: this.levelTarget,
      combinedScore: this.combinedRound(),
      timeLeft: Math.ceil(this.timeLeft),
      players: [this.toSnapshot(this.players[0]), this.toSnapshot(this.players[1])],
      winner: this.winner,
      paused: this.paused,
    })
  }
}
