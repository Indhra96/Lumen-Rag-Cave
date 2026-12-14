import { download } from './configExport.js';
/** Export explicit settings and a runnable LangChain-style retrieval example. */
export function pythonSnippet(settings) {
  const config = JSON.stringify(settings, null, 2).replaceAll('true', 'True').replaceAll('false', 'False');
  return `# pip install langchain-community langchain-text-splitters sentence-transformers rank-bm25 numpy
# Download the model separately and set MODEL_PATH to its local directory.
import os
import numpy as np
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.retrievers import BM25Retriever
from sentence_transformers import SentenceTransformer

CONFIG = ${config}
MODEL_PATH = os.environ["MODEL_PATH"]
model = SentenceTransformer(MODEL_PATH, local_files_only=True)
separators = {"fixed": [""], "sentence": [". ", "? ", "! ", " " , ""],
              "paragraph": ["\\n\\n", "\\n", ". ", " ", ""]}[CONFIG["strategy"]]
splitter = RecursiveCharacterTextSplitter(chunk_size=CONFIG["size"],
    chunk_overlap=CONFIG["overlap"], separators=separators)

def retrieve(text, query):
    docs = splitter.create_documents([text])
    if not docs:
        return []
    vectors = model.encode([d.page_content for d in docs], normalize_embeddings=True)
    q = model.encode([query], normalize_embeddings=True)[0]
    semantic = vectors @ q
    bm25 = BM25Retriever.from_documents(docs)
    # Rank by the same weighted reciprocal-rank fusion used by Lumen.
    lexical_docs = bm25.vectorizer.get_scores(bm25.preprocess_func(query))
    def ranks(scores):
        order = np.argsort(-np.asarray(scores), kind="stable")
        out = np.empty(len(order), dtype=int)
        out[order] = np.arange(len(order)) + 1
        return out
    if CONFIG["method"] == "bm25":
        scores = np.asarray(lexical_docs)
    elif CONFIG["method"] == "vector":
        scores = semantic.copy()
    else:
        scores = ((1-CONFIG["weight"]) / (60+ranks(lexical_docs))
                  + CONFIG["weight"] / (60+ranks(semantic)))
    if CONFIG["rerank"]:
        terms = set(query.lower().split())
        coverage = np.array([len(terms & set(d.page_content.lower().split())) / max(len(terms), 1) for d in docs])
        scores = 0.55 * coverage + 0.45 * np.maximum(semantic, 0)
    remaining, selected = list(range(len(docs))), []
    while remaining and len(selected) < CONFIG["k"]:
        if CONFIG["mmr"] and selected:
            best = max(remaining, key=lambda i: .65*scores[i] - .35*max(0, max(vectors[i] @ vectors[j] for j in selected)))
        else:
            best = max(remaining, key=lambda i: scores[i])
        selected.append(best)
        remaining.remove(best)
    return [docs[i] for i in selected]

# Example: results = retrieve(open("documents.txt", encoding="utf-8").read(), "your question")
`;
}
export function exportPython(settings) { download('lumen-retrieval.py', pythonSnippet(settings), 'text/x-python'); }
