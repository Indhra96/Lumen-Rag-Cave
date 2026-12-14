/** Compute macro Recall@k, reciprocal rank and context precision for labeled examples. */
export function evaluate(examples, search, k) {
  if (!examples.length) return { recall: 0, mrr: 0, precision: 0 };
  const totals = examples.reduce((sum, example) => {
    const results = search(example).slice(0, k);
    const hits = results.map(chunk =>
      example.evidence.some(evidence => chunk.text.toLowerCase().includes(evidence.toLowerCase())));
    const relevantFound = example.evidence.filter(evidence =>
      results.some(chunk => chunk.text.toLowerCase().includes(evidence.toLowerCase()))).length;
    const first = hits.indexOf(true);
    sum.recall += relevantFound / Math.max(example.evidence.length, 1);
    sum.mrr += first < 0 ? 0 : 1 / (first + 1);
    sum.precision += hits.filter(Boolean).length / Math.max(hits.length, 1);
    return sum;
  }, { recall: 0, mrr: 0, precision: 0 });
  return Object.fromEntries(Object.entries(totals).map(([key, value]) => [key, value / examples.length]));
}
