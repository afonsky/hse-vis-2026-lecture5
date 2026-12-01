<script setup>
import * as d3 from 'd3'
import { onMounted, onUnmounted, ref, nextTick, watch } from 'vue'
import { penguinMeasurements, penguinSpeciesNames } from '../data/penguinLabels.js'

const props = defineProps({
  projections: Array,
  measureLabels: Object,
  selected: String,
})
const emit = defineEmits(['select'])

const svgRef = ref(null)
const containerRef = ref(null)
const formatNumber = d3.formatLocale({ decimal: ',', thousands: '\u202f', grouping: [3] }).format(',.1~f')

let resizeObserver = null

function updateSelectedProjection() {
  d3.select(svgRef.value).selectAll('.projection-point')
    .classed('selected-projection', point => point.id === props.selected)
}
watch(() => props.selected, updateSelectedProjection)

onMounted(async () => {
  // Wait for the next tick to ensure the container is rendered
  await nextTick()

  const container = containerRef.value

  // Parse the data once (autoType coerces the measurements; "NaN" -> NaN)
  const data = props.projections ?? await d3.csv(`${import.meta.env.BASE_URL}penguins.csv`, d3.autoType)

  const columns = props.measureLabels
    ? Object.keys(props.measureLabels)
    : penguinMeasurements.map(measurement => measurement.key)

  // Define the color scale.
  const color = d3.scaleOrdinal()
    .domain(data.map(d => d.species))
    .range(d3.schemeCategory10)

  // Draw (or redraw) the matrix for the container's current size
  const render = () => {
    // Slidev CSS-scales the slide. Measure the unscaled layout in pixels.
    const diagnostics = Boolean(props.projections)
    const width = Math.min(container.clientWidth, diagnostics ? container.clientHeight : 550)
    const height = diagnostics ? width : container.clientHeight

    if (width < 1 || height < 1) return

    const margin = diagnostics
      ? { left: 28, right: 0, top: 0, bottom: 28 }
      : { left: 145, right: 12, top: 31, bottom: 46 }
    const padding = diagnostics ? 28 : 16
    const inset = padding / 2
    const matrixWidth = width - margin.left - margin.right
    const matrixHeight = height - margin.top - margin.bottom
    const cellWidth = matrixWidth / columns.length
    const cellHeight = matrixHeight / columns.length

    const x = columns.map(c => {
      const scale = d3.scaleLinear(d3.extent(data, d => d[c]), [inset, cellWidth - inset])
      return diagnostics ? scale.nice(3) : scale.rangeRound([inset, cellWidth - inset])
    })
    const y = x.map(scale => scale.copy().range([cellHeight - inset, inset]))

    // Horizontal axis (applied separately for each column).
    const tickCount = diagnostics ? 2 : 3
    const tickFormat = diagnostics ? d3.format('.2~f') : formatNumber
    const axisx = d3.axisBottom().tickFormat(tickFormat).tickSize(matrixHeight)
    const xAxis = g => g.selectAll("g").data(x).join("g")
      .attr("transform", (d, i) => `translate(${i * cellWidth},0)`)
      .each(function (scale, index) {
        const horizontalTicks = columns[index] === "body_mass_g" ? 2 : tickCount
        d3.select(this).call(axisx.scale(scale).ticks(horizontalTicks))
      })
      .call(g => g.select(".domain").remove())
      .call(g => g.selectAll(".tick line").attr("stroke", "#ddd"))

    // Vertical axis (applied separately for each row).
    const axisy = d3.axisLeft().ticks(tickCount).tickFormat(tickFormat).tickSize(-matrixWidth)
    const yAxis = g => g.selectAll("g").data(y).join("g")
      .attr("transform", (d, i) => `translate(0,${i * cellHeight})`)
      .each(function (d) { return d3.select(this).call(axisy.scale(d)) })
      .call(g => g.select(".domain").remove())
      .call(g => g.selectAll(".tick line").attr("stroke", "#ddd"))

    const svg = d3.select(svgRef.value)
      .attr("width", width)
      .attr("height", height)
      .attr("viewBox", [-margin.left, -margin.top, width, height])
      .attr("style", "max-width: 100%; height: auto;")

    // Clear any previous render before drawing again
    svg.selectAll("*").remove()

    svg.append("g").call(xAxis)
    svg.append("g").call(yAxis)

    const cell = svg.append("g")
      .selectAll("g")
      .data(d3.cross(d3.range(columns.length), d3.range(columns.length)))
      .join("g")
        .attr("transform", ([i, j]) => `translate(${i * cellWidth},${j * cellHeight})`)

    cell.append("rect")
      .attr("fill", "none")
      .attr("stroke", "#aaa")
      .attr("x", inset + 0.5)
      .attr("y", inset + 0.5)
      .attr("width", cellWidth - padding)
      .attr("height", cellHeight - padding)

    const scatterCells = diagnostics ? cell.filter(([i, j]) => i !== j) : cell
    scatterCells.each(function ([i, j]) {
      d3.select(this).selectAll("circle")
        .data(data.filter(d => !isNaN(d[columns[i]]) && !isNaN(d[columns[j]])))
        .join("circle")
          .attr("cx", d => x[i](d[columns[i]]))
          .attr("cy", d => y[j](d[columns[j]]))
    })

    const circle = scatterCells.selectAll("circle")
    if (diagnostics) {
      circle
        .classed('projection-point', true)
        .on('click', (_, point) => emit('select', point.id))
        .append('title')
        .text(point => point.label)
      updateSelectedProjection()
      svg.append("g")
        .style("font", "bold 10px sans-serif")
        .style("pointer-events", "none")
        .selectAll("text")
        .data(columns)
        .join("text")
        .attr("x", (_, i) => (i + 0.5) * cellWidth)
        .attr("y", (_, i) => (i + 0.5) * cellHeight)
        .attr("dy", ".35em")
        .attr("text-anchor", "middle")
        .attr("fill", "currentColor")
        .text(d => props.measureLabels[d])
    } else {
      circle
        .classed("penguin-point", true)
        .attr("r", 1.65)
        .attr("fill-opacity", 0.65)
        .attr("fill", d => color(d.species))
      addBrush(cell, circle, x, y, [[inset, inset], [cellWidth - inset, cellHeight - inset]])
      addMeasurementLabels(svg, cellWidth, cellHeight, matrixHeight)
    }
  }

  function addMeasurementLabels(svg, cellWidth, cellHeight, matrixHeight) {
    const labels = svg.append("g").attr("class", "measurement-axis-labels")
    labels.selectAll("text.column-label")
      .data(penguinMeasurements)
      .join("text")
      .attr("class", "column-label")
      .attr("x", (_, index) => (index + 0.5) * cellWidth)
      .attr("y", -17)
      .attr("text-anchor", "middle")
      .text(({ name }) => name)
      .append("tspan")
      .attr("x", (_, index) => (index + 0.5) * cellWidth)
      .attr("dy", "1.2em")
      .text(({ units }) => units)

    labels.selectAll("text.row-label")
      .data(penguinMeasurements)
      .join("text")
      .attr("class", "row-label")
      .attr("x", -46)
      .attr("y", (_, index) => (index + 0.5) * cellHeight - 3)
      .attr("text-anchor", "end")
      .text(({ name }) => name)
      .append("tspan")
      .attr("x", -46)
      .attr("dy", "1.2em")
      .text(({ units }) => units)

    const species = color.domain()
    const legend = svg.append("g")
      .attr("class", "measurement-legend")
      .selectAll("g")
      .data(species)
      .join("g")
      .attr("transform", (_, index) => `translate(${12 + index * cellWidth * columns.length / species.length},${matrixHeight + 32})`)
    legend.append("circle").attr("r", 3.5).attr("fill", color)
    legend.append("text")
      .attr("x", 9)
      .attr("dy", ".35em")
      .text(species => penguinSpeciesNames[species] ?? species)
  }

  function addBrush(cell, circle, x, y, extent) {
    // Brushing: highlight points within the selection across the whole matrix.
    const brush = d3.brush()
      .extent(extent)
      .on("start", brushstarted)
      .on("brush", brushed)
      .on("end", brushended)

    cell.call(brush)

    let brushCell

    // Clear the previously-active brush, if any.
    function brushstarted() {
      if (brushCell !== this) {
        d3.select(brushCell).call(brush.move, null)
        brushCell = this
      }
    }

    // Highlight the selected circles.
    function brushed({ selection }, [i, j]) {
      if (selection) {
        const [[x0, y0], [x1, y1]] = selection
        circle.classed("hidden",
          d => x0 > x[i](d[columns[i]])
            || x1 < x[i](d[columns[i]])
            || y0 > y[j](d[columns[j]])
            || y1 < y[j](d[columns[j]]))
      }
    }

    // If the brush is empty, select all circles.
    function brushended({ selection }) {
      if (selection) return
      circle.classed("hidden", false)
    }
  }

  // ResizeObserver fires once the container gets a real size (after the slide
  // transition finishes) and again on any resize, so the chart always renders.
  resizeObserver = new ResizeObserver(() => render())
  resizeObserver.observe(container)
})

onUnmounted(() => {
  if (resizeObserver) resizeObserver.disconnect()
})
</script>

<template>
  <div
    ref="containerRef"
    class="w-full flex justify-center items-center overflow-hidden"
    :class="projections ? 'h-[315px]' : 'h-[390px]'"
  >
    <svg ref="svgRef" :aria-label="projections ? undefined : 'Матрица диаграмм рассеяния измерений пингвинов'" />
  </div>
</template>

<style scoped>
:deep(.measurement-axis-labels) {
  fill: currentColor;
  font-size: 11px;
  font-weight: 650;
}
:deep(.measurement-axis-labels tspan) {
  font-weight: 400;
}
:deep(.measurement-legend text) {
  fill: currentColor;
  font-size: 11px;
}
:deep(.penguin-point.hidden) {
  r: 0.85;
  fill-opacity: 0.24;
}
:deep(.projection-point) {
  r: 4.5;
  fill: #23778b;
  stroke: white;
  stroke-width: 1;
  cursor: pointer;
}
:deep(.projection-point:hover) {
  stroke: #b64c16;
  stroke-width: 1.5;
}
:deep(.selected-projection) {
  r: 6;
  fill: #b64c16;
}
</style>
