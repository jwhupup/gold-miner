import { ref, shallowRef } from 'vue'
import { Game } from '../game/engine'
import type { GameSnapshot, Mode } from '../game/types'

const initialSnapshot: GameSnapshot = {
  phase: 'idle',
  mode: 'cooperative',
  level: 0,
  levelTarget: 0,
  combinedScore: 0,
  timeLeft: 0,
  players: [
    {
      index: 0,
      score: 0,
      roundScore: 0,
      inventory: { bomb: 0, boost: 0 },
      selected: null,
      boostActive: false,
    },
    {
      index: 1,
      score: 0,
      roundScore: 0,
      inventory: { bomb: 0, boost: 0 },
      selected: null,
      boostActive: false,
    },
  ],
  winner: null,
  paused: false,
}

const canvasRef = ref<HTMLCanvasElement | null>(null)
const snapshot = shallowRef<GameSnapshot>({ ...initialSnapshot })
let game: Game | null = null

function setCanvas(el: HTMLCanvasElement | null): void {
  canvasRef.value = el
}

function attach(): void {
  if (!canvasRef.value || game) return
  game = new Game(canvasRef.value, (s) => {
    snapshot.value = s
  })
  game.resize()
}

function startGame(mode: Mode): void {
  game?.resize()
  game?.startGame(mode)
}

function launch(index: 0 | 1): void {
  game?.launch(index)
}

function useItem(index: 0 | 1): void {
  game?.useItem(index)
}

function switchItem(index: 0 | 1): void {
  game?.switchItem(index)
}

function nextLevel(): void {
  game?.nextLevel()
}

function restart(): void {
  game?.restart()
}

function backToMenu(): void {
  game?.backToMenu()
}

function togglePause(): void {
  game?.togglePause()
}

function resize(): void {
  game?.resize()
}

function destroy(): void {
  game?.destroy()
  game = null
}

export function useGame() {
  return {
    canvasRef,
    snapshot,
    attach,
    setCanvas,
    startGame,
    launch,
    useItem,
    switchItem,
    nextLevel,
    restart,
    backToMenu,
    togglePause,
    resize,
    destroy,
  }
}
