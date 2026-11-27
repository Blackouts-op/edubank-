/* Contas, extrato, transferências e pagamentos (registros manuais) */
const CATS = ['Salário', 'Alimentação', 'Moradia', 'Transporte', 'Saúde', 'Educação', 'Lazer', 'Contas', 'Impostos', 'Investimentos', 'Insumos agrícolas', 'Venda da produção', 'Outros'];
const KINDS = [['movimento', 'Movimentação'], ['transferencia', 'Transferência'], ['pagamento', 'Pagamento']];
const tState = { q: '', type: '', cat: '', from: '', to: '', order: 'desc' };

VIEWS.contas = {
  label: 'Contas e extrato',
  render() {
    return `<h1>Contas e extrato</h1><p class="sub">Registre suas entradas, saídas, transferências e pagamentos.</p>
    <div class="note">Os registros são anotações no EduBank. Este sistema <b>não</b> movimenta dinheiro, não faz Pix e não se conecta a bancos.</div>
    <div class="card balance"><div class="muted" style="color:#cfe3d3">Saldo atual</div><div class="big" id="bal">${brl(balance())}</div></div>
    <div class="card"><h2>Novo registro</h2><form id="tf" novalidate><div class="form-grid">
      <div><label for="t-kind">Tipo de registro</label><select id="t-kind">${opts(KINDS)}</select></div>
      <div><label for="t-type">Natureza</label><select id="t-type">${opts([['in', 'Entrada'], ['out', 'Saída']])}</select></div>
      <div><label for="t-desc">Descrição</label><input id="t-desc" autocomplete="off" placeholder="Ex.: nome do destinatário ou da conta"></div>
      <div><label for="t-val">Valor (R$)</label><input id="t-val" inputmode="decimal" placeholder="0,00" autocomplete="off"></div>
      <div><label for="t-cat">Categoria</label><input id="t-cat" list="cats" autocomplete="off"><datalist id="cats">${CATS.map((c) => `<option value="${c}">`).join('')}</datalist></div>
      <div><label for="t-date">Data</label><input id="t-date" type="date" value="${today()}"></div></div>
      <p class="err" id="t-err" role="alert"></p><button class="btn" type="submit">Registrar</button></form></div>
    <div class="card"><h2>Extrato</h2><div class="form-grid">
      <div><label for="s-q">Buscar</label><input id="s-q" value="${esc(tState.q)}"></div>
      <div><label for="s-type">Tipo</label><select id="s-type">${opts([['', 'Entradas e saídas'], ['in', 'Entradas'], ['out', 'Saídas']], tState.type)}</select></div>
      <div><label for="s-cat">Categoria</label><input id="s-cat" value="${esc(tState.cat)}"></div>
      <div><label for="s-from">De</label><input id="s-from" type="date" value="${tState.from}"></div>
      <div><label for="s-to">Até</label><input id="s-to" type="date" value="${tState.to}"></div>
      <div><label for="s-ord">Ordem</label><select id="s-ord">${opts([['desc', 'Mais recentes'], ['asc', 'Mais antigas']], tState.order)}</select></div></div>
      <div class="actions"><button class="btn ghost" id="csv">Exportar CSV</button></div><div id="list"></div></div>`;
  },
  refresh() {
    let run = 0; const rows = allTx().map((t) => { run += t.type === 'in' ? t.cents : -t.cents; return { ...t, after: run }; });
    const s = tState; let l = rows.filter((t) => t.desc.toLowerCase().includes(s.q.toLowerCase()) && (!s.type || t.type === s.type) && t.cat.toLowerCase().includes(s.cat.toLowerCase()) && (!s.from || t.date >= s.from) && (!s.to || t.date <= s.to));
    if (s.order === 'desc') l.reverse();
    $('#bal').textContent = brl(balance()); this.rows = l;
    $('#list').innerHTML = !rows.length ? emptyState('Nenhum registro', 'Use o formulário acima para registrar sua primeira movimentação.')
      : !l.length ? emptyState('Nada encontrado', 'Ajuste os filtros.')
      : `<div class="tw"><table><thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th>Tipo</th><th>Valor</th><th>Saldo após</th><th></th></tr></thead><tbody>${l.map((t) => `<tr><td>${fmtDate(t.date)}</td><td>${esc(t.desc)}</td><td>${esc(t.cat)}</td><td>${esc((KINDS.find((k) => k[0] === t.kind) || [, 'Movimentação'])[1])}</td><td class="${t.type === 'in' ? 'pos' : 'neg'}">${t.type === 'in' ? '+' : '−'} ${brl(t.cents)}</td><td>${brl(t.after)}</td><td><button class="btn ghost sm" data-del="${t.id}">Excluir</button></td></tr>`).join('')}</tbody></table></div>`;
    $$('[data-del]').forEach((b) => b.onclick = () => confirmBox('Excluir este registro? O saldo será recalculado.', () => { DB.data().tx = DB.data().tx.filter((x) => x.id !== b.dataset.del); persist(); toast('Registro excluído.'); this.refresh(); }, 'Excluir'));
  },
  bind() {
    $('#tf').onsubmit = (e) => {
      e.preventDefault(); const err = (t) => { $('#t-err').textContent = t; };
      const desc = $('#t-desc').value.trim(), cents = parseMoney($('#t-val').value), date = $('#t-date').value, type = $('#t-type').value, cat = $('#t-cat').value.trim() || 'Outros', lim = DB.data().profile.limit;
      if (desc.length < 2) return err('Informe uma descrição.');
      if (isNaN(cents)) return err('Valor inválido. Use números, por exemplo 1234,56.');
      if (cents <= 0) return err('O valor deve ser maior que zero.');
      if (cents > 99999999999) return err('Valor acima do máximo permitido (R$ 999.999.999,99).');
      if (lim > 0 && cents > lim) return err(`Valor acima do limite por operação definido em Configurações (${brl(lim)}).`);
      if (!date) return err('Informe a data.');
      if (type === 'out' && cents > balance()) return err(`Saldo insuficiente. Disponível: ${brl(balance())}. Registre antes uma entrada (por exemplo, o saldo inicial).`);
      err(''); DB.data().tx.push({ id: uid(), ts: Date.now(), date, desc, cat, type, cents, kind: $('#t-kind').value });
      persist(); notify(`Registro: ${desc} (${brl(cents)})`); toast('Registro salvo.'); $('#t-desc').value = ''; $('#t-val').value = ''; this.refresh();
    };
    ['s-q', 's-type', 's-cat', 's-from', 's-to', 's-ord'].forEach((id) => $('#' + id).addEventListener('input', (e) => { const k = { 's-q': 'q', 's-type': 'type', 's-cat': 'cat', 's-from': 'from', 's-to': 'to', 's-ord': 'order' }[id]; tState[k] = e.target.value; this.refresh(); }));
    $('#csv').onclick = () => { if (!this.rows?.length) return toast('Não há registros para exportar.', true); downloadCSV('extrato-edubank.csv', [['Data', 'Descrição', 'Categoria', 'Tipo', 'Valor (R$)', 'Saldo após (R$)']].concat(this.rows.map((t) => [fmtDate(t.date), t.desc, t.cat, t.type === 'in' ? 'Entrada' : 'Saída', (t.cents / 100).toFixed(2).replace('.', ','), (t.after / 100).toFixed(2).replace('.', ',')]))); toast('Extrato exportado.'); };
    this.refresh();
  },
};
