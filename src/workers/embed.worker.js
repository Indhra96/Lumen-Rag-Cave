import { env, pipeline } from '@xenova/transformers';

// SECURITY_NOTE: Both model and WASM assets are resolved from this origin only.
env.allowRemoteModels = false;
env.allowLocalModels = true;
env.localModelPath = `${self.location.origin}${import.meta.env.BASE_URL}models/`;
env.backends.onnx.wasm.wasmPaths = `${self.location.origin}${import.meta.env.BASE_URL}wasm/`;
env.backends.onnx.wasm.numThreads = 1;
let extractor;

self.onmessage = async ({ data }) => {
  const { id, texts } = data;
  try {
    if (!extractor) {
      self.postMessage({ id, progress: 'Loading the local embedding model…' });
      extractor = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2', { quantized: true });
    }
    const vectors = [];
    for (let i = 0; i < texts.length; i++) {
      const output = await extractor(texts[i], { pooling: 'mean', normalize: true });
      vectors.push(Array.from(output.data));
      if (texts.length > 1) self.postMessage({ id, progress: `Embedding ${i + 1} / ${texts.length}` });
    }
    self.postMessage({ id, vectors });
  } catch (error) {
    self.postMessage({ id, error: error instanceof Error ? error.message : String(error) });
  }
};
