<script setup lang="ts">
import { computed, ref } from 'vue'

const props = defineProps<{ reduce?: boolean }>()

const servers = [
  { id: 'A1', rack: 'A', latency: 110, load: 82 },
  { id: 'A2', rack: 'A', latency: 400, load: 48 },
  { id: 'A3', rack: 'A', latency: 165, load: 74 },
  { id: 'A4', rack: 'A', latency: 220, load: 61 },
  { id: 'B1', rack: 'B', latency: 85, load: 45 },
  { id: 'B2', rack: 'B', latency: 140, load: 77 },
  { id: 'B3', rack: 'B', latency: 195, load: 63 },
  { id: 'B4', rack: 'B', latency: 270, load: 90 },
  { id: 'C1', rack: 'C', latency: 130, load: 34 },
  { id: 'C2', rack: 'C', latency: 180, load: 58 },
  { id: 'C3', rack: 'C', latency: 235, load: 72 },
  { id: 'C4', rack: 'C', latency: 300, load: 87 },
]

const racks = ['A', 'B', 'C']
const selected = ref<string | null>('A2')
const operation = ref<'filter' | 'mean'>('filter')
const selectedServer = computed(() => servers.find(server => server.id === selected.value))
const latencyTicks = [0, 100, 200, 300, 400, 450]
const loadTicks = [0, 20, 40, 60, 80, 100]

const latencies = servers.map(server => ({
  ...server,
  value: server.latency,
  label: `${server.id} · ${server.latency} мс`,
}))
const filteredLatencies = latencies.filter(mark => mark.load >= 70)
const loads = servers.map(server => ({
  ...server,
  value: server.load,
  label: `${server.id} · ${server.load} %`,
}))
const means = racks.map(rack => {
  const values = servers.filter(server => server.rack === rack)
  const value = values.reduce((total, server) => total + server.latency, 0) / values.length
  const roundedValue = Math.round(value)
  return { id: rack, rack, value, label: `Стойка ${rack} · в среднем ${roundedValue} мс` }
})

const panels = computed(() => {
  if (!props.reduce) {
    return [
      { title: 'Задержка, мс', max: 450, ticks: latencyTicks, marks: latencies },
      { title: 'Нагрузка CPU, %', max: 100, ticks: loadTicks, marks: loads },
    ]
  }

  return [
    { title: 'Все серверы · задержка, мс', max: 450, ticks: latencyTicks, marks: latencies },
    {
      title: 'После сокращения · задержка, мс',
      max: 450,
      ticks: latencyTicks,
      marks: operation.value === 'filter' ? filteredLatencies : means,
    },
  ]
})

function toggleServer(id: string) {
  selected.value = selected.value === id ? null : id
}
</script>

<template>
  <div class="server-views">
    <div v-if="reduce" class="view-controls" aria-label="Способ сокращения">
      <button type="button" class="control" :aria-pressed="operation === 'filter'" @click="operation = 'filter'">
        Оставить нагрузку ≥ 70%
      </button>
      <button type="button" class="control" :aria-pressed="operation === 'mean'" @click="operation = 'mean'">
        Усреднить по стойкам
      </button>
    </div>
    <div class="view-panels">
      <div v-for="panel in panels" :key="panel.title" class="view-panel">
        <h3>{{ panel.title }}</h3>
        <div v-for="rack in racks" :key="rack" class="view-row">
          <span class="rack-label">{{ rack }}</span>
          <div class="view-track">
            <span
              v-for="tick in panel.ticks" :key="tick" class="tick-line"
              :style="{ left: `${tick / panel.max * 100}%` }" aria-hidden="true"
            />
            <template v-for="mark in panel.marks.filter(item => item.rack === rack)" :key="mark.id">
              <button
                v-if="!reduce" type="button" class="view-mark"
                :class="{ active: selected === mark.id, muted: selected && selected !== mark.id }"
                :style="{ left: `${mark.value / panel.max * 100}%` }"
                :aria-label="mark.label" :aria-pressed="selected === mark.id" :title="mark.label"
                @click="toggleServer(mark.id)"
              />
              <span
                v-else class="view-mark"
                :class="{ active: mark.id === 'A2', mean: mark.id === rack }"
                :style="{ left: `${mark.value / panel.max * 100}%` }"
                role="img" :aria-label="mark.label" :title="mark.label"
              />
            </template>
          </div>
        </div>
        <div class="view-row axis" aria-hidden="true">
          <div class="view-track">
            <span v-for="tick in panel.ticks" :key="tick" :style="{ left: `${tick / panel.max * 100}%` }">
              {{ tick }}
            </span>
          </div>
        </div>
      </div>
    </div>
    <div v-if="reduce" class="view-status" role="status">
      <template v-if="operation === 'filter'">{{ filteredLatencies.length }} из {{ servers.length }} серверов. A2 с задержкой 400 мс исключён.</template>
      <template v-else>{{ means.length }} средних вместо {{ servers.length }} значений. Среднее по A — {{ Math.round(means[0].value) }} мс.</template>
    </div>
    <div v-else class="view-status" role="status">
      <span v-if="selectedServer"><strong>{{ selectedServer.id }}</strong> · {{ selectedServer.latency }} мс · CPU {{ selectedServer.load }}%</span>
      <span v-else>Выберите сервер в любом виде.</span>
      <button type="button" class="reset" :disabled="!selected" @click="selected = null">Снять выделение</button>
    </div>
  </div>
