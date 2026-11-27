VIEWS.dashboard = {
  label: 'Visão geral',
  render() {
    const p = DB.data().profile, has = DB.data().tx.length > 0, m = today().slice(0, 7);
    const rec = sumTx('in', m + '-01', m + '-31'), des = sumTx('out', m + '-01', m + '-31');
    const last = allTx().reverse().slice(0, 6);
    return `<h1>Olá${p.name ? ', ' + esc(p.name) : ''}!</h1><p class="sub">Confira sua vida financeira e acompanhe suas movimentações.</p>
    ${p.name ? '' : '<div class="note">Informe seu nome em <a href="#config">Configurações</a> para personalizar a saudação.</div>'}
    <div class="card balance"><div class="muted" style="color:#cfe3d3">Saldo da conta (calculado a partir dos seus registros)</div><div class="big">${brl(balance())}</div></div>
    <div class="grid" style="margin-bottom:16px">
      <div class="card"><div class="muted">Receitas do mês</div><h2 class="pos">${brl(rec)}</h2></div>
      <div class="card"><div class="muted">Despesas do mês</div><h2 class="neg">${brl(des)}</h2></div>
      <div class="card"><div class="muted">Clientes ativos</div><h2>${DB.data().customers.filter((c) => c.status === 'ativo').length}</h2></div>
      <div class="card"><div class="muted">Propriedades rurais</div><h2>${DB.data().props.length}</h2></div></div>
    <div class="actions"><a class="btn" href="#contas">Registrar movimentação</a><a class="btn ghost" href="#clientes">Cadastrar cliente</a><a class="btn ghost" href="#credito">Simular crédito rural</a></div>
    ${has ? `<div class="grid two"><div class="card"><h2>Receitas, despesas e saldo</h2><div class="tabs">${[['7', '7 dias'], ['30', '30 dias'], ['6', '6 meses'], ['12', '1 ano']].map((x) => `<button data-p="${x[0]}" class="${x[0] === '6' ? 'on' : ''}">${x[1]}</button>`).join('')}</div><div class="chart-box"><canvas id="cv"></canvas></div></div>
    <div class="card"><h2>Últimas movimentações</h2>${last.map((t) => `<div class="row"><div style="flex:1"><b>${esc(t.desc)}</b><br><span class="muted">${esc(t.cat)} · ${fmtDate(t.date)}</span></div><b class="${t.type === 'in' ? 'pos' : 'neg'}">${t.type === 'in' ? '+' : '−'} ${brl(t.cents)}</b></div>`).join('')}</div></div>`
      : `<div class="card">${emptyState('Nenhuma movimentação ainda', 'Registre sua primeira entrada ou saída para ver os gráficos e indicadores.', '<a class="btn" href="#contas">Ir para Contas</a>')}</div>`}`;
  },
  bind() {
    const draw = (p) => {
      killCharts(); const b = buckets(p); let run;
      mkChart('cv', { data: { labels: b.map((x) => x.l), datasets: [
        { type: 'bar', label: 'Receitas', data: b.map((x) => sumTx('in', x.s, x.e) / 100), backgroundColor: '#23834A', borderRadius: 5 },
        { type: 'bar', label: 'Despesas', data: b.map((x) => sumTx('out', x.s, x.e) / 100), backgroundColor: '#C7A65A', borderRadius: 5 },
        { type: 'line', label: 'Saldo', data: b.map((x) => balance(x.e) / 100), borderColor: '#2C718B', tension: .3, pointRadius: 2 }] },
        options: { scales: { y: moneyTick }, plugins: { tooltip: { callbacks: { label: (c) => `${c.dataset.label}: R$ ${c.raw.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` } } } } });
    };
    if ($('#cv')) { draw('6'); $$('[data-p]').forEach((b) => b.onclick = () => { $$('[data-p]').forEach((x) => x.classList.toggle('on', x === b)); draw(b.dataset.p); }); }
  },
};
