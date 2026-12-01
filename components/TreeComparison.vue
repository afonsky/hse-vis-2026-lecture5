<script setup>
import { hierarchy, linkVertical, tree, treemap, treemapBinary } from 'd3'
import { computed, ref, useId } from 'vue'

const folders = {
  id: 'project', name: 'Проект', children: [
    { id: 'data', name: 'Данные', children: [
      { id: 'raw', name: 'Сырые', size: 36 },
      { id: 'processed', name: 'Готовые', size: 24 },
    ] },
    { id: 'report', name: 'Отчёт', children: [
      { id: 'text', name: 'Текст', size: 25 },
      { id: 'images', name: 'Рисунки', size: 15 },
    ] },
  ],
}
const root = hierarchy(folders).sum(folder => folder.size ?? 0)
const treeLayout = tree().size([364, 148]).separation(() => 1)(root.copy())
const treeLinks = treeLayout.links()
const treeNodes = treeLayout.descendants()
const connection = linkVertical().x(node => node.x + 16).y(node => node.y + 39)
const areaNodes = treemap()
  .tile(treemapBinary)
  .size([388, 212])
  .paddingOuter(4)
  .paddingTop(node => node.depth === 1 ? 28 : 4)
  .paddingInner(5)(root.copy())
  .descendants()
  .filter(node => node.depth > 0)

const selectId = useId()
const selected = ref('')
const focus = computed(() => treeNodes.find(node => node.data.id === selected.value))
const selectedFolders = computed(() => new Set(focus.value
  ? [...focus.value.ancestors(), ...focus.value.descendants()].map(node => node.data.id)
  : []))
const focusPath = computed(() => focus.value?.ancestors().reverse().map(node => node.data.name).join(' → '))
const isReport = node => node.ancestors().some(parent => parent.data.id === 'report')
const isSelected = node => selectedFolders.value.has(node.data.id)

function choose(node) {
  selected.value = node.depth === 0 || selected.value === node.data.id ? '' : node.data.id
}
</script>

<template>
  <div class="tree-comparison">
    <div class="folder-controls">
      <label :for="selectId">Выделить папку</label>
      <select :id="selectId" v-model="selected">
        <option value="">Весь проект</option>
        <option v-for="node in treeNodes.slice(1)" :key="node.data.id" :value="node.data.id">
          {{ node.data.name }} · {{ node.value }} МБ
        </option>
      </select>
      <span role="status">{{ focus ? `${focusPath} · ${focus.value} МБ` : `Проект · ${root.value} МБ` }}</span>
    </div>

    <div class="panels">
      <figure>
        <figcaption>Дерево связей</figcaption>
        <svg viewBox="0 0 396 220" role="img" aria-label="Иерархия папок в виде узлов и связей">
          <path
            v-for="link in treeLinks" :key="link.target.data.id"
            class="connection" :class="{ 'selected-connection': isSelected(link.target) }"
            :d="connection(link)"
          />
          <g
            v-for="node in treeNodes" :key="node.data.id"
            class="folder-node" :class="{ report: isReport(node), 'selected-node': isSelected(node) }"
            :transform="`translate(${node.x + 16}, ${node.y + 39})`"
            @click="choose(node)"
          >
            <rect x="-40" y="-13" width="80" height="26" rx="4" />
            <text text-anchor="middle" dy=".35em">{{ node.data.name }}</text>
          </g>
        </svg>
      </figure>

      <figure>
        <figcaption>Treemap · площадь по объёму</figcaption>
        <svg viewBox="0 0 388 220" role="img" aria-label="Та же иерархия в виде вложенных прямоугольников, площадь показывает объём">
          <g
            v-for="node in areaNodes" :key="node.data.id"
            class="folder-area" :class="{ report: isReport(node), leaf: !node.children, 'selected-node': isSelected(node) }"
            @click="choose(node)"
          >
            <rect :x="node.x0" :y="node.y0" :width="node.x1 - node.x0" :height="node.y1 - node.y0" rx="4" />
            <text v-if="node.children" :x="node.x0 + 8" :y="node.y0 + 18">
              {{ node.data.name }} · {{ node.value }} МБ
            </text>
            <template v-else>
              <text :x="(node.x0 + node.x1) / 2" :y="(node.y0 + node.y1) / 2 - 3" text-anchor="middle">{{ node.data.name }}</text>
              <text :x="(node.x0 + node.x1) / 2" :y="(node.y0 + node.y1) / 2 + 16" text-anchor="middle">{{ node.value }} МБ</text>
            </template>
          </g>
        </svg>
      </figure>
    </div>
  </div>
</template>

<style scoped>
.tree-comparison {
  --tree-line: #537783;
  --tree-frame: #a4bbc2;
  --tree-surface: #f5fafb;
  --tree-data: #cfe9ef;
  --tree-report: #e2e8fa;
  --tree-focus: #ab4a13;
  --tree-focus-bg: #ffdfc8;
  margin-top: 0.85rem;
}
.dark .tree-comparison {
  --tree-line: #95b5bf;
  --tree-frame: #4c727e;
  --tree-surface: #172f39;
  --tree-data: #254c5a;
  --tree-report: #393d67;
  --tree-focus: #ffb789;
  --tree-focus-bg: #684636;
}
.folder-controls {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  min-height: 2rem;
  font-size: 0.91rem;
}
select {
  background: var(--tree-surface);
  color: inherit;
  border: 1px solid var(--tree-frame);
  border-radius: 0.3rem;
  padding: 0.15rem 0.4rem;
}
select:focus-visible { outline: 2px solid var(--tree-focus); outline-offset: 2px; }
.panels {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.15rem;
  margin-top: 0.7rem;
}
figure { margin: 0; min-width: 0; }
figcaption { font-size: 0.96rem; font-weight: 650; }
svg { display: block; width: 100%; height: 233px; }
.connection { fill: none; stroke: var(--tree-line); stroke-width: 1.5; }
.connection.selected-connection { stroke: var(--tree-focus); stroke-width: 2.5; }
.folder-node, .folder-area { cursor: pointer; }
.folder-node rect, .folder-area.leaf rect { fill: var(--tree-data); stroke: var(--tree-line); stroke-width: 1; }
.folder-node.report rect, .folder-area.report.leaf rect { fill: var(--tree-report); }
.folder-area:not(.leaf) rect { fill: var(--tree-surface); stroke: var(--tree-line); stroke-width: 1.5; }
.folder-node.selected-node rect, .folder-area.selected-node rect { stroke: var(--tree-focus); stroke-width: 2; }
.folder-node.selected-node rect, .folder-area.leaf.selected-node rect { fill: var(--tree-focus-bg); }
text { fill: currentColor; font-size: 13px; font-weight: 620; }
</style>
