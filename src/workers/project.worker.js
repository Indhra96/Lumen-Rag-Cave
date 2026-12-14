/** Center embeddings and use power iteration with deflation for three PCA axes. */
function project(vectors) {
  if (!vectors.length) return [];
  const n = vectors.length, dimensions = vectors[0].length;
  const means = Array(dimensions).fill(0);
  for (const vector of vectors) for (let j = 0; j < dimensions; j++) means[j] += vector[j] / n;
  const centered = vectors.map(vector => vector.map((value, j) => value - means[j]));
  const axes = [];
  for (let component = 0; component < 3; component++) {
    let axis = Array.from({ length: dimensions }, (_, j) => Math.sin((j + 1) * (component + 1) * 1.37));
    for (let iteration = 0; iteration < 16; iteration++) {
      const next = Array(dimensions).fill(0);
      for (const row of centered) {
        let dot = 0;
        for (let j = 0; j < dimensions; j++) dot += row[j] * axis[j];
        for (let j = 0; j < dimensions; j++) next[j] += row[j] * dot;
      }
      for (const previous of axes) {
        const dot = next.reduce((sum, value, j) => sum + value * previous[j], 0);
        for (let j = 0; j < dimensions; j++) next[j] -= dot * previous[j];
      }
      const magnitude = Math.hypot(...next);
      if (magnitude < 1e-12) { axis = Array(dimensions).fill(0); break; }
      axis = next.map(value => value / magnitude);
    }
    axes.push(axis);
  }
  const points = centered.map(row => axes.map(axis => row.reduce((sum, value, j) => sum + value * axis[j], 0)));
  const scale = Math.max(...points.flat().map(Math.abs), 0.001);
  return points.map(point => point.map(value => value / scale));
}
self.onmessage = ({ data }) => {
  try { self.postMessage({ id: data.id, points: project(data.vectors) }); }
  catch (error) { self.postMessage({ id: data.id, error: error instanceof Error ? error.message : String(error) }); }
};
