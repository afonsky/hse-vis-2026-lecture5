<script setup>
import { greatest, least, line, scaleLinear } from 'd3'
import { computed, onMounted, onUnmounted, ref, shallowRef } from 'vue'

const servers = ['A1', 'A2', 'A3', 'A4', 'B1']
const metrics = [
  { id: 'cpu', name: 'CPU', unit: '%', limit: 75, domain: [0, 100], baseline: [42, 48, 57, 55, 39], variation: 8 },
  { id: 'latency', name: 'Задержка', unit: 'мс', limit: 240, domain: [0, 450], baseline: [110, 125, 165, 190, 85], variation: 21 },
  { id: 'memory', name: 'Память', unit: '%', limit: 80, domain: [0, 100], baseline: [45, 59, 49, 62, 67], variation: 6 },
]
const peaks = {
  'A2-latency': { 14: 267, 15: 400, 16: 222 },
  'A4-cpu': { 18: 92, 19: 78 },
  'B1-memory': { 18: 91, 19: 86, 20: 84 },
}
const hours = Array.from({ length: 24 }, (_, hour) => hour)
const formatHour = hour => `${String(hour).padStart(2, '0')}:00`
const series = servers.map((server, row) => metrics.map((metric, column) => {
  const samples = hours.map(hour => ({
    hour,
    value: peaks[`${server}-${metric.id}`]?.[hour] ??
      Math.round(metric.baseline[row] + metric.variation * Math.sin(hour / 3 + row) + (hour * 3 + row) % 7 - 3),
  }))
  const maximum = greatest(samples, sample => sample.value)
  return {
    server, row, column, metric, samples, maximum,
    minimum: least(samples, sample => sample.value),
    exceedsLimit: maximum.value >= metric.limit,
  }
}))

const gap = 6
const headerWidth = 72
const headerHeight = 24
const gridHeight = 279
const matrix = ref(null)
const width = ref(868)
const focus = shallowRef(null)
let observer

onMounted(() => {
  observer = new ResizeObserver(([entry]) => {
    if (entry.contentRect.width > 0) width.value = entry.contentRect.width
  })
  observer.observe(matrix.value)
})
onUnmounted(() => observer?.disconnect())

function distributeSpace(count, space, selected, emphasis) {
  const weight = selected === undefined ? count : count - 1 + emphasis
  return Array.from({ length: count }, (_, index) => space * (index === selected ? emphasis : 1) / weight)
}

function drawCell(signal, width, height) {
  // Width and height determine the encoding independently of which cell was clicked.
  const detailed = width >= 280 && height >= 105
  const sparkline = width >= 66 && height >= 60
  if (!detailed && !sparkline) return { signal, mode: 'summary' }

  const chartHeight = detailed ? height : Math.min(height, 54)
  const left = detailed ? 39 : 8
  const right = width - (detailed ? 23 : 8)
  const top = 11
  const bottom = chartHeight - (detailed ? 24 : 9)
  // Compact paths follow Observable's Sparklines example. The full view adds
  // explicit axes using the same D3 line and scale pattern as Observable's Line chart.
  const x = scaleLinear([0, hours.at(-1)], [left, right])
  const y = scaleLinear(signal.metric.domain, [bottom, top])
  const point = sample => ({ x: x(sample.hour), y: y(sample.value) })
  return {
    signal,
    mode: detailed ? 'detail' : 'sparkline',
    width, chartHeight, left, right, top, bottom,
    path: line().x(sample => x(sample.hour)).y(sample => y(sample.value))(signal.samples),
    minimum: point(signal.minimum),
    maximum: point(signal.maximum),
    thresholdY: y(signal.metric.limit),
    xTicks: [0, 6, 12, 18, 23].map(hour => ({ x: x(hour), label: formatHour(hour) })),
    yTicks: y.ticks(3).map(value => ({ y: y(value), value })),
  }
}

const layout = computed(() => {
  const columns = distributeSpace(metrics.length, width.value - headerWidth - metrics.length * gap, focus.value?.column, 3)
  const rows = distributeSpace(servers.length, gridHeight - headerHeight - servers.length * gap, focus.value?.row, 7)
  return {
    style: {
      gridTemplateColumns: [headerWidth, ...columns].map(size => `${size}px`).join(' '),
      gridTemplateRows: [headerHeight, ...rows].map(size => `${size}px`).join(' '),
      gap: `${gap}px`,
    },
    cells: series.map((signals, row) => signals.map((signal, column) => drawCell(signal, columns[column], rows[row]))),
  }
})

function toggle(signal) {
  focus.value = focus.value === signal ? null : signal
}
</script>

