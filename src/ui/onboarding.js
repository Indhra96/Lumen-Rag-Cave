export function startTour() {
  const steps = [
    'Welcome to Lumen. Each crystal is a real text embedding, projected into three dimensions.',
    'Choose a corpus or add your own text. Adjust the chunking lab to change the cave.',
    'Ask a question to trace retrieval, inspect sources, and watch the evidence light up.',
    'Compare retrieval strategies, explore the metrics, or enter the Failure Museum.'
  ];
  let step = 0;
  const dialog = document.createElement('dialog'); dialog.className = 'tour';
  const title = document.createElement('h2'); title.textContent = 'A little light on RAG';
  const text = document.createElement('p');
  const footer = document.createElement('div'); footer.className = 'tour-actions';
  const skip = document.createElement('button'); skip.textContent = 'Close'; skip.className = 'button ghost';
  const next = document.createElement('button'); next.className = 'button primary';
  const update = () => { text.textContent = steps[step]; next.textContent = step === steps.length - 1 ? 'Enter the cave' : 'Next →'; };
  skip.onclick = () => dialog.close();
  next.onclick = () => { if (++step >= steps.length) dialog.close(); else update(); };
  dialog.addEventListener('close', () => { dialog.remove(); try { localStorage.setItem('lumen-tour-seen', '1'); } catch { /* Storage is optional. */ } });
  footer.append(skip, next); dialog.append(title, text, footer); document.body.append(dialog); update(); dialog.showModal();
}
