/* Minha saúde financeira: indicadores calculados SOMENTE com os registros do usuário */
VIEWS.saude = {
  label: 'Minha saúde financeira',
  month: today().slice(0, 7),
  calc(m) {
    const tx = DB.data().tx, inM = tx.filter((t) => t.date.startsWith(m)), rec = inM.filter((t) => t.type === 'in').reduce((s, t) => s + t.cents, 0), outs = inM.filter((t) => t.type === 'out'), des = outs.reduce((s, t) => s + t.cents, 0);
    const cats = {}; outs.forEach((t) => { cats[t.cat] = (cats[t.cat] || 0) + t.cents; });
    const months = [...new Set(tx.map((t) => t.date.slice(0, 7)))], n = months.length || 1;
    const avgRec = tx.filter((t) => t.type === 'in').reduce((s, t) => s + t.cents, 0) / n, avgDes = tx.filter((t) => t.type === 'out').reduce((s, t) => s + t.cents, 0) / n;
    const by = {}; tx.filter((t) => t.type === 'out').forEach((t) => { const k = t.desc.toLowerCase(); (by[k] ||= { ms: new Set(), sum: 0, c: 0, name: t.desc }); by[k].ms.add(t.date.slice(0, 7)); by[k].sum += t.cents; by[k].c++; });
    const recur = Object.values(by).filter((x) => x.ms.size >= 2);
    const outAll = tx.filter((t) => t.type === 'out'), mean = outAll.length ? outAll.reduce((s, t) => s + t.cents, 0) / outAll.length : 0;
    const extra = outAll.length >= 5 ? outs.filter((t) => t.cents > 2 * mean) : [];
    return { rec, des, cats, avgRec, avgDes, recur, extra, n };
  },
  render() {
    if (!DB.data().tx.length) return `<h1>Minha saúde financeira</h1><p class="sub">Indicadores sobre as suas finanças.</p><div class="card">${emptyState('Sem dados para analisar', 'Registre movimentações em Contas e extrato. Nada é inventado: a análise usa apenas o que você registrar.', '<a class="btn" href="#contas">Ir para Contas</a>')}</div>`;
    const c = this.calc(this.month), pct = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0), top = Object.entries(c.cats).sort((a, b) => b[1] - a[1]);
    return `<h1>Minha saúde financeira</h1><p class="sub">Calculada com os registros que você informou.</p>
    <div class="actions"><div><label for="mth">Mês</label><input type="month" id="mth" value="${this.month}"></div></div>
    <div class="grid"><div class="card"><div class="muted">Receitas</div><h2 class="pos">${brl(c.rec)}</h2></div><div class="card"><div class="muted">Despesas</div><h2 class="neg">${brl(c.des)}</h2></div>
    <div class="card"><div class="muted">Capacidade de poupança</div><h2>${brl(c.rec - c.des)}</h2></div>
    <div class="card"><div class="muted">Renda economizada</div><h2>${c.rec > 0 ? Math.max(0, pct(c.rec - c.des, c.rec)) + '%' : '—'}</h2></div>
    <div class="card"><div class="muted">Comprometimento da renda</div><h2>${c.rec > 0 ? pct(c.des, c.rec) + '%' : '—'}</h2><div class="bar"><i style="width:${Math.min(100, pct(c.des, c.rec))}%"></i></div></div>
    <div class="card"><div class="muted">Capacidade estimada de pagamento</div><h2>${brl(Math.max(0, Math.round(c.avgRec - c.avgDes)))}</h2><span class="muted">Média mensal de receitas − despesas (${c.n} mês/meses de histórico)</span></div></div>
    <div class="grid two" style="margin-top:16px"><div class="card"><h2>Gastos por categoria</h2>${top.length ? top.map(([k, v]) => `<div style="margin-bottom:10px"><div class="row" style="border:0;padding:0"><span style="flex:1">${esc(k)}</span><b>${brl(v)}</b></div><div class="bar"><i style="width:${pct(v, c.des)}%"></i></div></div>`).join('') : '<p class="muted">Sem despesas neste mês.</p>'}</div>
    <div class="card"><h2>Evolução patrimonial (12 meses)</h2><div class="chart-box"><canvas id="ev"></canvas></div></div></div>
    <div class="grid two"><div class="card"><h2>Despesas recorrentes</h2>${c.recur.length ? c.recur.map((x) => `<div class="row"><span style="flex:1">${esc(x.name)}</span><span class="muted">${x.ms.size} meses · média ${brl(Math.round(x.sum / x.c))}</span></div>`).join('') : '<p class="muted">Aparecem aqui despesas com a mesma descrição em 2 ou mais meses.</p>'}</div>
    <div class="card"><h2>Gastos extraordinários</h2>${c.extra.length ? c.extra.map((t) => `<div class="row"><span style="flex:1">${esc(t.desc)}</span><b class="neg">${brl(t.cents)}</b></div>`).join('') : '<p class="muted">Despesas acima do dobro da sua média (a partir de 5 despesas registradas).</p>'}</div></div>
    <div class="actions"><button class="btn" id="rcsv">Exportar relatório (CSV)</button><button class="btn ghost" id="rpdf">Imprimir / salvar em PDF</button></div>`;
  },
  bind() {
    if (!$('#mth')) return; const c = this.calc(this.month);
    $('#mth').onchange = (e) => { if (e.target.value) { this.month = e.target.value; go(); } };
    const b = buckets('12'); mkChart('ev', { type: 'line', data: { labels: b.map((x) => x.l), datasets: [{ label: 'Saldo acumulado', data: b.map((x) => balance(x.e) / 100), borderColor: '#23834A', tension: .3, fill: false }] }, options: { scales: { y: moneyTick } } });
    $('#rcsv').onclick = () => { const f = (v) => (v / 100).toFixed(2).replace('.', ','); downloadCSV(`relatorio-${this.month}.csv`, [['Indicador', 'Valor'], ['Mês', this.month], ['Receitas (R$)', f(c.rec)], ['Despesas (R$)', f(c.des)], ['Saldo do mês (R$)', f(c.rec - c.des)], ...Object.entries(c.cats).map(([k, v]) => ['Categoria: ' + k, f(v)])]); toast('Relatório exportado.'); };
    $('#rpdf').onclick = () => { toast('Na janela de impressão, escolha "Salvar como PDF".'); setTimeout(() => window.print(), 600); };
  },
};
