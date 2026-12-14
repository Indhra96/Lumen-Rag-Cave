export const defaults = { size: 400, overlap: 60, strategy: 'sentence', method: 'hybrid', weight: 0.5, k: 3, mmr: false, rerank: false };
export function readSettings(root) {
  const get = name => root.querySelector(`[name="${name}"]`);
  return {
    size: Number(get('size').value), overlap: Number(get('overlap').value), strategy: get('strategy').value,
    method: get('method').value, weight: Number(get('weight').value) / 100, k: Number(get('k').value),
    mmr: get('mmr').checked, rerank: get('rerank').checked
  };
}
export function setSettings(root, settings) {
  for (const [key, value] of Object.entries(settings)) {
    const input = root.querySelector(`[name="${key}"]`);
    if (!input) continue;
    if (input.type === 'checkbox') input.checked = value;
    else input.value = key === 'weight' ? value * 100 : value;
  }
  updateLabels(root);
}
export function updateLabels(root) {
  const size = root.querySelector('[name="size"]'), overlap = root.querySelector('[name="overlap"]');
  overlap.max = Math.max(0, Number(size.value) - 20);
  if (Number(overlap.value) > Number(overlap.max)) overlap.value = overlap.max;
  for (const name of ['size', 'overlap', 'weight', 'k']) {
    const input = root.querySelector(`[name="${name}"]`), output = root.querySelector(`[data-value="${name}"]`);
    output.textContent = input.value + (name === 'weight' ? '%' : name === 'size' || name === 'overlap' ? ' chars' : '');
  }
}
