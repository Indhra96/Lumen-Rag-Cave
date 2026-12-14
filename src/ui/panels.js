/** Static application shell; untrusted content is inserted separately as text. */
export function mountPanels(root) {
  root.innerHTML = `
    <header class="topbar">
      <a class="brand" href="#" aria-label="Lumen home"><span class="brand-icon">✦</span><span>LUMEN <em>THE RAG CAVE</em></span></a>
      <div class="top-actions"><span class="offline-dot"></span><span class="offline-label">PRIVATE BY DESIGN</span><button id="tour" class="icon-button" aria-label="Open guided tour">?</button></div>
    </header>
    <main class="layout">
      <aside class="sidebar glass" aria-label="Retrieval controls">
        <div class="sidebar-heading"><div><p class="eyebrow">YOUR WORKSPACE</p><h2>Knowledge base</h2></div><span class="mini-icon">◇</span></div>
        <label class="field-label" for="corpus">EXPLORE A COLLECTION</label>
        <select id="corpus"><option value="handbook">✦ &nbsp; The Northstar Handbook</option><option value="mission">✧ &nbsp; The Aster Mission</option><option value="cookbook">✿ &nbsp; The Lantern Cookbook</option><option value="custom">＋ &nbsp; Your own text</option></select>
        <div id="dropzone" class="dropzone" tabindex="0"><span>⇧</span><strong>Drop a file to explore</strong><small>.txt or .md · up to 100 KB</small><input type="file" id="file" accept=".txt,.md,text/plain,text/markdown" hidden></div>
        <details class="paste-details"><summary>Or paste your text</summary><textarea id="paste" maxlength="100000" placeholder="Paste text to make it part of the cave…"></textarea><button id="use-text" class="button secondary full">Create knowledge base</button></details>
        <div class="divider"></div>
        <div class="section-title"><div><p class="eyebrow">EXPERIMENT 01</p><h2>Chunking lab</h2></div><span class="section-num">01</span></div>
        <label class="range-label">Chunk size <output data-value="size"></output></label><input name="size" type="range" min="80" max="800" step="20" value="400">
        <label class="range-label">Overlap <output data-value="overlap"></output></label><input name="overlap" type="range" min="0" max="380" step="10" value="60">
        <label class="field-label" for="strategy">SPLITTING STRATEGY</label><select id="strategy" name="strategy"><option value="sentence">Sentence-aware</option><option value="fixed">Fixed length</option><option value="paragraph">Paragraph / recursive</option></select>
        <div class="divider"></div>
        <div class="section-title"><div><p class="eyebrow">EXPERIMENT 02</p><h2>Retrieval tuning</h2></div><span class="section-num">02</span></div>
        <label class="field-label" for="method">SEARCH METHOD</label><select id="method" name="method"><option value="hybrid">Hybrid · RRF</option><option value="vector">Semantic · cosine</option><option value="bm25">Keyword · BM25</option></select>
        <label class="range-label">Semantic weight <output data-value="weight"></output></label><input name="weight" type="range" min="0" max="100" step="5" value="50">
        <label class="range-label">Retrieved chunks <output data-value="k"></output></label><input name="k" type="range" min="1" max="8" value="3">
        <label class="toggle-row"><span>Diversity <small>MMR</small></span><input type="checkbox" name="mmr"><i></i></label>
        <label class="toggle-row"><span>Lightweight reranker</span><input type="checkbox" name="rerank"><i></i></label>
        <div class="divider"></div>
        <div class="section-title"><div><p class="eyebrow">MAKE IT YOURS</p><h2>Preferences</h2></div></div>
        <label class="toggle-row"><span>Reduced motion</span><input type="checkbox" id="motion"><i></i></label>
        <label class="toggle-row"><span>Low-power mode</span><input type="checkbox" id="power"><i></i></label>
        <div class="export-row"><button id="export-json" class="button secondary">↓ Config</button><button id="export-python" class="button secondary">↓ Python</button></div>
      </aside>
      <section class="center-column">
        <div class="cave-card glass">
          <div class="cave-heading"><div><p class="eyebrow"><span class="live-dot"></span> YOUR KNOWLEDGE, ILLUMINATED</p><h1>Step into the cave<span>.</span></h1><p>Explore the space between your data and an answer.</p></div><button id="reset-camera" class="icon-button" title="Reset view" aria-label="Reset camera">⌾</button></div>
          <div id="cave" class="cave" aria-label="Interactive 3D visualization of document chunks"></div>
          <div class="cave-bottom"><div><span class="legend-dot"></span> <span id="chunk-count">Loading crystals…</span><span class="legend-sep">/</span><span class="crack-dot"></span> fractured chunk</div><span>DRAG TO ORBIT &nbsp; · &nbsp; SCROLL TO ZOOM</span></div>
          <div id="scene-labels" class="scene-labels"></div>
          <div id="cave-message" class="cave-message" hidden></div>
        </div>
        <form id="query-form" class="query-box glass"><span class="query-spark">✧</span><div class="query-input"><label for="query">SHINE A LIGHT ON YOUR DATA</label><input id="query" maxlength="500" placeholder="Ask a question about this collection…" autocomplete="off"></div><kbd>↵</kbd><button class="button primary" id="ask">Explore <span>↗</span></button></form>
        <p class="query-hint">Try asking <button id="example-query" type="button"></button><span> / </span> to focus search</p>
        <section class="context-card glass"><div class="card-title"><div><p class="eyebrow">THE CONTEXT WINDOW</p><h2>Lost in the middle <span class="info" title="Language models can pay less attention to information in the middle of a long context.">ⓘ</span></h2></div><label class="inline-toggle"><input id="edge-order" type="checkbox"> Best at edges</label></div><p class="muted small">Important evidence can fade in the middle. Reorder your results to bring it to the edges.</p><div id="context" class="context-empty">Your retrieved chunks will appear here.</div></section>
      </section>
      <aside class="insights">
        <section class="insight-card glass"><div class="card-title"><div><p class="eyebrow">FROM YOUR SOURCES</p><h2>Grounded answer <span>✧</span></h2></div><span class="pill">EXTRACTIVE</span></div><div id="answer" class="empty-answer"><div class="empty-icon">✧</div><p>Your answer is waiting<br>in the cave.</p><small>Ask a question to reveal it.</small></div></section>
        <section class="insight-card glass"><div class="card-title"><div><p class="eyebrow">HOW IS IT DOING?</p><h2>Retrieval health</h2></div><span class="mini-icon">↗</span></div><div id="metrics"><p class="muted small">Calculating demo metrics…</p></div></section>
        <section class="museum glass"><div class="museum-art">✺</div><p class="eyebrow">LEARN BY DOING</p><h2>Failure Museum</h2><p>Six broken RAG systems. Can you bring them back to light?</p><select id="level" aria-label="Choose a museum level"></select><button id="start-level" class="button museum-button">Enter the museum <span>↗</span></button><div id="game-status" aria-live="polite"></div></section>
      </aside>
    </main>
    <div id="tooltip" class="tooltip" hidden></div><svg id="threads" class="threads" aria-hidden="true"></svg>
    <div id="status" role="status" aria-live="polite" class="status"></div>`;
}
