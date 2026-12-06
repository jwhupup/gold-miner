<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount } from 'vue'
import GameCanvas from './components/GameCanvas.vue'
import { useGame } from './composables/useGame'
import type { PlayerSnapshot } from './game/types'

const {
  snapshot,
  attach,
  startGame,
  nextLevel,
  restart,
  backToMenu,
  destroy,
} = useGame()

const phase = computed(() => snapshot.value.phase)
const showMenu = computed(() => phase.value === 'idle')
const showComplete = computed(() => phase.value === 'levelComplete')
const showVictory = computed(() => phase.value === 'victory')
const showGameOver = computed(() => phase.value === 'gameOver')
const showPaused = computed(() => snapshot.value.paused)

const p1 = computed(() => snapshot.value.players[0])
const p2 = computed(() => snapshot.value.players[1])

const isCoop = computed(() => snapshot.value.mode === 'cooperative')

const progress = computed(() => {
  const target = snapshot.value.levelTarget
  if (target <= 0) return 0
  return Math.min(100, Math.round((snapshot.value.combinedScore / target) * 100))
})

const winnerText = computed(() => {
  const w = snapshot.value.winner
  if (w === 0) return '玩家1 获胜！'
  if (w === 1) return '玩家2 获胜！'
  if (w === 2) return '平局！'
  return ''
})

function itemLabel(p: PlayerSnapshot, type: 'bomb' | 'boost'): string {
  const name = type === 'bomb' ? '炸药' : '加速'
  const count = p.inventory[type]
  const active = p.selected === type
  return `${name}×${count}${active ? ' ◀' : ''}`
}

function itemClass(p: PlayerSnapshot, type: 'bomb' | 'boost'): string {
  const base = 'power'
  const active = p.selected === type ? ' active' : ''
  const empty = p.inventory[type] <= 0 ? ' empty' : ''
  return base + active + empty
}

onMounted(attach)
onBeforeUnmount(destroy)
</script>

<template>
  <div class="app">
    <header class="hud">
      <div class="player-panel left">
        <div class="player-name p1">P1</div>
        <div class="player-score">{{ p1.score }}</div>
        <div class="powers">
          <span :class="itemClass(p1, 'bomb')">{{ itemLabel(p1, 'bomb') }}</span>
          <span :class="itemClass(p1, 'boost')">{{ itemLabel(p1, 'boost') }}</span>
        </div>
        <div v-if="p1.boostActive" class="boost-tag">加速中</div>
      </div>

      <div class="center">
        <div class="mode-label">
          {{ isCoop ? '合作闯关' : '竞技模式' }}
          <span v-if="isCoop">第 {{ snapshot.level }} 关</span>
        </div>
        <div v-if="isCoop" class="progress-wrap">
          <div class="bar">
            <div class="bar-fill" :style="{ width: progress + '%' }" />
          </div>
          <span class="target">目标 {{ snapshot.levelTarget }}</span>
        </div>
        <div class="timer" :class="{ danger: snapshot.timeLeft <= 10 }">
          {{ snapshot.timeLeft }}s
        </div>
      </div>

      <div class="player-panel right">
        <div class="player-name p2">P2</div>
        <div class="player-score">{{ p2.score }}</div>
        <div class="powers">
          <span :class="itemClass(p2, 'bomb')">{{ itemLabel(p2, 'bomb') }}</span>
          <span :class="itemClass(p2, 'boost')">{{ itemLabel(p2, 'boost') }}</span>
        </div>
        <div v-if="p2.boostActive" class="boost-tag">加速中</div>
      </div>
    </header>

    <main class="stage">
      <GameCanvas />

      <div v-if="showMenu" class="overlay">
        <h1 class="title">黄金矿工 · 双人版</h1>
        <div class="keys-hint">
          <div class="keys-col">
            <div class="keys-title p1">玩家1</div>
            <div>S — 出钩子</div>
            <div>W — 使用道具</div>
            <div>A — 切换道具</div>
          </div>
          <div class="keys-col">
            <div class="keys-title p2">玩家2</div>
            <div>↓ — 出钩子</div>
            <div>↑ — 使用道具</div>
            <div>← — 切换道具</div>
          </div>
        </div>
        <p class="hint">抓取金块钻石，捡拾炸药/加速道具；空格键暂停</p>
        <div class="menu-btns">
          <button class="btn" @click="startGame('competitive')">竞技模式</button>
          <button class="btn" @click="startGame('cooperative')">合作闯关</button>
        </div>
      </div>

      <div v-else-if="showPaused" class="overlay">
        <h1 class="title">已暂停</h1>
        <p class="hint">按空格键继续</p>
      </div>

      <div v-else-if="showComplete" class="overlay">
        <h1 class="title">过关啦！</h1>
        <p class="hint">
          第 {{ snapshot.level }} 关完成，合计得分 {{ snapshot.combinedScore }}
        </p>
        <button class="btn" @click="nextLevel">下一关</button>
      </div>

      <div v-else-if="showVictory" class="overlay">
        <h1 class="title">通关胜利！</h1>
        <p class="hint">你们成功闯过了全部 30 关！</p>
        <button class="btn" @click="backToMenu">返回菜单</button>
      </div>

      <div v-else-if="showGameOver" class="overlay">
        <h1 class="title">{{ isCoop ? '闯关失败' : winnerText }}</h1>
        <p class="hint" v-if="isCoop">
          第 {{ snapshot.level }} 关未达标（合计 {{ snapshot.combinedScore }} / 目标
          {{ snapshot.levelTarget }}）
        </p>
        <p class="hint" v-else>
          玩家1：{{ p1.score }} 分 &nbsp;·&nbsp; 玩家2：{{ p2.score }} 分
        </p>
        <div class="menu-btns">
          <button class="btn" @click="restart">重新开始</button>
          <button class="btn ghost" @click="backToMenu">返回菜单</button>
        </div>
      </div>
    </main>
  </div>
