import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pipeline, env } from '@xenova/transformers';
import { chunkText } from '../src/core/chunkers.js';

env.allowRemoteModels = false;
env.localModelPath = resolve('public/models');
const embed = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2', { quantized: true });
for (const name of ['handbook', 'mission', 'cookbook']) {
  const corpus = JSON.parse(await readFile(`public/corpora/${name}.json`, 'utf8'));
  const chunks = chunkText(corpus.text, { size: 400, overlap: 60, strategy: 'sentence' });
  const texts = [...chunks.map(chunk => chunk.text), ...corpus.eval.map(item => item.question)];
  const vectors = [];
  for (const text of texts) {
    const output = await embed(text, { pooling: 'mean', normalize: true });
    vectors.push(Array.from(output.data, value => Number(value.toFixed(7))));
  }
  await writeFile(`public/corpora/${name}.embeddings.json`, JSON.stringify({
    settings: { size: 400, overlap: 60, strategy: 'sentence' },
    chunks: chunks.map(chunk => chunk.id),
    vectors: vectors.slice(0, chunks.length),
    questions: vectors.slice(chunks.length)
  }));
  console.log(`Precomputed ${name}: ${texts.length} embeddings`);
}
