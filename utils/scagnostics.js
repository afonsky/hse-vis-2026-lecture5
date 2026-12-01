import { extent, quantileSorted, scaleLinear, sum } from 'd3'

// Prim's algorithm on the normalized, small point clouds used in the lecture.
function minimumSpanningTree(points) {
  const visited = new Uint8Array(points.length)
  const distance = new Float64Array(points.length).fill(Infinity)
  const parent = new Int32Array(points.length).fill(-1)
  const edges = []
  distance[0] = 0

  for (let step = 0; step < points.length; step++) {
    let node = -1
    for (let candidate = 0; candidate < points.length; candidate++) {
      if (!visited[candidate] && (node === -1 || distance[candidate] < distance[node]))
        node = candidate
    }

    visited[node] = 1
    if (parent[node] !== -1)
      edges.push({ from: parent[node], to: node, length: Math.sqrt(distance[node]) })

    const [x, y] = points[node]
    points.forEach(([otherX, otherY], candidate) => {
      const squared = (x - otherX) ** 2 + (y - otherY) ** 2
      if (!visited[candidate] && squared < distance[candidate]) {
        parent[candidate] = node
        distance[candidate] = squared
      }
    })
  }
  return edges.sort((a, b) => a.length - b.length)
}

function averageRanks(values) {
  const order = values.map((_, index) => index).sort((a, b) => values[a] - values[b])
  const ranks = new Float64Array(values.length)
  for (let start = 0; start < order.length;) {
    let end = start + 1
    while (end < order.length && values[order[end]] === values[order[start]])
      end++
    for (let index = start; index < end; index++)
      ranks[order[index]] = (start + end - 1) / 2
    start = end
  }
  return ranks
}

function monotonicity(points) {
  const x = averageRanks(points.map(point => point[0]))
  const y = averageRanks(points.map(point => point[1]))
  const rankMean = (points.length - 1) / 2
  let xx = 0, yy = 0, xy = 0
  x.forEach((value, index) => {
    const dx = value - rankMean
    const dy = y[index] - rankMean
    xx += dx * dx
    yy += dy * dy
    xy += dx * dy
  })
  return xx && yy ? Math.min(1, xy ** 2 / (xx * yy)) : 0
}

// Three measures from Wilkinson et al. (2005), calculated directly without
// hexagonal binning. Detect the outlying leaves once before the other measures.
export function scoreProjection(points) {
  if (points.length < 2)
    return { outlying: 0, skewed: 0, monotonic: 0 }

  const x = scaleLinear(extent(points, point => point[0]), [0, 1])
  const y = scaleLinear(extent(points, point => point[1]), [0, 1])
  const normalized = points.map(([a, b]) => [x(a), y(b)])
  const edges = minimumSpanningTree(normalized)
  const lower = quantileSorted(edges, 0.25, edge => edge.length)
  const upper = quantileSorted(edges, 0.75, edge => edge.length)
  const cutoff = upper + 1.5 * (upper - lower)
  const degree = new Uint16Array(points.length)
  for (const { from, to } of edges) {
    degree[from]++
    degree[to]++
  }

  const outliers = new Set()
  let outlyingLength = 0
  for (const { from, to, length } of edges) {
    if (length <= cutoff || (degree[from] > 1 && degree[to] > 1)) continue
    outlyingLength += length
    if (degree[from] === 1) outliers.add(from)
    if (degree[to] === 1) outliers.add(to)
  }

  const retained = normalized.filter((_, index) => !outliers.has(index))
  const retainedEdges = outliers.size ? minimumSpanningTree(retained) : edges
  const q10 = quantileSorted(retainedEdges, 0.10, edge => edge.length)
  const q50 = quantileSorted(retainedEdges, 0.50, edge => edge.length)
  const q90 = quantileSorted(retainedEdges, 0.90, edge => edge.length)
  const totalLength = sum(edges, edge => edge.length)

  return {
    outlying: totalLength ? outlyingLength / totalLength : 0,
    skewed: q90 > q10 ? (q90 - q50) / (q90 - q10) : 0,
    monotonic: monotonicity(retained),
  }
}
