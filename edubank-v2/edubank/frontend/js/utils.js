/* Funções utilitárias compartilhadas */
const $ = (q, r = document) => r.querySelector(q);
const $$ = (q, r = document) => [...r.querySelectorAll(q)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const brl = (c) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const localISO = (d) => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const today = () => localISO(new Date());
const fmtDate = (s) => (s ? s.slice(0, 10).split('-').reverse().join('/') : '');
const digits = (s) => String(s || '').replace(/\D/g, '');
const UFS = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');

/* "1.234,56" ou "1234,56" ou "1234.56" -> centavos (inteiro). Retorna NaN se inválido. */
function parseMoney(s) {
  s = String(s).trim().replace(/R\$|\s/g, '');
  if (!s) return NaN;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return NaN;
  return Math.round(parseFloat(s) * 100);
}
function parseNum(s) { s = String(s).trim().replace(',', '.'); return /^\d+(\.\d+)?$/.test(s) ? parseFloat(s) : NaN; }

function validCPF(v) {
  const d = digits(v); if (d.length !== 11 || /^(\d)\1+$/.test(d)) return false;
  for (const n of [9, 10]) { let s = 0; for (let i = 0; i < n; i++) s += +d[i] * (n + 1 - i); const r = (s * 10) % 11 % 10; if (r !== +d[n]) return false; }
  return true;
}
function validCNPJ(v) {
  const d = digits(v); if (d.length !== 14 || /^(\d)\1+$/.test(d)) return false;
  for (const n of [12, 13]) { let s = 0, p = n - 7; for (let i = 0; i < n; i++) { s += +d[i] * p--; if (p < 2) p = 9; } const r = s % 11 < 2 ? 0 : 11 - (s % 11); if (r !== +d[n]) return false; }
  return true;
}
function maskDoc(v) {
  const d = digits(v);
  return d.length === 11 ? `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**` : `**.***.${d.slice(5, 8)}/${d.slice(8, 12)}-**`;
}
function fullDoc(v) {
  const d = digits(v);
  return d.length === 11 ? d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4') : d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
}

/* Interface */
function toast(msg, bad) { const t = document.createElement('div'); t.className = 'toast' + (bad ? ' bad' : ''); t.textContent = msg; $('#toasts').append(t); setTimeout(() => t.remove(), 3500); }
function notify(t) { DB.data().notes.unshift({ t, at: new Date().toISOString(), read: false }); DB.data().notes.length = Math.min(DB.data().notes.length, 50); DB.save(); updateBadge(); }
function updateBadge() { $('#badge').style.display = DB.data().notes.some((n) => !n.read) ? 'block' : 'none'; }
function persist() { if (!DB.save()) toast('Não foi possível salvar: o armazenamento do navegador está cheio ou bloqueado.', true); }
function modal(html) {
  closeModal(); const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = `<div class="card" role="dialog" aria-modal="true">${html}</div>`;
  m.addEventListener('mousedown', (e) => { if (e.target === m) closeModal(); });
  document.body.append(m); m.querySelector('input,select,textarea,button')?.focus(); return m;
}
function closeModal() { $('.modal')?.remove(); }
function confirmBox(msg, onYes, label = 'Confirmar') {
  const m = modal(`<h2>Confirmação</h2><p>${esc(msg)}</p><div class="actions"><button class="btn danger" id="cy">${label}</button><button class="btn ghost" id="cn">Cancelar</button></div>`);
  $('#cy', m).onclick = () => { closeModal(); onYes(); }; $('#cn', m).onclick = closeModal;
}
const emptyState = (t, p, btn) => `<div class="empty"><h2>${t}</h2><p>${p}</p>${btn || ''}</div>`;
const opts = (list, sel) => list.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(l)}</option>`; }).join('');

/* Gráficos (Chart.js) */
let charts = [];
function killCharts() { charts.forEach((c) => c.destroy()); charts = []; }
function mkChart(id, cfg) {
  const cv = $('#' + id); if (!cv) return;
  if (typeof Chart === 'undefined') { cv.parentElement.innerHTML = '<p class="muted">Gráfico indisponível: o Chart.js não carregou (verifique a internet).</p>'; return; }
  Chart.defaults.color = getComputedStyle(document.body).getPropertyValue('--muted').trim();
  cfg.options = Object.assign({ responsive: true, maintainAspectRatio: false }, cfg.options);
  charts.push(new Chart(cv, cfg));
}
const moneyTick = { ticks: { callback: (v) => 'R$ ' + v.toLocaleString('pt-BR') } };

/* CSV seguro (evita injeção de fórmulas no Excel) */
function csvCell(v) { let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; }
function downloadCSV(name, rows) {
  const blob = new Blob(['\ufeff' + rows.map((r) => r.map(csvCell).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); URL.revokeObjectURL(a.href);
}

/* Transações e saldo (centavos) */
const VIEWS = {};
function allTx() { return [...DB.data().tx].sort((a, b) => a.date.localeCompare(b.date) || a.ts - b.ts); }
function balance(upTo) { return DB.data().tx.reduce((s, t) => (!upTo || t.date <= upTo ? s + (t.type === 'in' ? t.cents : -t.cents) : s), 0); }
function sumTx(type, from, to) { return DB.data().tx.filter((t) => t.type === type && t.date >= from && t.date <= to).reduce((s, t) => s + t.cents, 0); }
function buckets(p) {
  const out = [], t = new Date();
  if (p === '7' || p === '30') { for (let i = +p - 1; i >= 0; i--) { const d = new Date(t); d.setDate(d.getDate() - i); const k = localISO(d); out.push({ l: k.slice(8) + '/' + k.slice(5, 7), s: k, e: k }); } }
  else { const n = p === '6' ? 6 : 12; for (let i = n - 1; i >= 0; i--) { const k = localISO(new Date(t.getFullYear(), t.getMonth() - i, 1)).slice(0, 7); out.push({ l: k.slice(5) + '/' + k.slice(2, 4), s: k + '-01', e: k + '-31' }); } }
  return out;
}
