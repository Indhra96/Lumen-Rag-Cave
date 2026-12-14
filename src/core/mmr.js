import { cosine } from './vector.js';
/** Select relevant results while penalizing similarity to already selected chunks. */
export function mmr(scores, vectors, count, lambda = 0.65) {
  const remaining = scores.map((score, index) => ({ score, index }));
  const selected = [];
  while (remaining.length && selected.length < count) {
    let best = 0, bestScore = -Infinity;
    remaining.forEach((candidate, i) => {
      const redundancy = selected.length ? Math.max(...selected.map(item => cosine(vectors[candidate.index], vectors[item.index]))) : 0;
      const value = lambda * candidate.score - (1 - lambda) * Math.max(0, redundancy);
      if (value > bestScore) { best = i; bestScore = value; }
    });
    selected.push(remaining.splice(best, 1)[0]);
  }
  return selected;
}
