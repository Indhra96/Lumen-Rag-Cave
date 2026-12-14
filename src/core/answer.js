import { tokenize } from './bm25.js';
/** Return only verbatim source sentences, with their chunk indexes. */
export function extractAnswer(query, results) {
  const terms = new Set(tokenize(query));
  const candidates = [];
  const seen = new Set();
  for (const result of results) {
    for (const sentence of result.chunk.text.match(/[^.!?\n]+(?:[.!?]+|$)/g) || []) {
      const text = sentence.trim();
      if (text.length < 20 || seen.has(text)) continue;
      seen.add(text);
      const words = new Set(tokenize(text));
      const matches = [...terms].filter(term => words.has(term)).length;
      if (matches) candidates.push({ text, index: result.index, relevance: matches / Math.max(terms.size, 1) });
    }
  }
  candidates.sort((a, b) => b.relevance - a.relevance);
  const best = candidates.slice(0, 3);
  return { sentences: best, weak: !best.length || best[0].relevance < 0.34 };
}
