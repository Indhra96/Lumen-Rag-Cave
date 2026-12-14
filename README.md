# ✦ Lumen — The RAG Cave

> **Hero GIF:** _Add a recording of your cave here._
>
> **Live demo:** [https://indhrav-bespoke.github.io/lumen-rag-cave/](https://indhrav-bespoke.github.io/lumen-rag-cave/)

Lumen turns retrieval-augmented generation into an interactive experiment.
Explore real local embeddings as crystals, tune a retrieval pipeline, and trace
verbatim answers back to their sources. No account, API key, backend, or remote
inference service is needed. The included documents are fictional.

## Features

- Three small demo collections with precomputed MiniLM embeddings and labeled
  evaluation questions, or bring your own `.txt`, `.md`, or pasted text.
- Fixed, sentence-aware, and paragraph-first chunking with adjustable size and
  overlap; fractured chunks are marked in the cave.
- BM25, cosine similarity, weighted reciprocal-rank fusion, optional MMR
  diversification, and a lightweight lexical/semantic reranker.
- Extractive answers with source citations, low-evidence fog, context ordering,
  and live macro Recall@k, MRR, and context precision.
- Six Failure Museum challenges, saved progress, star ratings, and badges.
- JSON and Python exports, a guided tour, reduced motion, low-power rendering,
  keyboard shortcuts (`/` focuses search; `Escape` dismisses the tooltip).
- Local quantized model inference and PCA in web workers; WebGL cave with
  Three.js, bloom, orbit controls, and GSAP transitions.

## Architecture

```mermaid
flowchart LR
  Docs[Demo or local text] --> Chunk[Chunking lab]
  Chunk --> Cache[Precomputed demo vectors]
  Chunk --> Embed[Embedding worker<br/>local MiniLM + WASM]
  Cache --> PCA[PCA worker]
  Embed --> PCA
  PCA --> Cave[Three.js cave]
  Query[Question] --> Embed
  Query --> Search[BM25 + vector + RRF]
  Embed --> Search
  Search --> Answer[Extractive answer and citations]
  Search --> Metrics[Labeled demo evaluation]
  Search --> Cave
```

The browser fetches application assets from the same origin; it never sends
documents or questions to a server. Transformers.js remote model access is
disabled and the model and ONNX Runtime WASM files are served locally. On a
production build, the service worker caches the app, model, demos, and WASM
files for offline use **after installation completes**. The first visit must
be online, and offline storage may be unavailable or evicted by the browser.
Keep the tab open until the service worker finishes installing before going
offline. The model is approximately 23 MB and the complete first-load cache
is larger because it includes browser-compatible WASM variants.

## How RAG failures are visualized

| Failure | Visualization | Experiment |
| --- | --- | --- |
| A chunk breaks a thought | Pink crack on the crystal | Increase chunk size or use sentence-aware splitting |
| Weak evidence | Hallucination fog and a low-evidence warning | Try a more specific query or another retrieval method |
| Relevant text is missed | An unlit source and lower Recall@k | Increase k or adjust keyword/semantic weighting |
| Redundant context | Similar retrieved crystals | Enable MMR diversity |
| Important context in the middle | Dimmer context-window blocks | Toggle “Best at edges” |
| Exact terminology differs | Keyword and vector rankings disagree | Adjust hybrid weight |

These are educational indicators, not proofs of correctness. A citation points
to the source chunk; the answer consists only of copied source fragments.
The low-evidence heuristic uses query-term overlap and can produce false
positives or negatives. Always check the source.

## Local setup

Requires Node.js 18 or newer and npm.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

Open the URL Vite prints. The model is bundled in `public/models`, and demo
vectors are in `public/corpora`. See
[scripts/download-model.md](scripts/download-model.md) for model provenance
and regeneration instructions. `npm run precompute` rebuilds demo vectors
using the bundled model; it does not fetch models from the internet.

## Deploy to GitHub Pages

1. Push the project to a public GitHub repository on the `main` branch.
2. In **Settings → Pages**, set **Build and deployment → Source** to
   **GitHub Actions**.
3. The included workflow tests, builds, and deploys on each push to `main`.
   It chooses `/repository-name/`, or `/` for a `username.github.io` site.
4. Open the URL shown in the Actions deployment or Pages settings.

For another hosting path set `VITE_BASE_PATH` to an absolute path ending in
`/` when building. Offline caching requires HTTPS or localhost.

## Tech decisions and limitations

- **MiniLM**: quantized `Xenova/all-MiniLM-L6-v2`, 384 dimensions, mean
  pooling and normalization. Model license: Apache-2.0; see the linked model
  card in the download guide. Transformers.js and its dependencies retain
  their own licenses.
- **PCA**: centered embeddings and power iteration in a dedicated worker.
  Axes describe variance, not absolute semantic distance, and signs can flip.
- **Chunking**: sizes and overlap are character counts. Paragraph splitting
  falls back to sentences and then fixed cuts. Long documents are limited to
  100,000 characters and 500 chunks to keep the browser responsive.
- **Evaluation**: macro averages over each demo's small labeled set; a hit
  requires the complete labeled evidence phrase in a retrieved chunk.
  Context precision is the fraction of retrieved chunks with a labeled phrase.
  These toy sets are not production benchmarks.
- **Export**: JSON preserves the current settings. The Python example is a
  LangChain-style starting point using locally installed dependencies and a
  locally provisioned SentenceTransformers model. Its splitter, BM25
  tokenization and reranker are library approximations, not byte-for-byte
  reproductions of the browser pipeline. Review and adapt it before deployment.
- **Performance**: low-power mode disables bloom, lowers pixel ratio and
  renders every other frame. Frame rate depends on device, browser, document
  size, and GPU; 60 FPS cannot be guaranteed.
- **Privacy**: imported text remains in browser memory and is not saved to
  localStorage. Museum progress and tour completion are stored locally.

## Roadmap

- Richer labeled datasets and downloadable evaluation reports.
- Additional projection methods and corpus comparison.
- Optional accessibility-focused non-WebGL view.
- More chunking experiments and retrieval diagnostics.

## License

MIT for project code; see [LICENSE](LICENSE). Third-party dependencies and
model assets are subject to their own licenses.
