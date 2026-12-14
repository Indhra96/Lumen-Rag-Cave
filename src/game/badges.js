export function badgeFor(completed) {
  if (completed >= 6) return 'Cave keeper';
  if (completed >= 3) return 'Signal seeker';
  if (completed >= 1) return 'First light';
  return 'Explorer';
}
export function loadProgress() {
  try { const data = JSON.parse(localStorage.getItem('lumen-progress') || '{}'); return data && typeof data === 'object' && !Array.isArray(data) ? data : {}; }
  catch { return {}; }
}
export function saveProgress(progress) { localStorage.setItem('lumen-progress', JSON.stringify(progress)); }
