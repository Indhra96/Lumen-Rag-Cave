/** Render evaluation metrics without treating document content as markup. */
export function renderMetrics(element, metrics, count) {
  element.replaceChildren();
  for (const [label, value, hint] of [
    ['Recall@k', metrics.recall, 'Labeled evidence found'],
    ['MRR', metrics.mrr, 'Rank of first relevant chunk'],
    ['Precision', metrics.precision, 'Retrieved chunks with evidence']
  ]) {
    const item = document.createElement('div'); item.className = 'metric';
    const header = document.createElement('div'); header.className = 'metric-head';
    const name = document.createElement('span'); name.textContent = label;
    const number = document.createElement('strong'); number.textContent = `${Math.round(value * 100)}%`;
    const track = document.createElement('div'); track.className = 'metric-track'; track.title = hint;
    const fill = document.createElement('i'); fill.style.width = `${Math.max(0, Math.min(1, value)) * 100}%`;
    track.append(fill); header.append(name, number); item.append(header, track); element.append(item);
  }
  const note = document.createElement('small'); note.textContent = `${count} labeled questions · demo corpus`; element.append(note);
}
