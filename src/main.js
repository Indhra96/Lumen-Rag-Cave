import './styles/main.css';
import { mountPanels } from './ui/panels.js';
import { defaults, readSettings, setSettings, updateLabels } from './ui/controls.js';
import { renderMetrics } from './ui/dashboard.js';
import { startTour } from './ui/onboarding.js';
import { chunkText } from './core/chunkers.js';
import { buildBM25, bm25Scores } from './core/bm25.js';
import { vectorScores } from './core/vector.js';
import { reciprocalRankFusion } from './core/hybrid.js';
import { mmr } from './core/mmr.js';
import { rerank } from './core/reranker.js';
import { extractAnswer } from './core/answer.js';
import { evaluate } from './core/metrics.js';
import { levels } from './game/levels.js';
import { levelComplete, starsFor } from './game/scoring.js';
import { badgeFor, loadProgress, saveProgress } from './game/badges.js';
import { exportConfig } from './export/configExport.js';
import { exportPython } from './export/pythonSnippet.js';

const root = document.querySelector('#app');
mountPanels(root);
const $ = selector => root.querySelector(selector);
const base = import.meta.env.BASE_URL;
const state = { corpus: null, precomputed: null, chunks: [], vectors: [], index: null, queryVector: null, queryText: '', results: [], cave: null, generation: 0, activeLevel: null, attempts: 0, progress: loadProgress() };
const settings = () => readSettings(root);
let statusTimer;
function status(message, persistent = false) {
  $('#status').textContent = message;
  clearTimeout(statusTimer);
  if (!persistent) statusTimer = setTimeout(() => { $('#status').textContent = ''; }, 4500);
}
function workerClient(worker) {
  let next = 0;
  const pending = new Map();
  worker.onmessage = ({ data }) => {
    const request = pending.get(data.id);
    if (!request) return;
    if (data.progress) { status(data.progress, true); return; }
    pending.delete(data.id);
    if (data.error) request.reject(new Error(data.error)); else request.resolve(data);
  };
  worker.onerror = event => {
    for (const request of pending.values()) request.reject(new Error(event.message || 'Worker failed'));
    pending.clear();
  };
  return data => new Promise((resolve, reject) => { const id = ++next; pending.set(id, { resolve, reject }); worker.postMessage({ ...data, id }); });
}
let embedRequest, projectRequest;
function embed(texts) {
  if (!embedRequest) embedRequest = workerClient(new Worker(new URL('./workers/embed.worker.js', import.meta.url), { type: 'module' }));
  return embedRequest({ texts }).then(result => result.vectors);
}
function project(vectors) {
  if (!projectRequest) projectRequest = workerClient(new Worker(new URL('./workers/project.worker.js', import.meta.url), { type: 'module' }));
  return projectRequest({ vectors }).then(result => result.points);
}
async function localJSON(path) {
  const response = await fetch(`${base}${path}`);
  if (!response.ok) throw new Error(`Could not load ${path} (${response.status})`);
  return response.json();
}
function rank(query, vector) {
  const s = settings(), lexical = bm25Scores(state.index, query), semantic = vectorScores(state.vectors, vector);
  let scores = s.method === 'bm25' ? lexical : s.method === 'vector' ? semantic : reciprocalRankFusion(lexical, semantic, s.weight);
  if (s.rerank) scores = rerank(state.chunks, query, semantic);
  let ranked;
  if (s.mmr) {
    const min = Math.min(...scores), max = Math.max(...scores);
    const normalized = scores.map(score => max > min ? (score - min) / (max - min) : 0);
    ranked = mmr(normalized, state.vectors, s.k).map(item => ({ index: item.index, score: scores[item.index] }));
  } else ranked = scores.map((score, index) => ({ index, score })).sort((a, b) => b.score - a.score || a.index - b.index).slice(0, s.k);
  return ranked.map(item => ({ ...item, chunk: state.chunks[item.index] }));
}
function renderContext() {
  const context = $('#context');
  context.replaceChildren();
  if (!state.results.length) { context.className = 'context-empty'; context.textContent = 'Your retrieved chunks will appear here.'; return; }
  context.className = 'context-bar';
  let results = [...state.results];
  if ($('#edge-order').checked) {
    const ordered = Array(results.length); let left = 0, right = results.length - 1;
    results.forEach((result, index) => { ordered[index % 2 ? right-- : left++] = result; });
    results = ordered;
  }
  results.forEach((result, index) => {
    const item = document.createElement('div'); item.className = 'context-chunk';
    const middle = results.length > 2 ? 1 - Math.abs(index - (results.length - 1) / 2) / ((results.length - 1) / 2) : 0;
    item.style.opacity = String(1 - middle * 0.6); item.textContent = `#${state.results.indexOf(result) + 1}`; item.title = result.chunk.text;
    context.append(item);
  });
}
function renderAnswer(answer) {
  const panel = $('#answer'); panel.className = ''; panel.replaceChildren();
  if (answer.weak) {
    const warning = document.createElement('div'); warning.className = 'warning'; warning.textContent = 'Low evidence — verify the sources before relying on this answer.'; panel.append(warning);
  }
  if (!answer.sentences.length) {
    const empty = document.createElement('p'); empty.className = 'muted small'; empty.textContent = 'No supporting sentence matched the question.'; panel.append(empty);
  } else {
    const paragraph = document.createElement('p'); paragraph.className = 'answer-text';
    for (const sentence of answer.sentences) {
      const span = document.createElement('span'); span.textContent = sentence.text + ' '; paragraph.append(span);
      const citation = document.createElement('button'); citation.className = 'citation'; citation.dataset.index = sentence.index;
      citation.textContent = `[${state.results.findIndex(result => result.index === sentence.index) + 1}]`;
      citation.title = 'Source crystal'; paragraph.append(citation, document.createTextNode(' '));
    }
    panel.append(paragraph);
  }
  const list = document.createElement('div'); list.className = 'source-list';
  state.results.forEach((result, index) => {
    const source = document.createElement('div'); source.className = 'source';
    const title = document.createElement('strong'); title.textContent = `✦ SOURCE ${index + 1} · ${result.score.toFixed(3)}`;
    const text = document.createElement('span'); text.textContent = result.chunk.text;
    source.append(title, text); list.append(source);
  });
  panel.append(list);
}
function updateMetrics() {
  if (!state.corpus?.eval?.length || !state.precomputed?.questions) {
    $('#metrics').replaceChildren(); const note = document.createElement('p'); note.className = 'muted small'; note.textContent = 'Metrics require labeled demo questions.'; $('#metrics').append(note); return;
  }
  const examples = state.corpus.eval.map((example, index) => ({ ...example, vector: state.precomputed.questions[index] }));
  const metrics = evaluate(examples, example => rank(example.question, example.vector).map(item => item.chunk), settings().k);
  renderMetrics($('#metrics'), metrics, examples.length);
}
function refreshResults() {
  if (state.queryVector && state.queryText === $('#query').value.trim()) {
    state.results = rank(state.queryText, state.queryVector);
    const answer = extractAnswer(state.queryText, state.results);
    renderAnswer(answer); state.cave.showResults(state.results, answer.weak);
    $('#cave-message').hidden = !answer.weak;
    $('#cave-message').textContent = '☁  Hallucination fog · low evidence';
  } else { state.results = []; }
  renderContext();
  updateMetrics();
}
async function rebuild() {
  if (!state.corpus) return;
  const generation = ++state.generation;
  $('#ask').disabled = true;
  const s = settings();
  try {
    const chunks = chunkText(state.corpus.text, s);
    if (!chunks.length) throw new Error('Add some text before building the cave.');
    if (chunks.length > 500) throw new Error('This configuration creates more than 500 chunks. Increase chunk size or reduce the text.');
    const cached = state.precomputed && ['size', 'overlap', 'strategy'].every(key => state.precomputed.settings[key] === s[key]) &&
      chunks.length === state.precomputed.chunks.length && chunks.every((chunk, index) => chunk.id === state.precomputed.chunks[index]);
    status(cached ? 'Arranging precomputed crystals…' : 'Preparing local embeddings…', true);
    const vectors = cached ? state.precomputed.vectors : await embed(chunks.map(chunk => chunk.text));
    const points = await project(vectors);
    if (generation !== state.generation) return;
    state.chunks = chunks; state.vectors = vectors; state.index = buildBM25(chunks);
    state.cave.setChunks(chunks, points);
    $('#chunk-count').textContent = `${chunks.length} crystals`;
    refreshResults();
    status(cached ? 'Demo cave ready · embeddings precomputed' : 'Cave updated · processed on your device');
  } catch (error) {
    if (generation === state.generation) { state.chunks = []; state.vectors = []; state.index = null; status(`Could not build cave: ${error.message}`, true); }
  } finally { if (generation === state.generation) $('#ask').disabled = !state.index; }
}
async function loadCorpus(id) {
  const generation = ++state.generation;
  state.index = null; state.queryVector = null; state.results = [];
  $('#ask').disabled = true;
  try {
    const [corpus, precomputed] = await Promise.all([localJSON(`corpora/${id}.json`), localJSON(`corpora/${id}.embeddings.json`)]);
    if (generation !== state.generation) return;
    state.corpus = corpus; state.precomputed = precomputed;
    $('#query').value = ''; $('#example-query').textContent = `“${corpus.eval[0].question}”`;
    $('#answer').className = 'empty-answer'; $('#answer').textContent = 'Ask a question to reveal a grounded answer.';
    $('#cave-message').hidden = true;
    await rebuild();
  } catch (error) { if (generation === state.generation) status(`Could not load corpus: ${error.message}`, true); }
}
async function ask() {
  const query = $('#query').value.trim();
  if (!query || !state.index) { status('Enter a question and prepare a knowledge base first.'); return; }
  const generation = state.generation;
  $('#ask').disabled = true;
  try {
    const exampleIndex = state.corpus.eval?.findIndex(example => example.question.toLowerCase() === query.toLowerCase()) ?? -1;
    const vector = exampleIndex >= 0 && state.precomputed?.questions ? state.precomputed.questions[exampleIndex] : (await embed([query]))[0];
    if (generation !== state.generation || query !== $('#query').value.trim()) return;
    state.queryVector = vector; state.queryText = query; refreshResults(); status('Retrieval complete · nothing left your browser');
    if (state.activeLevel !== null) {
      const level = levels[state.activeLevel]; state.attempts++;
      const evidence = state.corpus.eval.find(example => example.question === level.question)?.evidence || [];
      const found = state.results.some(result => evidence.some(phrase => result.chunk.text.toLowerCase().includes(phrase.toLowerCase())));
      if (query === level.question && found && levelComplete(level, settings(), state.results)) {
        const stars = starsFor(state.attempts);
        state.progress[state.activeLevel] = Math.max(state.progress[state.activeLevel] || 0, stars);
        try { saveProgress(state.progress); } catch { status('Level complete, but progress could not be saved.', true); }
        $('#game-status').textContent = `Level complete! ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)} · ${badgeFor(Object.keys(state.progress).length)}`;
        $('.museum').classList.remove('celebrate'); void $('.museum').offsetWidth; $('.museum').classList.add('celebrate');
        state.activeLevel = null;
      } else $('#game-status').textContent = `Not quite yet. ${level.description} Retrieve the labeled evidence, then try again.`;
    }
  } catch (error) { status(`Embedding failed: ${error.message}`, true); }
  finally { if (generation === state.generation) $('#ask').disabled = !state.index; }
}
async function customText(text, title) {
  if (!text.trim()) { status('Add some text first.'); return; }
  if (text.length > 100000) { status('Text exceeds the 100 KB limit.'); return; }
  state.activeLevel = null; state.corpus = { title, text, eval: [] }; state.precomputed = null; state.queryVector = null;
  $('#corpus').value = 'custom'; $('#query').value = ''; $('#example-query').textContent = 'a question about your text';
  $('#answer').className = 'empty-answer'; $('#answer').textContent = 'Ask a question to reveal a grounded answer.';
  await rebuild();
}
let lastAnnotationUpdate = 0;
function drawAnnotations(time = 0) {
  requestAnimationFrame(drawAnnotations);
  if (time - lastAnnotationUpdate < 100) return;
  lastAnnotationUpdate = time;
  const labels = $('#scene-labels'), threads = $('#threads');
  labels.replaceChildren(); threads.replaceChildren();
  state.results.forEach((result, rank) => {
    const point = state.cave?.screenPosition(result.index); if (!point?.visible) return;
    const label = document.createElement('span'); label.className = 'score-label'; label.style.left = `${point.x}px`; label.style.top = `${point.y}px`;
    label.textContent = `#${rank + 1} · ${result.score.toFixed(3)}`; labels.append(label);
  });
  root.querySelectorAll('.citation').forEach(citation => {
    const point = state.cave?.screenPosition(Number(citation.dataset.index)); if (!point?.visible) return;
    const rect = citation.getBoundingClientRect();
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', rect.left); line.setAttribute('y1', rect.top + rect.height / 2);
    line.setAttribute('x2', point.x); line.setAttribute('y2', point.y); threads.append(line);
  });
}

