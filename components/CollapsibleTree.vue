<script setup>
import { hierarchy, linkHorizontal, tree } from 'd3'
import { computed, ref } from 'vue'

// Layout inspired by Mike Bostock's Collapsible tree on Observable.
const topics = {
  id: 'publications', name: 'Публикации', children: [
    { id: 'science', name: 'Научные данные', children: [
      { id: 'fields', name: 'Поля', children: [
        { id: 'scalar', name: 'Скалярные' },
        { id: 'vector', name: 'Векторные' },
      ] },
      { id: 'volumes', name: 'Объёмы', children: [
        { id: 'slices', name: 'Срезы' },
        { id: 'rendering', name: 'Рендеринг' },
      ] },
    ] },
    { id: 'analytics', name: 'Визуальный анализ', children: [
      { id: 'networks', name: 'Сети', children: [
        { id: 'paths', name: 'Пути' },
        { id: 'communities', name: 'Сообщества' },
      ] },
      { id: 'texts', name: 'Тексты', children: [
        { id: 'themes', name: 'Темы' },
        { id: 'documents', name: 'Коллекции' },
      ] },
    ] },
    { id: 'interaction', name: 'Взаимодействие', children: [
      { id: 'navigation', name: 'Навигация' },
      { id: 'selection', name: 'Выделение' },
    ] },
  ],
}

const width = 880
const height = 326
const nodeWidth = 176
const collapsed = ref(new Set(['volumes', 'networks', 'interaction']))

const layout = tree()
  .nodeSize([26, 225])
  .separation((a, b) => a.parent === b.parent ? 1 : 1.35)
const branchPath = linkHorizontal()
  .source(({ source }) => [source.y + nodeWidth, source.x])
  .target(({ target }) => [target.y, target.x])

const graph = computed(() => {
  const root = layout(hierarchy(topics, topic => (
    collapsed.value.has(topic.id) ? undefined : topic.children
  )))
  const nodes = []
  root.eachBefore(node => nodes.push(node))
  const rows = nodes.map(node => node.x)
  const offset = (height - Math.min(...rows) - Math.max(...rows)) / 2
  for (const node of nodes) {
    node.x += offset
    node.y += 14
  }
  return { nodes, links: root.links() }
})

function toggleBranch(id) {
  if (collapsed.value.has(id)) collapsed.value.delete(id)
  else collapsed.value.add(id)
}
</script>

<template>
  <div
    class="collapsible-tree"
    role="group"
    aria-label="Дерево тем публикаций"
    :style="{ aspectRatio: `${width} / ${height}`, '--node-width': `${nodeWidth / width * 100}%` }"
  >
    <svg :viewBox="`0 0 ${width} ${height}`" aria-hidden="true">
      <path v-for="link in graph.links" :key="link.target.data.id" :d="branchPath(link)" />
    </svg>
    <component
      :is="node.data.children ? 'button' : 'span'"
      v-for="node in graph.nodes"
      :key="node.data.id"
      class="tree-node"
      :style="{ left: `${node.y / width * 100}%`, top: `${node.x / height * 100}%` }"
      :type="node.data.children ? 'button' : undefined"
      :aria-expanded="node.data.children ? Boolean(node.children) : undefined"
      @click="node.data.children && toggleBranch(node.data.id)"
    >
      <span class="node-mark" aria-hidden="true">{{ node.data.children ? (node.children ? '−' : '+') : '•' }}</span>
      {{ node.data.name }}
    </component>
  </div>
</template>

<style scoped>
.collapsible-tree {
  --tree-ink: #165c71;
  --tree-link: #809ca8;
  --tree-surface: #f0f7fa;
  --tree-collapsed: #d3ebf2;
  position: relative;
}
.dark .collapsible-tree {
  --tree-ink: #a7deeb;
  --tree-link: #638590;
  --tree-surface: #213940;
  --tree-collapsed: #2f515a;
}
svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  fill: none;
  stroke: var(--tree-link);
  stroke-width: 1.35;
  pointer-events: none;
}
.tree-node {
  position: absolute;
  transform: translateY(-50%);
  width: var(--node-width);
  display: flex;
  align-items: center;
  gap: 0.3rem;
  box-sizing: border-box;
  padding: 0.06rem 0.35rem;
  font-size: 0.87rem;
  line-height: 1.2rem;
  text-align: left;
  white-space: nowrap;
}
button.tree-node {
  border: 1px solid var(--tree-link);
  border-radius: 0.32rem;
  background: var(--tree-surface);
  font-weight: 600;
}
button[aria-expanded="false"] {
  background: var(--tree-collapsed);
}
button:hover, button:focus-visible {
  outline: 2px solid var(--tree-ink);
  outline-offset: 1px;
  z-index: 1;
}
.node-mark {
  color: var(--tree-ink);
  flex: 0 0 0.7rem;
  text-align: center;
  font-weight: 750;
}
</style>