<template>
  <div class="liverac">
    <div class="toolbar">
      <button type="button" class="overview" :disabled="!focus" @click="focus = null">Обзор</button>
      <div class="legend">
        <span>Максимум за сутки</span>
        <span><i class="swatch normal" aria-hidden="true" />Ниже порога</span>
        <span><i class="swatch warning" aria-hidden="true" />Порог достигнут</span>
      </div>
      <div class="peak" role="status">
        <template v-if="focus">{{ focus.server }} · пик <strong>{{ focus.maximum.value }} {{ focus.metric.unit }}</strong> в {{ formatHour(focus.maximum.hour) }}</template>
      </div>
    </div>

    <div ref="matrix" class="matrix" :style="layout.style" role="group" aria-label="Матрица серверов и метрик">
      <span class="heading">Сервер</span>
      <span v-for="metric in metrics" :key="metric.id" class="heading column">
        {{ metric.name }}, {{ metric.unit }} <small>· порог {{ metric.limit }}</small>
      </span>
      <template v-for="(row, index) in layout.cells" :key="servers[index]">
        <span class="heading">{{ servers[index] }}</span>
        <button
          v-for="cell in row" :key="cell.signal.metric.id" type="button"
          class="metric-cell" :class="cell.signal.exceedsLimit ? 'warning' : 'normal'"
          :data-level="cell.mode" :aria-pressed="focus === cell.signal"
          :aria-label="`${cell.signal.server} · ${cell.signal.metric.name} · максимум ${cell.signal.maximum.value} ${cell.signal.metric.unit}`"
          @click="toggle(cell.signal)"
        >
          <span v-if="cell.mode === 'summary'" class="summary">{{ cell.signal.maximum.value }}</span>
          <svg
            v-else
            :viewBox="`0 0 ${cell.width} ${cell.chartHeight}`"
            :style="{ height: `${cell.chartHeight}px` }"
            aria-hidden="true"
          >
            <g v-if="cell.mode === 'detail'" class="axis">
              <g v-for="tick in cell.yTicks" :key="tick.value">
                <line :x1="cell.left" :x2="cell.right" :y1="tick.y" :y2="tick.y" />
                <text :x="cell.left - 7" :y="tick.y" text-anchor="end" dy=".32em">{{ tick.value }}</text>
              </g>
              <line :x1="cell.left" :x2="cell.left" :y1="cell.top" :y2="cell.bottom" />
              <text
                v-for="tick in cell.xTicks" :key="tick.label"
                :x="tick.x" :y="cell.bottom + 16" text-anchor="middle"
              >{{ tick.label }}</text>
              <line class="threshold" :x1="cell.left" :x2="cell.right" :y1="cell.thresholdY" :y2="cell.thresholdY" />
            </g>
            <path class="trace" :d="cell.path" />
            <circle class="extreme low" :cx="cell.minimum.x" :cy="cell.minimum.y" r="2.8" />
            <circle class="extreme high" :cx="cell.maximum.x" :cy="cell.maximum.y" r="3.3" />
          </svg>
        </button>
      </template>
    </div>
  </div>
</template>

<style scoped>
.liverac {
  --regular: #e4f1f3;
  --alert: #ffdfc8;
  --line: #166171;
  --grid: #7295a0;
  --amber: #ab4a13;
  margin-top: 0.6rem;
}
.dark .liverac {
  --regular: #203d45;
  --alert: #613b30;
  --line: #9cdeeb;
  --grid: #8eb3ba;
  --amber: #ffb789;
}
.toolbar {
  display: flex;
  align-items: center;
  gap: 1.15rem;
  min-height: 2rem;
  margin-bottom: 0.28rem;
  font-size: 0.85rem;
}
.overview {
  border: 1px solid var(--grid);
  border-radius: 0.3rem;
  padding: 0.15rem 0.5rem;
}
.overview:disabled {
  opacity: 0.55;
}
.legend {
  display: flex;
  gap: 0.8rem;
}
.swatch {
  display: inline-block;
  width: 0.7rem;
  height: 0.7rem;
  margin-right: 0.25rem;
  border-radius: 0.15rem;
}
.peak {
  margin-left: auto;
  font-variant-numeric: tabular-nums;
}
.matrix {
  display: grid;
}
.heading {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  font-size: 0.82rem;
  font-weight: 650;
  white-space: nowrap;
}
.column {
  justify-content: center;
}
.heading small {
  font-size: 0.73rem;
  font-weight: 400;
}
.metric-cell {
  display: grid;
  place-items: center;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  border: 1px solid transparent;
  border-radius: 0.32rem;
}
.normal { background: var(--regular); }
.warning { background: var(--alert); }
.metric-cell:hover {
  border-color: var(--line);
}
.metric-cell[aria-pressed="true"] {
  border-color: var(--line);
  box-shadow: inset 0 0 0 1px var(--line);
}
button:focus-visible {
  outline: 2px solid var(--line);
  outline-offset: 2px;
}
.summary {
  font-size: 0.87rem;
  font-weight: 550;
  line-height: 1.05;
  font-variant-numeric: tabular-nums;
}
svg {
  display: block;
  width: 100%;
  max-height: 100%;
}
.axis line {
  stroke: var(--grid);
  stroke-opacity: 0.45;
}
.axis text {
  fill: currentColor;
  font-size: 10px;
}
.axis .threshold {
  stroke: var(--amber);
  stroke-opacity: 0.85;
  stroke-dasharray: 4 3;
}
.trace {
  fill: none;
  stroke: var(--line);
  stroke-width: 1.65;
  stroke-linejoin: round;
  stroke-linecap: round;
}
.extreme.low { fill: var(--line); }
.extreme.high { fill: var(--amber); }
</style>
