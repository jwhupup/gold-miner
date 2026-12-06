<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useGame } from '../composables/useGame'

const { attach, setCanvas, launch, useItem, switchItem, togglePause, resize } = useGame()
const canvas = ref<HTMLCanvasElement | null>(null)

function onKeydown(e: KeyboardEvent): void {
  switch (e.code) {
    case 'KeyS':
      e.preventDefault()
      launch(0)
      break
    case 'KeyW':
      e.preventDefault()
      useItem(0)
      break
    case 'KeyA':
      e.preventDefault()
      switchItem(0)
      break
    case 'ArrowDown':
      e.preventDefault()
      launch(1)
      break
    case 'ArrowUp':
      e.preventDefault()
      useItem(1)
      break
    case 'ArrowLeft':
      e.preventDefault()
      switchItem(1)
      break
    case 'Space':
      e.preventDefault()
      togglePause()
      break
  }
}

onMounted(() => {
  setCanvas(canvas.value)
  attach()
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('resize', resize)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('resize', resize)
})
</script>

<template>
  <canvas ref="canvas" class="game-canvas" />
</template>

<style scoped>
.game-canvas {
  display: block;
  width: 100%;
  height: 100%;
  touch-action: none;
  cursor: crosshair;
}
</style>
