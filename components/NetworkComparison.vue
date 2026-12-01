<script setup>
import { extent, forceCollide, forceLink, forceManyBody, forceSimulation, scaleLinear } from 'd3'
import { computed, ref, useId } from 'vue'

const groups = [['A', 'B', 'C', 'D'], ['E', 'F', 'G', 'H']]
const nodes = groups.flat()
const interleaved = groups[0].flatMap((node, index) => [node, groups[1][index]])
const links = groups.flatMap(group => group.flatMap((source, index) =>
  group.slice(index + 1).map(target => ({ source, target }))))
links.push({ source: 'D', target: 'E' })

const edgeKey = (a, b) => a < b ? a + b : b + a
const adjacency = new Set(links.map(({ source, target }) => edgeKey(source, target)))
const route = ['A', 'D', 'E', 'G']
const routeEdges = new Set(route.slice(1).map((node, index) => edgeKey(route[index], node)))

const forceNodes = nodes.map(id => ({ id }))
forceSimulation(forceNodes)
  .stop()
  .force('links', forceLink(links.map(link => ({ ...link }))).id(node => node.id).distance(65))
  .force('charge', forceManyBody().strength(-155))
  .force('collision', forceCollide(23))
  .tick(240)

const fitX = scaleLinear(extent(forceNodes, node => node.x), [35, 361])
const fitY = scaleLinear(extent(forceNodes, node => node.y), [29, 201])
const forcePositions = new Map(forceNodes.map(node => [node.id, { x: fitX(node.x), y: fitY(node.y) }]))
const circlePositions = new Map(interleaved.map((node, index) => {
  const angle = index * 2 * Math.PI / nodes.length - Math.PI / 2
  return [node, { x: 198 + 92 * Math.cos(angle), y: 115 + 92 * Math.sin(angle) }]
}))

const layoutId = useId()
const orderId = useId()
const layout = ref('force')
const order = ref('groups')
const highlight = ref(false)
const positions = computed(() => layout.value === 'force' ? forcePositions : circlePositions)
const matrixOrder = computed(() => order.value === 'groups' ? nodes : interleaved)
const cellSize = 23
const matrixStart = 33
const cellPosition = index => matrixStart + index * cellSize
const isRouteEdge = (source, target) => highlight.value && routeEdges.has(edgeKey(source, target))
</script>

<template>
  <div class="network-comparison">
    <div class="panels">
      <figure>
        <figcaption class="panel-heading">
          <strong>Узлы и рёбра</strong>
          <label :for="layoutId">Раскладка</label>
          <select :id="layoutId" v-model="layout">
            <option value="force">Силовая</option>
            <option value="circle">По кругу</option>
          </select>
        </figcaption>
        <svg class="network-diagram" viewBox="0 0 396 230" role="img" aria-label="Граф с двумя сообществами и мостом D–E">
          <line
            v-for="{ source, target } in links" :key="edgeKey(source, target)"
            class="edge" :class="{ 'route-edge': isRouteEdge(source, target) }"
            :x1="positions.get(source).x" :y1="positions.get(source).y"
            :x2="positions.get(target).x" :y2="positions.get(target).y"
          />
          <g v-for="node in nodes" :key="node" :transform="`translate(${positions.get(node).x}, ${positions.get(node).y})`">
            <circle r="16" class="vertex" :class="{ 'group-two': groups[1].includes(node), 'route-vertex': highlight && route.includes(node) }" />
            <text text-anchor="middle" dy=".36em">{{ node }}</text>
          </g>
        </svg>
      </figure>

      <figure>
        <figcaption class="panel-heading">
          <strong>Матрица смежности</strong>
          <label :for="orderId">Порядок</label>
          <select :id="orderId" v-model="order">
            <option value="groups">По группам</option>
            <option value="interleaved">Вперемешку</option>
          </select>
        </figcaption>
        <svg class="matrix-diagram" viewBox="0 0 226 230" role="img" aria-label="Та же сеть в виде симметричной матрицы смежности">
          <g v-for="(node, index) in matrixOrder" :key="node">
            <text :x="cellPosition(index) + cellSize / 2" y="23" text-anchor="middle">{{ node }}</text>
            <text x="20" :y="cellPosition(index) + cellSize / 2" dy=".35em" text-anchor="middle">{{ node }}</text>
          </g>
          <g v-for="(row, rowIndex) in matrixOrder" :key="row">
            <rect
              v-for="(column, columnIndex) in matrixOrder" :key="column" class="matrix-cell"
              :class="{
                adjacency: adjacency.has(edgeKey(row, column)),
                'matrix-route': isRouteEdge(row, column),
              }"
              :x="cellPosition(columnIndex)" :y="cellPosition(rowIndex)"
              :width="cellSize" :height="cellSize"
            />
          </g>
        </svg>
      </figure>
    </div>
    <div class="route-controls">
      <button type="button" :aria-pressed="highlight" @click="highlight = !highlight">Путь A → G</button>
      <span role="status">{{ highlight ? route.join(' → ') : 'Найдите путь и поменяйте порядок вершин в матрице.' }}</span>
    </div>
  </div>
</template>

<style scoped>
.network-comparison {
  --graph-line: #537783;
  --graph-frame: #a4bbc2;
  --graph-surface: #f5fafb;
  --graph-group-one: #cfe9ef;
  --graph-group-two: #e2e8fa;
  --graph-fill: #3b7b91;
  --graph-focus: #ab4a13;
  --graph-focus-bg: #ffdfc8;
  margin-top: 0.85rem;
}
.dark .network-comparison {
  --graph-line: #95b5bf;
  --graph-frame: #4c727e;
  --graph-surface: #172f39;
  --graph-group-one: #254c5a;
  --graph-group-two: #393d67;
  --graph-fill: #69a6b8;
  --graph-focus: #ffb789;
  --graph-focus-bg: #684636;
}
.panels {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.15rem;
}
figure { margin: 0; min-width: 0; }
.panel-heading, .route-controls {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.89rem;
  min-height: 2rem;
}
.panel-heading label { margin-left: auto; }
select, button {
  color: inherit;
  border: 1px solid var(--graph-frame);
  border-radius: 0.3rem;
  padding: 0.15rem 0.4rem;
}
select { background: var(--graph-surface); }
button[aria-pressed="true"] { border-color: var(--graph-focus); }
button:focus-visible, select:focus-visible { outline: 2px solid var(--graph-focus); outline-offset: 2px; }
.route-controls { margin-top: 0.5rem; }
svg { display: block; width: 100%; height: 233px; }
.edge { stroke: var(--graph-line); stroke-opacity: 0.7; stroke-width: 1.5; }
.edge.route-edge { stroke: var(--graph-focus); stroke-opacity: 1; stroke-width: 3.5; }
.vertex { fill: var(--graph-group-one); stroke: var(--graph-line); stroke-width: 1.2; }
.vertex.group-two { fill: var(--graph-group-two); }
.vertex.route-vertex { fill: var(--graph-focus-bg); stroke: var(--graph-focus); stroke-width: 2.4; }
.matrix-cell { fill: var(--graph-surface); stroke: var(--graph-frame); stroke-width: 0.8; }
.matrix-cell.adjacency { fill: var(--graph-fill); }
.matrix-cell.matrix-route { fill: var(--graph-focus); }
text { fill: currentColor; font-size: 13px; font-weight: 650; }
</style>
