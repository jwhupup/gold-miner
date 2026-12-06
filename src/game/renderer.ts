import type { Decor, Effect, FloatingText, HookPhase, Item } from './types'

export interface PlayerDrawState {
  index: 0 | 1
  pivotX: number
  hookAngle: number
  hookLength: number
  hookPhase: HookPhase
  grabbed: Item | null
}

export interface DrawInput {
  w: number
  h: number
  pivotY: number
  players: PlayerDrawState[]
  items: Item[]
  decor: Decor[]
  effects: Effect[]
  texts: FloatingText[]
}

export class Renderer {
  private ctx: CanvasRenderingContext2D

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx
  }

  draw(input: DrawInput): void {
    const ctx = this.ctx
    ctx.clearRect(0, 0, input.w, input.h)
    this.drawBackground(ctx, input)
    this.drawItems(ctx, input.items)
    for (const p of input.players) {
      this.drawMiner(ctx, p.pivotX, input.pivotY, p.index)
      const tip = this.tipPoint(input.pivotY, p)
      this.drawRope(ctx, p.pivotX, input.pivotY, tip.x, tip.y)
      if (p.grabbed) {
        this.drawItem(ctx, p.grabbed)
      }
      this.drawHook(ctx, tip.x, tip.y, p.hookAngle, p.hookPhase)
    }
    this.drawEffects(ctx, input.effects)
    this.drawTexts(ctx, input.texts)
  }

  private tipPoint(
    pivotY: number,
    p: PlayerDrawState,
  ): { x: number; y: number } {
    return {
      x: p.pivotX + Math.sin(p.hookAngle) * p.hookLength,
      y: pivotY + Math.cos(p.hookAngle) * p.hookLength,
    }
  }

  private drawBackground(
    ctx: CanvasRenderingContext2D,
    input: DrawInput,
  ): void {
    const { w, h, pivotY } = input

    const sky = ctx.createLinearGradient(0, 0, 0, pivotY)
    sky.addColorStop(0, '#5fa8dd')
    sky.addColorStop(1, '#cfeaff')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, w, pivotY)

    ctx.save()
    const sunX = w * 0.85
    const sunY = pivotY * 0.5
    const sunR = Math.min(w, h) * 0.045
    const glow = ctx.createRadialGradient(sunX, sunY, sunR * 0.3, sunX, sunY, sunR * 2.6)
    glow.addColorStop(0, 'rgba(255,244,196,0.9)')
    glow.addColorStop(1, 'rgba(255,244,196,0)')
    ctx.fillStyle = glow
    ctx.fillRect(sunX - sunR * 2.6, sunY - sunR * 2.6, sunR * 5.2, sunR * 5.2)
    ctx.fillStyle = '#fff3c4'
    ctx.beginPath()
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()

    const soil = ctx.createLinearGradient(0, pivotY, 0, h)
    soil.addColorStop(0, '#4a3520')
    soil.addColorStop(0.5, '#3a2a18')
    soil.addColorStop(1, '#241708')
    ctx.fillStyle = soil
    ctx.fillRect(0, pivotY, w, h - pivotY)

    ctx.fillStyle = '#7fb95a'
    ctx.fillRect(0, pivotY - 4, w, 8)
    ctx.fillStyle = '#6e4a2b'
    ctx.fillRect(0, pivotY + 4, w, 6)

    ctx.save()
    ctx.globalAlpha = 0.35
    for (const d of input.decor) {
      ctx.fillStyle = d.shade > 0.5 ? '#241708' : '#5a3f22'
      ctx.beginPath()
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }

  private drawItems(ctx: CanvasRenderingContext2D, items: Item[]): void {
    for (const item of items) {
      this.drawItem(ctx, item)
    }
  }

  private drawItem(ctx: CanvasRenderingContext2D, item: Item): void {
    switch (item.type) {
      case 'gold-small':
      case 'gold-medium':
      case 'gold-large':
      case 'gold-giant':
        this.drawNugget(ctx, item.x, item.y, item.radius, item.type, item.seed)
        return
      case 'diamond':
        this.drawDiamond(ctx, item.x, item.y, item.radius)
        return
      case 'stone-small':
      case 'stone-large':
        this.drawStone(ctx, item.x, item.y, item.radius, item.type, item.seed)
        return
      case 'bag':
        this.drawBag(ctx, item.x, item.y, item.radius)
        return
      case 'tnt':
        this.drawTnt(ctx, item.x, item.y)
        return
      case 'power-bomb':
        this.drawPowerBomb(ctx, item.x, item.y)
        return
      case 'power-boost':
        this.drawPowerBoost(ctx, item.x, item.y)
        return
    }
  }

  private hash(seed: number, i: number): number {
    const s = Math.sin(seed * 91.17 + i * 12.9898) * 43758.5453
    return s - Math.floor(s)
  }

  private drawNugget(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    type: Item['type'],
    seed: number,
  ): void {
    const colors: Record<string, [string, string]> = {
      'gold-small': ['#ffe27a', '#e8a60f'],
      'gold-medium': ['#ffd54f', '#d99a06'],
      'gold-large': ['#ffc53d', '#c8860a'],
      'gold-giant': ['#ffd34d', '#e09600'],
    }
    const [light, dark] = colors[type] ?? colors['gold-small']
    ctx.save()
    ctx.beginPath()
    const segments = 7 + Math.floor(this.hash(seed, 1) * 3)
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2 - Math.PI / 2
      const lump = 0.72 + this.hash(seed, i + 2) * 0.33
      const px = x + Math.cos(a) * r * lump
      const py = y + Math.sin(a) * r * lump
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.closePath()
    const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r)
    grad.addColorStop(0, light)
    grad.addColorStop(1, dark)
    ctx.fillStyle = grad
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.55)'
    ctx.beginPath()
    ctx.ellipse(x - r * 0.28, y - r * 0.32, r * 0.28, r * 0.16, -0.6, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  private drawDiamond(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
    ctx.save()
    ctx.translate(x, y)
    const table = r * 0.45
    const girdle = r * 1.0
    const topY = -r * 0.8
    const girdleY = -r * 0.3
    const culetY = r * 1.0

    const grad = ctx.createLinearGradient(-girdle, topY, girdle, culetY)
    grad.addColorStop(0, '#e8fbff')
    grad.addColorStop(0.45, '#7fd4ff')
    grad.addColorStop(1, '#2f9fd6')

    ctx.beginPath()
    ctx.moveTo(-table, topY)
    ctx.lineTo(table, topY)
    ctx.lineTo(girdle, girdleY)
    ctx.lineTo(0, culetY)
    ctx.lineTo(-girdle, girdleY)
    ctx.closePath()
    ctx.fillStyle = grad
    ctx.fill()

    ctx.strokeStyle = 'rgba(255,255,255,0.85)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(-girdle, girdleY)
    ctx.lineTo(girdle, girdleY)
    ctx.moveTo(-table, topY)
    ctx.lineTo(girdle, girdleY)
    ctx.moveTo(table, topY)
    ctx.lineTo(-girdle, girdleY)
    ctx.moveTo(-girdle, girdleY)
    ctx.lineTo(0, culetY)
    ctx.moveTo(girdle, girdleY)
    ctx.lineTo(0, culetY)
    ctx.stroke()
    ctx.restore()
  }

  private drawStone(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    type: Item['type'],
    seed: number,
  ): void {
    ctx.save()
    if (type === 'stone-large') {
      const grad = ctx.createLinearGradient(x - r, y - r, x + r, y + r)
      grad.addColorStop(0, '#a6a9ad')
      grad.addColorStop(1, '#54575c')
      ctx.fillStyle = grad
      ctx.beginPath()
      const segments = 7 + Math.floor(this.hash(seed, 1) * 4)
      for (let i = 0; i < segments; i++) {
        const a = (i / segments) * Math.PI * 2 - Math.PI / 2
        const lump = 0.7 + this.hash(seed, i + 2) * 0.42
        const px = x + Math.cos(a) * r * lump
        const py = y + Math.sin(a) * r * lump
        if (i === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
      ctx.closePath()
      ctx.fill()
      ctx.strokeStyle = 'rgba(0,0,0,0.3)'
      ctx.lineWidth = 2
      ctx.stroke()

      ctx.fillStyle = 'rgba(255,255,255,0.16)'
      ctx.beginPath()
      ctx.moveTo(x - r * 0.55, y - r * 0.4)
      ctx.lineTo(x - r * 0.1, y - r * 0.55)
      ctx.lineTo(x + r * 0.05, y - r * 0.15)
      ctx.lineTo(x - r * 0.35, y + r * 0.05)
      ctx.closePath()
      ctx.fill()

      ctx.strokeStyle = 'rgba(0,0,0,0.18)'
      ctx.lineWidth = 1.5
      for (let c = 0; c < 2; c++) {
        const a0 = this.hash(seed, c + 10) * Math.PI * 2
        const a1 = a0 + 0.4 + this.hash(seed, c + 20) * 0.5
        ctx.beginPath()
        ctx.moveTo(x + Math.cos(a0) * r * 0.15, y + Math.sin(a0) * r * 0.15)
        ctx.lineTo(x + Math.cos(a1) * r * 0.75, y + Math.sin(a1) * r * 0.75)
        ctx.stroke()
      }
    } else {
      const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r)
      grad.addColorStop(0, '#a6a9ad')
      grad.addColorStop(1, '#5d6066')
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'
      ctx.lineWidth = 2
      ctx.stroke()
      ctx.fillStyle = 'rgba(255,255,255,0.35)'
      ctx.beginPath()
      ctx.ellipse(x - r * 0.3, y - r * 0.35, r * 0.3, r * 0.16, -0.7, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }

  private drawBag(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
    ctx.save()
    ctx.translate(x, y)

    const grad = ctx.createLinearGradient(-r, -r, r, r)
    grad.addColorStop(0, '#d29a6b')
    grad.addColorStop(0.55, '#a06a3c')
    grad.addColorStop(1, '#6f4320')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.moveTo(-r * 0.5, -r * 0.6)
    ctx.quadraticCurveTo(-r * 1.35, -r * 0.15, -r * 1.0, r * 0.5)
    ctx.quadraticCurveTo(-r * 0.7, r * 1.05, 0, r * 1.05)
    ctx.quadraticCurveTo(r * 0.7, r * 1.05, r * 1.0, r * 0.5)
    ctx.quadraticCurveTo(r * 1.35, -r * 0.15, r * 0.5, -r * 0.6)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'
    ctx.lineWidth = 2
    ctx.stroke()

    ctx.fillStyle = '#5d3417'
    ctx.fillRect(-r * 0.6, -r * 0.68, r * 1.2, r * 0.24)
    ctx.fillStyle = 'rgba(255,255,255,0.18)'
    ctx.fillRect(-r * 0.6, -r * 0.68, r * 1.2, r * 0.08)

    ctx.fillStyle = '#4a2a12'
    ctx.beginPath()
    ctx.arc(0, -r * 0.82, r * 0.2, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#5d3417'
    ctx.beginPath()
    ctx.ellipse(-r * 0.4, -r * 0.86, r * 0.26, r * 0.14, -0.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(r * 0.4, -r * 0.86, r * 0.26, r * 0.14, 0.5, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#ffd54f'
    ctx.font = `bold ${Math.round(r * 0.8)}px system-ui, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('$', 0, r * 0.15)

    ctx.restore()
  }

  private drawTnt(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(0.35)
    for (const ox of [-9, 0, 9]) {
      const g = ctx.createLinearGradient(ox - 5, -14, ox + 5, 14)
      g.addColorStop(0, '#f06a5a')
      g.addColorStop(1, '#b32c22')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.roundRect(ox - 5, -14, 10, 28, 4)
      ctx.fill()
    }
    ctx.strokeStyle = '#e8c77a'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(0, -14)
    ctx.quadraticCurveTo(4, -22, 10, -26)
    ctx.stroke()
    ctx.fillStyle = '#fff2a0'
    ctx.beginPath()
    ctx.arc(11, -27, 3, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  private drawPowerBomb(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(-0.2)
    const grad = ctx.createRadialGradient(-4, -5, 2, 0, 0, 16)
    grad.addColorStop(0, '#8a8a8a')
    grad.addColorStop(0.45, '#3a3a3a')
    grad.addColorStop(1, '#000000')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(0, 0, 14, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'
    ctx.lineWidth = 1.5
    ctx.stroke()
    ctx.fillStyle = 'rgba(255,255,255,0.5)'
    ctx.beginPath()
    ctx.ellipse(-4, -5, 4, 2.6, -0.6, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(6, -12)
    ctx.quadraticCurveTo(12, -18, 16, -22)
    ctx.stroke()
    ctx.fillStyle = '#ffb300'
    ctx.beginPath()
    ctx.arc(16, -23, 3.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.9)'
    ctx.font = 'bold 13px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('B', 0, 1)
    ctx.restore()
  }

  private drawPowerBoost(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    ctx.save()
    ctx.translate(x, y)
    const grad = ctx.createRadialGradient(-4, -5, 2, 0, 0, 16)
    grad.addColorStop(0, '#c2ffd8')
    grad.addColorStop(1, '#2fbf6a')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(0, 0, 14, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#f4ffe0'
    ctx.beginPath()
    ctx.moveTo(3, -12)
    ctx.lineTo(-4, 1)
    ctx.lineTo(-1, 1)
    ctx.lineTo(-3, 12)
    ctx.lineTo(4, -2)
    ctx.lineTo(1, -2)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }

  private drawMiner(
    ctx: CanvasRenderingContext2D,
    px: number,
    py: number,
    index: 0 | 1,
  ): void {
    const body = index === 0 ? '#3d6fb4' : '#c0563d'
    const overall = index === 0 ? '#2a4c80' : '#8a3a28'
    const label = index === 0 ? '#7fb4ff' : '#ff9d7a'

    ctx.save()
    ctx.fillStyle = '#6e4a2b'
    ctx.fillRect(px - 46, py - 4, 92, 12)
    ctx.fillStyle = '#54381f'
    ctx.fillRect(px - 46, py + 6, 92, 4)

    ctx.fillStyle = '#2f2a24'
    ctx.beginPath()
    ctx.arc(px, py, 7, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#1c1915'
    ctx.lineWidth = 2
    ctx.stroke()

    ctx.fillStyle = body
    ctx.beginPath()
    ctx.roundRect(px - 15, py - 30, 30, 32, 6)
    ctx.fill()
    ctx.fillStyle = overall
    ctx.fillRect(px - 15, py - 14, 30, 16)

    ctx.fillStyle = '#f0c79e'
    ctx.beginPath()
    ctx.arc(px, py - 44, 14, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#f6c945'
    ctx.beginPath()
    ctx.arc(px, py - 46, 15, Math.PI, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#e8a60f'
    ctx.fillRect(px - 18, py - 46, 36, 3)
    ctx.fillStyle = '#f6c945'
    ctx.beginPath()
    ctx.arc(px, py - 40, 6, 0, Math.PI)
    ctx.fill()
    ctx.fillStyle = '#2a1e12'
    ctx.beginPath()
    ctx.arc(px + 5, py - 42, 2, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = label
    ctx.font = 'bold 13px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'alphabetic'
    ctx.fillText(index === 0 ? 'P1' : 'P2', px, py - 62)

    ctx.restore()
  }

  private drawRope(
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
  ): void {
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.moveTo(x1, y1)
    ctx.lineTo(x2, y2)
    ctx.stroke()
    ctx.strokeStyle = '#e8c77a'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(x1, y1)
    ctx.lineTo(x2, y2)
    ctx.stroke()
  }

  private strokeHookShape(ctx: CanvasRenderingContext2D, spread: number): void {
    ctx.beginPath()
    ctx.moveTo(0, -10)
    ctx.lineTo(0, 0)
    ctx.stroke()
    for (const dir of [-1, 0, 1]) {
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.quadraticCurveTo(dir * 8 * spread, 7, dir * 12 * spread, 15)
      ctx.stroke()
    }
  }

  private drawHook(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    angle: number,
    phase: HookPhase,
  ): void {
    const spread = phase === 'retracting' ? 0.7 : 1
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(-angle)
    ctx.lineCap = 'round'

    ctx.strokeStyle = 'rgba(0,0,0,0.6)'
    ctx.lineWidth = 6
    this.strokeHookShape(ctx, spread)

    ctx.strokeStyle = '#ffd84d'
    ctx.lineWidth = 3
    this.strokeHookShape(ctx, spread)

    ctx.restore()
  }

  private drawEffects(ctx: CanvasRenderingContext2D, effects: Effect[]): void {
    for (const e of effects) {
      const t = e.ttl / e.max
      ctx.save()
      ctx.globalAlpha = Math.max(0, t)
      ctx.fillStyle = e.color
      ctx.beginPath()
      ctx.arc(e.x, e.y, e.radius * (1 - t) + 6, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
  }

  private drawTexts(ctx: CanvasRenderingContext2D, texts: FloatingText[]): void {
    for (const t of texts) {
      const k = t.ttl / t.max
      const y = t.y - (1 - k) * 40
      ctx.save()
      ctx.globalAlpha = Math.max(0, k)
      ctx.font = 'bold 22px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.lineWidth = 4
      ctx.strokeStyle = 'rgba(0,0,0,0.55)'
      ctx.strokeText(t.text, t.x, y)
      ctx.fillStyle = t.color
      ctx.fillText(t.text, t.x, y)
      ctx.restore()
    }
  }
}
