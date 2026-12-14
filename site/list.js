// Front page: lists every puzzle in puzzles/catalog.js.
{
const app = document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

RootCause.loadCatalog('puzzles/').then(() => {
  const list = Object.values(RootCause.puzzles)
    .sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || a.title.localeCompare(b.title));
  app.innerHTML = `<section class="band"><div class="wrap">
    <h1>Root Cause</h1>
    <p class="lede">Logic puzzles for learning cyber-security. Each one is a breach investigation: place the suspects on the system, use real security knowledge to read the clues, and find who was positioned to cause it.</p>
    <div class="plist">${list.map(p => `<a class="pcard" href="puzzles/${encodeURIComponent(p.id)}.html">
      <span class="tag">${esc(p.difficulty)}</span><h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p>
      <span class="meta">${p.suspects.length} suspects · ${p.clues.length} clues</span></a>`).join('')}</div>
  </div></section>`;
}).catch(e => {
  app.innerHTML = `<section class="band"><div class="wrap"><h1>Root Cause</h1><p class="lede">Couldn't load the puzzles: ${esc(e.message)}</p></div></section>`;
});
}
