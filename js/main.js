/* Inicialização: navegação, tema e notificações */
const ORDER = ['dashboard', 'clientes', 'contas', 'saude', 'credito', 'agro', 'config'];
function setTheme(t) { DB.data().profile.theme = t; document.documentElement.dataset.theme = t; persist(); }
function go() {
  const id = ORDER.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'dashboard', v = VIEWS[id];
  killCharts(); closeModal();
  $$('#nav a').forEach((a) => { const on = a.dataset.r === id; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  try { $('#view').innerHTML = v.render(); v.bind?.(); } catch (e) { console.error(e); $('#view').innerHTML = '<div class="card"><h2>Erro ao carregar esta tela</h2><p>Abra o console do navegador (F12) para ver detalhes.</p></div>'; }
  $('#side').classList.remove('open'); $('#menuBtn').setAttribute('aria-expanded', 'false');
}
$('#nav').innerHTML = ORDER.map((id) => `<a href="#${id}" data-r="${id}">${VIEWS[id].label}</a>`).join('');
$('#menuBtn').onclick = () => { const o = $('#side').classList.toggle('open'); $('#menuBtn').setAttribute('aria-expanded', o); };
$('#themeBtn').onclick = () => { setTheme(DB.data().profile.theme === 'dark' ? 'light' : 'dark'); go(); };
$('#bellBtn').onclick = () => {
  const p = $('#panel'); p.hidden = !p.hidden; if (p.hidden) return;
  const n = DB.data().notes; p.innerHTML = '<h2>Notificações</h2>' + (n.length ? n.slice(0, 15).map((x) => `<p>${esc(x.t)}<br><span class="muted">${fmtDate(x.at)}</span></p>`).join('') : '<p class="muted">Nenhuma notificação por enquanto.</p>');
  n.forEach((x) => (x.read = true)); persist(); updateBadge();
};
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { $('#panel').hidden = true; closeModal(); $('#side').classList.remove('open'); } });
window.addEventListener('hashchange', go);
document.documentElement.dataset.theme = DB.data().profile.theme;
updateBadge(); go();