</template>

<style scoped>
.app {
  display: flex;
  flex-direction: column;
  height: 100vh;
  height: 100dvh;
}

.hud {
  display: flex;
  align-items: stretch;
  gap: 20px;
  padding: 10px 16px;
  background: #241708;
  color: #ffe27a;
  flex-shrink: 0;
}

.player-panel {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 150px;
}

.player-panel.right {
  align-items: flex-end;
  text-align: right;
}

.player-name {
  font-size: 13px;
  font-weight: 700;
}

.player-name.p1 {
  color: #7fb4ff;
}

.player-name.p2 {
  color: #ff9d7a;
}

.player-score {
  font-size: 26px;
  font-weight: 800;
  line-height: 1;
}

.powers {
  display: flex;
  gap: 8px;
  font-size: 13px;
}

.power {
  padding: 2px 8px;
  border-radius: 6px;
  background: #3a2a1a;
  color: #c9a05a;
}

.power.active {
  background: #6e4a2b;
  color: #ffe27a;
  outline: 2px solid #f6c945;
}

.power.empty {
  opacity: 0.45;
}

.boost-tag {
  font-size: 12px;
  color: #5fe08a;
}

.center {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.mode-label {
  font-size: 14px;
  color: #c9a05a;
}

.mode-label span {
  margin-left: 10px;
  font-weight: 700;
  color: #ffe27a;
}

.progress-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  max-width: 360px;
}

.bar {
  flex: 1;
  height: 10px;
  background: #3a2a1a;
  border-radius: 6px;
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  background: linear-gradient(90deg, #f6c945, #ffe27a);
  border-radius: 6px;
  transition: width 0.2s ease;
}

.target {
  font-size: 12px;
  color: #c9a05a;
  white-space: nowrap;
}

.timer {
  font-size: 20px;
  font-weight: 700;
}

.timer.danger {
  color: #ff7a4d;
}

.stage {
  position: relative;
  flex: 1;
  min-height: 0;
}

.overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  background: rgba(20, 12, 5, 0.82);
  text-align: center;
  padding: 16px;
}

.title {
  margin: 0;
  font-size: 44px;
  color: #ffe27a;
  text-shadow: 0 3px 0 rgba(0, 0, 0, 0.4);
}

.hint {
  margin: 0;
  color: #f0d9a8;
  font-size: 16px;
}

.keys-hint {
  display: flex;
  gap: 48px;
  text-align: left;
  color: #f0d9a8;
  font-size: 15px;
  line-height: 1.9;
}

.keys-title {
  font-weight: 700;
  margin-bottom: 4px;
}

.keys-title.p1 {
  color: #7fb4ff;
}

.keys-title.p2 {
  color: #ff9d7a;
}

.menu-btns {
  display: flex;
  gap: 16px;
  margin-top: 8px;
}

.btn {
  padding: 12px 36px;
  font-size: 18px;
  font-weight: 700;
  color: #241708;
  background: linear-gradient(180deg, #ffe27a, #f6c945);
  border: none;
  border-radius: 10px;
  cursor: pointer;
  box-shadow: 0 4px 0 #c8860a;
  transition: transform 0.08s ease, box-shadow 0.08s ease;
}

.btn:active {
  transform: translateY(3px);
  box-shadow: 0 1px 0 #c8860a;
}

.btn.ghost {
  color: #ffe27a;
  background: #3a2a1a;
  box-shadow: 0 4px 0 #1f150a;
}
</style>
