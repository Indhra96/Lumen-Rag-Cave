/** Cosine similarity, including safe handling for zero vectors. */
export function cosine(a, b) {
  if (a.length !== b.length) throw new RangeError('Embedding dimensions do not match');
  let dot = 0, aa = 0, bb = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; aa += a[i] * a[i]; bb += b[i] * b[i]; }
  return aa && bb ? dot / Math.sqrt(aa * bb) : 0;
}
export function vectorScores(vectors, query) { return vectors.map(vector => cosine(vector, query)); }
