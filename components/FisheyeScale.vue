<script setup lang="ts">
import { ref, useId } from 'vue'

const focusId = useId()
const last = 10
const focus = ref(5)
const ticks = Array.from({ length: last + 1 }, (_, index) => index)
const scales = [
  { title: 'Исходная шкала', distort: false },
  { title: 'Та же шкала под линзой', distort: true },
]

function tickPosition(tick: number, distort: boolean) {
  const offset = tick - focus.value
  if (!distort || offset === 0)
    return tick / last * 100

  // Stretch the interval near the focus, keeping both endpoints fixed.
  const span = offset < 0 ? focus.value : last - focus.value
  const distortion = 3
  const shifted = offset * (distortion + 1) * span / (span + distortion * Math.abs(offset))
  return (focus.value + shifted) / last * 100
}
</script>

<template>
  <div class="fisheye">
    <figure v-for="scale in scales" :key="scale.title">
      <figcaption>{{ scale.title }}</figcaption>
      <ol class="scale" :aria-label="scale.title">
        <li
          v-for="tick in ticks" :key="tick" :class="{ 'at-focus': tick === focus }"
          :style="{ left: `${tickPosition(tick, scale.distort)}%` }"
        >
          <span>{{ tick }}</span>
        </li>
      </ol>
    </figure>
    <div class="focus-control">
      <label :for="focusId">Фокус</label>
      <input :id="focusId" v-model.number="focus" type="range" min="1" :max="last - 1" step="1">
      <output :for="focusId">{{ focus }}</output>
    </div>
  </div>
</template>

<style scoped>
.fisheye {
  --axis: #165c71;
  --focus: #ab4a13;
  --boundary: #c3d6e0;
  margin: 1.3rem 0 0;
}
.dark .fisheye {
  --axis: #8cdaea;
  --focus: #ffb789;
  --boundary: #45636d;
}
figure {
  border: 1px solid var(--boundary);
  border-radius: 0.55rem;
  padding: 0.75rem 1.5rem;
  margin: 0 0 0.7rem;
}
figcaption {
  font-size: 1rem;
  font-weight: 650;
}
.scale {
  list-style: none;
  position: relative;
  height: 2.85rem;
  padding: 0;
  margin: 0.6rem 0.8rem 0;
  background: linear-gradient(var(--axis), var(--axis)) left 0.62rem / 100% 1px no-repeat;
}
.scale li {
  color: var(--axis);
  position: absolute;
  transform: translateX(-50%);
  text-align: center;
  margin: 0;
}
.scale li::before {
  content: '';
  display: block;
  width: 0.7rem;
  height: 0.7rem;
  margin: 0.3rem auto 0.2rem;
  border-radius: 50%;
  background: currentColor;
}
.scale li.at-focus {
  color: var(--focus);
  font-weight: 700;
}
.scale li.at-focus::before {
  outline: 2px solid currentColor;
  outline-offset: 3px;
}
.scale li span {
  font-size: 0.85rem;
}
.focus-control {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  font-size: 0.95rem;
  padding-top: 0.35rem;
}
input {
  width: 15rem;
  accent-color: var(--axis);
}
</style>
