import { defineConfig } from 'vite';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';

const wasmDir = resolve('node_modules/onnxruntime-web/dist');
const wasmFiles = readdirSync(wasmDir).filter(name => /^ort-wasm.*\.wasm$/.test(name));
const localWasm = {
  name: 'local-onnx-wasm',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const name = decodeURIComponent((req.url || '').split('?')[0].split('/').pop());
      if (!req.url?.includes('/wasm/') || !wasmFiles.includes(name)) return next();
      res.setHeader('Content-Type', 'application/wasm');
      res.end(readFileSync(resolve(wasmDir, name)));
    });
  },
  generateBundle(_, bundle) {
    for (const name of wasmFiles) this.emitFile({ type: 'asset', fileName: `wasm/${name}`, source: readFileSync(resolve(wasmDir, name)) });
    const base = process.env.VITE_BASE_PATH || '/lumen-rag-cave/';
    const publicFiles = [
      ...['handbook', 'mission', 'cookbook'].flatMap(name => [`corpora/${name}.json`, `corpora/${name}.embeddings.json`]),
      ...['config.json', 'tokenizer.json', 'tokenizer_config.json', 'special_tokens_map.json', 'onnx/model_quantized.onnx']
        .map(name => `models/Xenova/all-MiniLM-L6-v2/${name}`),
      ...wasmFiles.map(name => `wasm/${name}`)
    ];
    const files = [base, ...Object.keys(bundle).map(name => base + name), ...publicFiles.map(name => base + name)];
    const hash = createHash('sha256').update(JSON.stringify(files));
    for (const name of publicFiles.filter(name => !name.startsWith('wasm/'))) hash.update(readFileSync(resolve('public', name)));
    const prefix = `lumen-${createHash('sha256').update(base).digest('hex').slice(0, 8)}-`;
    const cacheName = `${prefix}${hash.digest('hex').slice(0, 16)}`;
    this.emitFile({ type: 'asset', fileName: 'sw.js', source: `
const CACHE = ${JSON.stringify(cacheName)};
const FILES = ${JSON.stringify(files)};
self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(${JSON.stringify(prefix)}) && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())));
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request)));
});` });
  }
};

export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/lumen-rag-cave/',
  plugins: [localWasm],
  worker: { format: 'es' },
  build: { target: 'es2020' },
  test: { poolOptions: { threads: { singleThread: true } } }
});