async function init() {
  const { createCave } = await import('./scene/cave.js');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  $('#motion').checked = motion; document.documentElement.classList.toggle('reduce-motion', motion);
  state.cave = createCave($('#cave'), { reducedMotion: motion, onHover(chunk, x, y) {
    const tip = $('#tooltip'); tip.hidden = !chunk;
    if (chunk) { tip.textContent = chunk.text; tip.style.left = `${Math.min(x + 15, window.innerWidth - 300)}px`; tip.style.top = `${Math.min(y + 15, window.innerHeight - 160)}px`; }
  } });
  drawAnnotations();
  setSettings(root, defaults);
  levels.forEach((level, index) => { const option = document.createElement('option'); option.value = index; option.textContent = `${index + 1}. ${level.title}`; $('#level').append(option); });
  $('#game-status').textContent = `${badgeFor(Object.keys(state.progress).length)} · ${Object.keys(state.progress).length} / 6 levels complete`;
  await loadCorpus('handbook');
  try { if (!localStorage.getItem('lumen-tour-seen')) startTour(); } catch { /* The app works without persistent storage. */ }
}

let rebuildTimer;
root.addEventListener('input', event => {
  const name = event.target.name;
  if (!name) return;
  updateLabels(root);
  if (['size', 'overlap', 'strategy'].includes(name)) { clearTimeout(rebuildTimer); rebuildTimer = setTimeout(rebuild, 350); }
  else if (state.index) refreshResults();
});
$('#corpus').addEventListener('change', event => {
  state.activeLevel = null;
  if (event.target.value === 'custom') { $('.paste-details').open = true; $('#paste').focus(); }
  else loadCorpus(event.target.value);
});
$('#query-form').addEventListener('submit', event => { event.preventDefault(); ask(); });
$('#example-query').addEventListener('click', () => { if (state.corpus?.eval?.[0]) { $('#query').value = state.corpus.eval[0].question; ask(); } });
$('#edge-order').addEventListener('change', renderContext);
$('#use-text').addEventListener('click', () => customText($('#paste').value, 'Your text'));
$('#dropzone').addEventListener('click', () => $('#file').click());
$('#dropzone').addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); $('#file').click(); } });
async function handleFile(file) {
  if (!file) return;
  if (!/\.(txt|md)$/i.test(file.name) || file.size > 100000) { status('Choose a .txt or .md file under 100 KB.'); return; }
  try { await customText(await file.text(), file.name); } catch (error) { status(`Could not read file: ${error.message}`, true); }
}
$('#file').addEventListener('change', event => handleFile(event.target.files[0]));
for (const name of ['dragenter', 'dragover']) $('#dropzone').addEventListener(name, event => { event.preventDefault(); $('#dropzone').classList.add('dragging'); });
for (const name of ['dragleave', 'drop']) $('#dropzone').addEventListener(name, event => { event.preventDefault(); $('#dropzone').classList.remove('dragging'); if (name === 'drop') handleFile(event.dataTransfer.files[0]); });
$('#tour').addEventListener('click', startTour);
$('#reset-camera').addEventListener('click', () => { if (state.cave) state.cave.resetCamera(); });
for (const id of ['motion', 'power']) $(`#${id}`).addEventListener('change', () => {
  document.documentElement.classList.toggle('reduce-motion', $('#motion').checked);
  state.cave.setPreferences({ reducedMotion: $('#motion').checked, lowPower: $('#power').checked });
});
$('#export-json').addEventListener('click', () => exportConfig(settings()));
$('#export-python').addEventListener('click', () => exportPython(settings()));
$('#start-level').addEventListener('click', async () => {
  const index = Number($('#level').value), level = levels[index];
  setSettings(root, { ...defaults, ...level.config });
  $('#corpus').value = level.corpus;
  await loadCorpus(level.corpus);
  state.activeLevel = index; state.attempts = 0; $('#query').value = level.question;
  $('#game-status').textContent = `${level.description} Question: ${level.question}`;
});
document.addEventListener('keydown', event => {
  if (event.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { event.preventDefault(); $('#query').focus(); }
  if (event.key === 'Escape') $('#tooltip').hidden = true;
});
if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register(`${base}sw.js`, { scope: base }).catch(error => status(`Offline cache unavailable: ${error.message}`, true));
init().catch(error => status(`Could not start the cave: ${error.message}`, true));
