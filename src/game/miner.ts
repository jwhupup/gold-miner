import { SWING_AMPLITUDE } from './constants'

export function swingAngle(phase: number): number {
  return SWING_AMPLITUDE * Math.sin(phase)
}

export function hookTip(
  pivotX: number,
  pivotY: number,
  angle: number,
  length: number,
): { x: number; y: number } {
  return {
    x: pivotX + Math.sin(angle) * length,
    y: pivotY + Math.cos(angle) * length,
  }
}
