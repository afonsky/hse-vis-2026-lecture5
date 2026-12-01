<script setup>
import {
  extent, forceCollide, forceLink, forceManyBody, forceSimulation,
  least, pointer, scaleLinear, scaleOrdinal, schemeTableau10,
} from 'd3'
import { computed, ref, useId } from 'vue'
import data from '../data/miserables.json'

const width = 868
const height = 263
const nodes = data.nodes.map((node, id) => ({ ...node, id }))
const links = data.links.map(link => ({ ...link }))
const colors = scaleOrdinal(nodes.map(node => node.group), [...schemeTableau10, '#293b73'])

forceSimulation(nodes)
  .stop()
  .force('links', forceLink(links).distance(34))
  .force('charge', forceManyBody().strength(-38))
  .force('collision', forceCollide(6))
  .tick(250)

const layoutX = scaleLinear(extent(nodes, node => node.x), [35, width - 35])
const layoutY = scaleLinear(extent(nodes, node => node.y), [22, height - 22])
for (const node of nodes) {
  node.x = layoutX(node.x)
  node.y = layoutY(node.y)
}

const radiusId = useId()
const distortionId = useId()
const radius = ref(96)
const distortion = ref(3)
const center = nodes.find(node => node.name === 'Valjean')
const focus = ref([center.x, center.y])
const keyboardSteps = {
  ArrowUp: [0, -12],
  ArrowDown: [0, 12],
  ArrowLeft: [-12, 0],
  ArrowRight: [12, 0],
}

// The circular fisheye from Micah Stubbs' Gist uses exponential falloff.
function magnify(node, [cx, cy], limit, strength) {
  const dx = node.x - cx
  const dy = node.y - cy
  const distance = Math.hypot(dx, dy) / limit
  if (distance >= 1 || strength === 0)
    return { x: node.x, y: node.y, scale: 1 }

  const edge = -Math.expm1(-strength)
  const stretch = distance === 0
    ? strength / edge
    : -Math.expm1(-strength * distance) / (edge * distance)
  const scale = 0.75 * stretch + 0.25
  return { x: cx + dx * scale, y: cy + dy * scale, scale }
}

const positions = computed(() => nodes.map(node => magnify(node, focus.value, radius.value, distortion.value)))
const highlighted = computed(() => {
  const [cx, cy] = focus.value
  const distance = (node) => {
    const position = positions.value[node.id]
    return Math.hypot(position.x - cx, position.y - cy)
  }
  const node = least(nodes, distance)
  return distance(node) <= 23 ? node : null
})

function setFocus(x, y) {
  focus.value = [Math.max(0, Math.min(width, x)), Math.max(0, Math.min(height, y))]
}

function moveWithPointer(event) {
  setFocus(...pointer(event, event.currentTarget))
}

function moveWithKeys(event) {
  const step = keyboardSteps[event.key]
  if (!step) return

  event.preventDefault()
  event.stopPropagation()
  setFocus(focus.value[0] + step[0], focus.value[1] + step[1])
}
</script>

<template>
  <div class="fisheye-graph">
    <div class="lens-controls">
      <label :for="radiusId">Радиус</label>
      <input :id="radiusId" v-model.number="radius" type="range" min="50" max="140" step="1">
      <output :for="radiusId">{{ radius }}</output>

      <label :for="distortionId">Искажение</label>
      <input :id="distortionId" v-model.number="distortion" type="range" min="0" max="5" step="0.5">
      <output :for="distortionId">{{ distortion }}</output>
    </div>
    <svg
      :viewBox="`0 0 ${width} ${height}`"
      tabindex="0"
      role="img"
      aria-label="Граф совместных появлений персонажей романа «Отверженные» с подвижной линзой. Используйте клавиши со стрелками для перемещения."
      @pointermove="moveWithPointer"
      @pointerdown="moveWithPointer"
      @keydown="moveWithKeys"
    >
      <g class="links">
        <line
          v-for="link in links" :key="link.index"
          :x1="positions[link.source.id].x" :y1="positions[link.source.id].y"
          :x2="positions[link.target.id].x" :y2="positions[link.target.id].y"
          :stroke-width="0.45 + Math.sqrt(link.value) * 0.31"
        />
      </g>
      <g class="nodes">
        <circle
          v-for="node in nodes" :key="node.id"
          :cx="positions[node.id].x" :cy="positions[node.id].y"
          :r="3.5 * positions[node.id].scale" :fill="colors(node.group)"
        />
      </g>
      <circle class="lens-outline" :cx="focus[0]" :cy="focus[1]" :r="radius" />
      <text
        v-if="highlighted"
        :x="positions[highlighted.id].x + (positions[highlighted.id].x > width - 115 ? -9 : 9)"
        :y="Math.max(16, positions[highlighted.id].y - 11)"
        :text-anchor="positions[highlighted.id].x > width - 115 ? 'end' : 'start'"
      >{{ highlighted.name }}</text>
    </svg>
  </div>
</template>

<style scoped>
.fisheye-graph {
  --plot-background: #f5fafb;
  --plot-stroke: #9ab4be;
  --edge: #4b6d7b;
  --lens: #ab4a13;
  --label: #173c49;
}
.dark .fisheye-graph {
  --plot-background: #162c34;
  --plot-stroke: #4c727e;
  --edge: #a7c7d1;
  --lens: #ffb789;
  --label: #f1f8fa;
}
.lens-controls {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  margin-bottom: 0.5rem;
  font-size: 0.95rem;
}
.lens-controls input {
  width: 9.5rem;
  accent-color: var(--lens);
}
.lens-controls output {
  min-width: 2rem;
  font-variant-numeric: tabular-nums;
}
svg {
  display: block;
  width: 100%;
  background: var(--plot-background);
  border: 1px solid var(--plot-stroke);
  border-radius: 0.45rem;
  touch-action: none;
  cursor: crosshair;
}
svg:focus-visible {
  outline: 2px solid var(--lens);
  outline-offset: 3px;
}
.links {
  stroke: var(--edge);
  stroke-opacity: 0.45;
}
.nodes {
  stroke: var(--plot-background);
  stroke-width: 0.9;
}
.lens-outline {
  fill: none;
  stroke: var(--lens);
  stroke-width: 1.6;
  stroke-dasharray: 4 3;
  pointer-events: none;
}
text {
  fill: var(--label);
  stroke: var(--plot-background);
  stroke-width: 4;
  stroke-linejoin: round;
  paint-order: stroke;
  font-size: 14px;
  font-weight: 650;
  pointer-events: none;
}
</style>
