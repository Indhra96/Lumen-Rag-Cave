/** Split text into overlapping character-limited chunks with original offsets. */
export function chunkText(text, { size = 400, overlap = 60, strategy = 'sentence' } = {}) {
  if (typeof text !== 'string') throw new TypeError('Text must be a string');
  if (!Number.isInteger(size) || size < 20 || !Number.isInteger(overlap) || overlap < 0 || overlap >= size) {
    throw new RangeError('Chunk size must be at least 20 and overlap must be smaller than size');
  }
  if (!['fixed', 'sentence', 'paragraph'].includes(strategy)) throw new RangeError('Unknown chunking strategy');
  const chunks = [];
  let start = 0;
  while (start < text.length) {
    let end = Math.min(start + size, text.length);
    if (end < text.length && strategy !== 'fixed') {
      const segment = text.slice(start, end);
      const pattern = strategy === 'paragraph' ? /\n\s*\n/g : /[.!?](?:["')\]]*)\s+/g;
      let match;
      let boundary = -1;
      while ((match = pattern.exec(segment))) boundary = match.index + match[0].length;
      if (boundary >= size * 0.3) end = start + boundary;
      else if (strategy === 'paragraph') {
        const sentences = [...segment.matchAll(/[.!?](?:["')\]]*)\s+/g)];
        const last = sentences.at(-1);
        if (last && last.index + last[0].length >= size * 0.3) end = start + last.index + last[0].length;
      }
    }
    const raw = text.slice(start, end);
    const leading = raw.length - raw.trimStart().length;
    const trailing = raw.trimEnd().length;
    if (raw.trim()) {
      const from = start + leading;
      const to = start + trailing;
      const before = text.slice(0, from).trimEnd();
      const after = text.slice(to).trimStart();
      chunks.push({
        id: `chunk-${from}-${to}`,
        text: text.slice(from, to),
        start: from,
        end: to,
        cracked: (from > 0 && before.length > 0 && !/[.!?\n]$/.test(before)) ||
          (to < text.length && after.length > 0 && !/[.!?\n]$/.test(text.slice(from, to)))
      });
    }
    if (end === text.length) break;
    start = Math.max(start + 1, end - overlap);
  }
  return chunks;
}
