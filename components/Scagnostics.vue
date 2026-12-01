<script setup>
import { autoType, csv, extent, format, greatest, scaleLinear, scaleOrdinal, schemeCategory10 } from 'd3'
import { computed, onMounted, ref, useId } from 'vue'
import Splom from './splom.vue'
import { penguinMeasurements as fields, penguinSpeciesNames as speciesNames } from '../data/penguinLabels.js'
import { scoreProjection } from '../utils/scagnostics.js'

const measureLabels = {
  monotonic: 'Монотонность',
  skewed: 'Асимметрия',
  outlying: 'Выбросы',
}
const plot = { left: 64, right: 413, top: 12, bottom: 213 }
const projections = ref([])
const selected = ref(null)
const loadFailed = ref(false)
const selectId = useId()
const formatMeasure = format('.2f')

onMounted(async () => {
  try {
    const data = await csv(`${import.meta.env.BASE_URL}penguins.csv`, autoType)
    const pairs = fields.flatMap((x, index) => fields.slice(index + 1).map((y) => {
      const points = data.filter(row => Number.isFinite(row[x.key]) && Number.isFinite(row[y.key]))
      return {
        id: `${x.key}:${y.key}`,
        label: `${x.name} × ${y.name.toLowerCase()}`,
        x, y, points,
        ...scoreProjection(points.map(row => [row[x.key], row[y.key]])),
      }
    }))
    selected.value = greatest(pairs, pair => pair.monotonic).id
    projections.value = pairs
  } catch {
    loadFailed.value = true
  }
})

const detail = computed(() => {
  const pair = projections.value.find(pair => pair.id === selected.value)
  if (!pair) return null

  const scaleX = scaleLinear(extent(pair.points, row => row[pair.x.key]), [plot.left, plot.right]).nice(4)
  const scaleY = scaleLinear(extent(pair.points, row => row[pair.y.key]), [plot.bottom, plot.top]).nice(4)
  const color = scaleOrdinal(pair.points.map(row => row.species), schemeCategory10)
  return {
    ...pair, scaleX, scaleY, color,
    xTicks: scaleX.ticks(4),
    yTicks: scaleY.ticks(4),
    species: color.domain(),
  }
})
</script>

<template>
  <div v-if="detail" class="scagnostics-grid">
    <figure>
      <figcaption class="chart-heading">Матрица мер формы</figcaption>
      <Splom
        :projections="projections"
        :measure-labels="measureLabels"
        :selected="selected"
        @select="selected = $event"
      />
    </figure>

    <figure>
      <figcaption class="chart-heading"><label :for="selectId">Диаграмма по измерениям пингвинов</label></figcaption>
      <select :id="selectId" v-model="selected">
        <option v-for="pair in projections" :key="pair.id" :value="pair.id">{{ pair.label }}</option>
      </select>

      <svg viewBox="0 0 425 257" role="img" :aria-label="detail.label">
        <g class="tick" v-for="tick in detail.xTicks" :key="`x-${tick}`">
          <line :x1="detail.scaleX(tick)" :x2="detail.scaleX(tick)" :y1="plot.top" :y2="plot.bottom" />
          <text :x="detail.scaleX(tick)" :y="plot.bottom + 16" text-anchor="middle">{{ tick }}</text>
        </g>
        <g class="tick" v-for="tick in detail.yTicks" :key="`y-${tick}`">
          <line :x1="plot.left" :x2="plot.right" :y1="detail.scaleY(tick)" :y2="detail.scaleY(tick)" />
          <text :x="plot.left - 7" :y="detail.scaleY(tick)" dy=".32em" text-anchor="end">{{ tick }}</text>
        </g>
        <rect class="plot-frame" :x="plot.left" :y="plot.top" :width="plot.right - plot.left" :height="plot.bottom - plot.top" />
        <circle
          v-for="(row, index) in detail.points" :key="index"
          :cx="detail.scaleX(row[detail.x.key])" :cy="detail.scaleY(row[detail.y.key])"
          :fill="detail.color(row.species)" r="2.55" opacity=".69"
        />
        <text class="axis-name" :x="(plot.left + plot.right) / 2" y="249" text-anchor="middle">{{ detail.x.name }}, {{ detail.x.units }}</text>
        <text class="axis-name" transform="translate(15 112) rotate(-90)" text-anchor="middle">{{ detail.y.name }}, {{ detail.y.units }}</text>
      </svg>

      <div class="legend">
        <span v-for="species in detail.species" :key="species">
          <span class="swatch" :style="{ backgroundColor: detail.color(species) }" aria-hidden="true" />
          {{ speciesNames[species] ?? species }}
        </span>
      </div>
      <div class="measure-values" role="status">
        <span v-for="(label, key) in measureLabels" :key="key">{{ label }} <strong>{{ formatMeasure(detail[key]) }}</strong></span>
      </div>
    </figure>
  </div>
  <p v-else role="status">{{ loadFailed ? 'Не удалось загрузить данные пингвинов.' : 'Загружаем измерения пингвинов…' }}</p>
</template>

<style scoped>
.scagnostics-grid {
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1fr);
  gap: 1.3rem;
  margin-top: 0.8rem;
}
.chart-heading {
  font-size: 0.98rem;
  font-weight: 650;
  margin-bottom: 0.25rem;
}
figure {
  min-width: 0;
  margin: 0;
}
select {
  max-width: 100%;
  color: inherit;
  background-color: transparent;
  border: 1px solid #809ca8;
  border-radius: 0.3rem;
  padding: 0.12rem 0.32rem;
  font-size: 0.88rem;
}
select:focus-visible {
  outline: 2px solid #23778b;
  outline-offset: 2px;
}
svg {
  display: block;
  width: 100%;
  margin-top: 0.3rem;
}
text {
  fill: currentColor;
  font-size: 11px;
}
.axis-name {
  font-size: 13px;
}
.tick line {
  stroke: #8eabb7;
  stroke-opacity: 0.34;
}
.plot-frame {
  fill: none;
  stroke: #809ca8;
}
.legend, .measure-values {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem 0.75rem;
  margin: 0.18rem 0 0 0.65rem;
  font-size: 0.77rem;
}
.measure-values {
  margin-top: 0.38rem;
}
.swatch {
  display: inline-block;
  width: 0.65rem;
  height: 0.65rem;
  margin-right: 0.12rem;
  border-radius: 50%;
}
</style>
