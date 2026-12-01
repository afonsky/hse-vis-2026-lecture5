<script setup>
import { ascending, cluster, curveBundle, group, least, lineRadial, pointRadial, pointer, scaleOrdinal, schemeTableau10, stratify } from 'd3'
import { computed, ref, useId } from 'vue'
import flare from '../data/flare-imports.json'

const turn = 2 * Math.PI
const radius = 145
const entries = new Map(flare.map(entry => [entry.name, entry]))
for (const { name } of flare) {
  const parts = name.split('.')
  for (let depth = 1; depth < parts.length; depth++) {
    const ancestor = parts.slice(0, depth).join('.')
    if (!entries.has(ancestor)) entries.set(ancestor, { name: ancestor })
  }
}

const root = stratify()
  .id(entry => entry.name)
  .parentId(({ name }) => name.includes('.') ? name.slice(0, name.lastIndexOf('.')) : null)([...entries.values()])
  .sort((a, b) => a.height - b.height || ascending(a.id, b.id))
cluster().size([turn, radius])(root)

const classes = root.leaves()
const classesByName = new Map(classes.map(node => [node.id, node]))
const packageName = node => node.id.split('.')[1]
const packages = group(classes, packageName)
const packageColor = scaleOrdinal([...packages.keys()], schemeTableau10)
const classPositions = classes.map(node => {
  const [x, y] = pointRadial(node.x, node.y)
  return { id: node.id, x, y, color: packageColor(packageName(node)) }
})
const imports = classes.flatMap(source => source.data.imports.map(targetId => {
  const target = classesByName.get(targetId)
  return { source: source.id, target: targetId, route: source.path(target) }
}))

const svg = ref(null)
const strength = ref(85)
const selectedId = ref('')
const hoveredId = ref('')
const activeId = computed(() => hoveredId.value || selectedId.value)
const strengthId = useId()
const selectId = useId()

const edges = computed(() => {
  const drawLink = lineRadial()
    .angle(node => node.x)
    .radius(node => node.y)
    .curve(curveBundle.beta(strength.value / 100))
  return imports.map(({ source, target, route }) => ({ source, target, path: drawLink(route) }))
})
const incoming = computed(() => edges.value.filter(edge => edge.target === activeId.value))
const outgoing = computed(() => edges.value.filter(edge => edge.source === activeId.value))

function classAtPointer(event) {
  const [x, y] = pointer(event, svg.value)
  const angle = (Math.atan2(x, -y) + turn) % turn
  return least(classes, node => {
    const difference = Math.abs(node.x - angle)
    return Math.min(difference, turn - difference)
  }).id
}
</script>

<template>
  <div class="edge-bundling">
    <figure>
      <svg ref="svg" viewBox="-161 -161 322 322" role="img" aria-label="Радиальная диаграмма импортов между классами Flare">
        <g fill="none">
          <g class="overview" :class="{ muted: activeId }">
            <path v-for="(edge, index) in edges" :key="index" :d="edge.path" />
          </g>
          <path v-for="(edge, index) in outgoing" :key="`out-${index}`" class="outgoing" :d="edge.path" />
          <path v-for="(edge, index) in incoming" :key="`in-${index}`" class="incoming" :d="edge.path" />
        </g>
        <circle
          v-for="node in classPositions" :key="node.id" class="class-node"
          :class="{ active: node.id === activeId }" :r="node.id === activeId ? 3.8 : 1.65"
          :cx="node.x" :cy="node.y" :fill="node.color"
        />
        <circle
          class="class-ring" :r="radius" fill="none" stroke="transparent" stroke-width="24"
          @pointermove="hoveredId = classAtPointer($event)" @pointerleave="hoveredId = ''"
          @click="selectedId = classAtPointer($event)"
        />
      </svg>
      <figcaption>Цвет точки обозначает пакет</figcaption>
    </figure>

    <div class="controls">
      <div>
        <label class="range-label" :for="strengthId">
          <strong>Сила пучкования</strong><span aria-hidden="true">{{ strength }} %</span>
        </label>
        <input :id="strengthId" v-model.number="strength" type="range" min="0" max="100" :aria-valuetext="`${strength} %`" />
        <div class="range-label range-ends"><span>Прямые рёбра</span><span>Пучки</span></div>
      </div>

      <div>
        <label :for="selectId"><strong>Класс Flare</strong></label>
        <select :id="selectId" v-model="selectedId">
          <option value="">Все классы</option>
          <optgroup v-for="[name, nodes] in packages" :key="name" :label="`flare.${name}`">
            <option v-for="node in nodes" :key="node.id" :value="node.id">{{ node.id.split('.').slice(2).join('.') }}</option>
          </optgroup>
        </select>
        <div class="class-detail" :title="activeId">
          {{ activeId || 'Наведите на точку или выберите класс.' }}
        </div>
        <div class="directions">
          <span><i class="incoming" aria-hidden="true"></i>Входящие<strong v-if="activeId">{{ incoming.length }}</strong></span>
          <span><i class="outgoing" aria-hidden="true"></i>Исходящие<strong v-if="activeId">{{ outgoing.length }}</strong></span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.edge-bundling {
  --edge: #4a6374;
  --incoming: #07599e;
  --outgoing: #aa4013;
  --control-surface: #f5fafb;
  --control-border: #a4bbc2;
  --node-outline: #162f42;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 21rem);
  column-gap: 1.5rem;
  align-items: center;
  margin: 0.4rem auto 0;
  max-width: 48rem;
  font-size: 0.9rem;
  line-height: 1.35;
}
.dark .edge-bundling {
  --edge: #b6cbd7;
  --incoming: #76c1ff;
  --outgoing: #ffad79;
  --control-surface: #172f39;
  --control-border: #63828e;
  --node-outline: #f0f7fc;
}
figure { margin: 0; text-align: center; }
svg { display: block; width: min(100%, 19.5rem); height: auto; margin: auto; }
figcaption { font-size: 0.83rem; opacity: 0.85; }
.overview { stroke: var(--edge); stroke-width: 0.7; stroke-opacity: 0.28; }
.overview.muted { opacity: 0.28; }
path.incoming { stroke: var(--incoming); stroke-width: 1.4; stroke-dasharray: 3 2; }
path.outgoing { stroke: var(--outgoing); stroke-width: 1.6; }
.class-node.active { stroke: var(--node-outline); stroke-width: 1.2; }
.class-ring { pointer-events: stroke; cursor: pointer; }
.controls { min-width: 0; display: grid; gap: 1.25rem; }
.range-label, .directions { display: flex; justify-content: space-between; gap: 0.5rem; }
.range-ends { opacity: 0.85; font-size: 0.8rem; }
input[type='range'] { display: block; width: 100%; margin-top: 0.35rem; accent-color: var(--incoming); }
select {
  display: block;
  width: 100%;
  margin: 0.3rem 0;
  padding: 0.2rem 0.45rem;
  color: inherit;
  background: var(--control-surface);
  border: 1px solid var(--control-border);
  border-radius: 0.3rem;
}
.class-detail { min-height: 2.45em; overflow-wrap: anywhere; font-size: 0.83rem; }
.directions { justify-content: start; gap: 1rem; }
.directions strong { margin-inline-start: 0.3em; }
.directions i { display: inline-block; width: 1em; margin-right: 0.3em; vertical-align: middle; }
.directions .incoming { border-top: 2px dashed var(--incoming); }
.directions .outgoing { border-top: 2px solid var(--outgoing); }
</style>
