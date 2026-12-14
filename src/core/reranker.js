import { tokenize } from './bm25.js';
/** Blend exact query-term coverage with embedding relevance. */
export function rerank(chunks, query, semanticScores) {
  const terms = new Set(tokenize(query));
  return chunks.map((chunk, index) => {
    const words = new Set(tokenize(chunk.text));
    const overlap = terms.size ? [...terms].filter(term => words.has(term)).length / terms.size : 0;
    return 0.55 * overlap + 0.45 * Math.max(0, semanticScores[index]);
  });
}
