import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { chunkText } from '../src/core/chunkers.js';
import { levels } from '../src/game/levels.js';
import { levelComplete } from '../src/game/scoring.js';
import { defaults } from '../src/ui/controls.js';
import { pythonSnippet } from '../src/export/pythonSnippet.js';

const read = name => JSON.parse(readFileSync(new URL(`../public/corpora/${name}.json`, import.meta.url), 'utf8'));
describe('bundled demo data', () => {
  it('has real, matching precomputed vectors for each default chunk and question', () => {
    for (const name of ['handbook', 'mission', 'cookbook']) {
      const corpus = read(name);
      const cached = JSON.parse(readFileSync(new URL(`../public/corpora/${name}.embeddings.json`, import.meta.url), 'utf8'));
      expect(cached.chunks).toEqual(chunkText(corpus.text, defaults).map(chunk => chunk.id));
      expect(cached.vectors).toHaveLength(cached.chunks.length);
      expect(cached.questions).toHaveLength(corpus.eval.length);
      expect(cached.vectors.every(vector => vector.length === 384 && vector.some(value => value !== 0))).toBe(true);
    }
  });
  it('makes every museum question evaluable against its corpus', () => {
    for (const level of levels) {
      const corpus = read(level.corpus), example = corpus.eval.find(item => item.question === level.question);
      expect(example, level.title).toBeDefined();
      expect(example.evidence.every(phrase => corpus.text.includes(phrase)), level.title).toBe(true);
    }
  });
  it('requires the configured fix before completing a level', () => {
    const level = levels[1];
    expect(levelComplete(level, { ...defaults, strategy: 'fixed' }, [{}])).toBe(false);
    expect(levelComplete(level, { ...defaults, strategy: 'sentence' }, [{}])).toBe(true);
    expect(levelComplete(level, { ...defaults, strategy: 'sentence' }, [])).toBe(false);
  });
  it('includes chosen retrieval settings in the Python export', () => {
    const snippet = pythonSnippet({ ...defaults, method: 'bm25', mmr: true });
    expect(snippet).toContain('"method": "bm25"');
    expect(snippet).toContain('"mmr": True');
  });
});
