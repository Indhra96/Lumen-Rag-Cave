const STOP = new Set('a an and are as at be by for from how i in is it of on or that the their there these this to was what when where which who why with'.split(' '));
/** Normalize text into searchable terms. */
export function tokenize(text) {
  return (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter(term => !STOP.has(term));
}

/** Build a BM25 index over chunk text. */
export function buildBM25(chunks, k1 = 1.2, b = 0.75) {
  const documents = chunks.map(chunk => {
    const words = tokenize(chunk.text);
    const frequencies = new Map();
    for (const word of words) frequencies.set(word, (frequencies.get(word) || 0) + 1);
    return { length: words.length, frequencies };
  });
  const df = new Map();
  for (const doc of documents) for (const term of doc.frequencies.keys()) df.set(term, (df.get(term) || 0) + 1);
  const average = documents.reduce((sum, doc) => sum + doc.length, 0) / (documents.length || 1);
  return { documents, df, average, k1, b };
}

/** Return BM25 scores in document order. */
export function bm25Scores(index, query) {
  const terms = [...new Set(tokenize(query))];
  return index.documents.map(doc => terms.reduce((score, term) => {
    const tf = doc.frequencies.get(term) || 0;
    if (!tf) return score;
    const idf = Math.log(1 + (index.documents.length - index.df.get(term) + 0.5) / (index.df.get(term) + 0.5));
    return score + idf * tf * (index.k1 + 1) /
      (tf + index.k1 * (1 - index.b + index.b * doc.length / (index.average || 1)));
  }, 0));
}