</template>

<style scoped>
.server-views {
  --plot-ink: #165c71;
  --plot-focus: #ab4a13;
  --plot-grid: #c3d6e0;
  margin: 0.75rem 0 0;
}
.dark .server-views {
  --plot-ink: #8cdaea;
  --plot-focus: #ffb789;
  --plot-grid: #45636d;
}
.view-panels {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.25rem;
}
.view-panel {
  border: 1px solid var(--plot-grid);
  border-radius: 0.55rem;
  padding: 1rem 1.5rem 0.65rem 0.8rem;
}
.view-panel h3 {
  font-size: 0.98rem;
  font-weight: 650;
  color: inherit;
  padding-left: 0.55rem;
  margin: 0 0 0.4rem;
}
.view-row {
  display: grid;
  grid-template-columns: 2rem 1fr;
  align-items: center;
  height: 3.2rem;
}
.rack-label {
  text-align: center;
  font-size: 0.87rem;
}
.view-track {
  grid-column: 2;
  position: relative;
  height: 100%;
  border-bottom: 1px solid var(--plot-grid);
}
.tick-line {
  position: absolute;
  inset-block: 0;
  border-left: 1px solid var(--plot-grid);
  opacity: 0.65;
}
.view-mark {
  display: block;
  position: absolute;
  top: 50%;
  transform: translate(-50%, -50%);
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 50%;
}
.view-mark::before {
  content: '';
  position: absolute;
  inset: 0.32rem;
  border-radius: 50%;
  background: var(--plot-ink);
}
.view-mark.muted::before {
  opacity: 0.62;
}
.view-mark.active {
  outline: 2px solid var(--plot-focus);
  z-index: 1;
}
.view-mark.active::before {
  background: var(--plot-focus);
}
.view-mark.mean::before {
  border-radius: 0.1rem;
  transform: rotate(45deg);
}
button.view-mark:hover::before {
  box-shadow: 0 0 0 2px var(--plot-ink);
}
.axis {
  height: 1.55rem;
  font-size: 0.73rem;
}
.axis .view-track {
  border: 0;
}
.axis span {
  position: absolute;
  transform: translateX(-50%);
  top: 0.2rem;
}
.view-controls, .view-status {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  font-size: 0.95rem;
}
.view-controls {
  margin: 0 0 0.85rem;
}
.view-status {
  min-height: 2.4rem;
  margin-top: 0.5rem;
}
.control, .reset {
  border: 1px solid var(--plot-grid);
  border-radius: 0.35rem;
  padding: 0.3rem 0.6rem;
}
.control[aria-pressed="true"] {
  border-color: var(--plot-ink);
  box-shadow: inset 0 0 0 1px var(--plot-ink);
  color: var(--plot-ink);
}
.reset {
  margin-left: auto;
}
.reset:disabled {
  opacity: 0.5;
}
button:focus-visible {
  outline: 2px solid var(--plot-ink);
  outline-offset: 3px;
}
</style>
