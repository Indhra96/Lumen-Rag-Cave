export function download(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a'); link.href = url; link.download = name; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function exportConfig(settings) {
  download('lumen-config.json', JSON.stringify({ version: 1, ...settings }, null, 2), 'application/json');
}
