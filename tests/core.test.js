import { describe, expect, it } from 'vitest';
import { chunkText } from '../src/core/chunkers.js';
import { buildBM25, bm25Scores } from '../src/core/bm25.js';
import { reciprocalRankFusion } from '../src/core/hybrid.js';
import { evaluate } from '../src/core/metrics.js';
import { extractAnswer } from '../src/core/answer.js';

describe('chunking', () => {
  it('covers the source with bounded overlapping chunks', () => {
    const text = 'The first sentence is clear. The next sentence is also here. Finally we finish.';
    const chunks = chunkText(text, { size: 35, overlap: 5, strategy: 'fixed' });
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.every(c => c.text.length <= 35 && text.slice(c.start, c.end) === c.text)).toBe(true);
    expect(chunks[1].start).toBeLessThan(chunks[0].end);
    expect(chunks.some(c => c.cracked)).toBe(true);
  });
  it('rejects invalid overlap and respects sentence boundaries', () => {
    expect(() => chunkText('hello', { size: 20, overlap: 20 })).toThrow();
    const chunks = chunkText('A long first sentence ends here. A second sentence also ends here.', { size: 40, overlap: 0, strategy: 'sentence' });
    expect(chunks[0].text.endsWith('.')).toBe(true);
  });
});
describe('BM25 and fusion', () => {
  it('ranks matching documents and handles missing terms', () => {
    const index = buildBM25([{ text: 'rocket launch rocket' }, { text: 'garden seed' }]);
    expect(bm25Scores(index, 'rocket')[0]).toBeGreaterThan(bm25Scores(index, 'rocket')[1]);
    expect(bm25Scores(index, 'unknown')).toEqual([0, 0]);
  });
  it('honors the fusion weight', () => {
    const lexical = [10, 0], vector = [0, 1];
    expect(reciprocalRankFusion(lexical, vector, 0)[0]).toBeGreaterThan(reciprocalRankFusion(lexical, vector, 0)[1]);
    expect(reciprocalRankFusion(lexical, vector, 1)[1]).toBeGreaterThan(reciprocalRankFusion(lexical, vector, 1)[0]);
  });
});
describe('evaluation and answers', () => {
  it('calculates macro metrics with multiple evidence labels', () => {
    const examples = [{ evidence: ['alpha', 'beta'] }];
    const result = evaluate(examples, () => [{ text: 'noise' }, { text: 'alpha' }], 2);
    expect(result).toEqual({ recall: 0.5, mrr: 0.5, precision: 0.5 });
  });
  it('never invents answer sentences and flags missing evidence', () => {
    const results = [{ index: 0, chunk: { text: 'The rocket launches at dawn.' } }];
    expect(extractAnswer('rocket launch', results).sentences[0].text).toBe('The rocket launches at dawn.');
    expect(extractAnswer('bananas', results).weak).toBe(true);
  });
});
