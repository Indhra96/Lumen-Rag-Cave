export function levelComplete(level, settings, results) {
  const goal = level.goal;
  const matches = Object.entries(goal).every(([key, value]) => key === 'minSize' ? settings.size >= value : key === 'k' ? settings.k >= value : settings[key] === value);
  return matches && results.length > 0;
}
export function starsFor(attempts) { return attempts <= 1 ? 3 : attempts <= 3 ? 2 : 1; }
