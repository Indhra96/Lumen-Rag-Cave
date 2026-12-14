/** Each level starts from an intentionally unhelpful retrieval configuration. */
export const levels = [
  { title: 'The Narrow Beam', corpus: 'handbook', question: 'What is the annual learning allowance?', description: 'One crystal can miss the evidence. Widen your beam.', config: { k: 1, method: 'bm25' }, goal: { k: 3 } },
  { title: 'Broken Sentences', corpus: 'mission', question: 'How many ice cores did the team collect?', description: 'Tiny fixed cuts fracture the evidence. Try sentence-aware chunks.', config: { size: 80, overlap: 0, strategy: 'fixed' }, goal: { strategy: 'sentence' } },
  { title: 'The Wrong Vocabulary', corpus: 'cookbook', question: 'Which herbs are in the yogurt sauce?', description: 'Balance exact words with semantic similarity.', config: { method: 'vector', weight: 1 }, goal: { method: 'hybrid' } },
  { title: 'Echo Chamber', corpus: 'handbook', question: "What are Northstar's core collaboration hours?", description: 'Make room for more varied context with diversity selection.', config: { mmr: false, k: 4 }, goal: { mmr: true } },
  { title: 'The Scattered Beam', corpus: 'mission', question: 'What caused the crew to use recorded messages?', description: 'Recover complete thoughts by increasing chunk size.', config: { size: 80, overlap: 0, strategy: 'fixed' }, goal: { minSize: 250 } },
  { title: 'A Better Signal', corpus: 'cookbook', question: 'How long does cooked soup keep?', description: 'Use the lightweight reranker to bring matching evidence forward.', config: { rerank: false, k: 3 }, goal: { rerank: true } }
];
