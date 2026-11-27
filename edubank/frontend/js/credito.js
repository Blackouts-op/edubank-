/* Crédito rural: informações gerais e simulador de cenários ILUSTRATIVOS */
const MODS = [
  ['Custeio agrícola', 'Cobrir despesas do ciclo produtivo (sementes, fertilizantes, defensivos, mão de obra).', 'Produtores rurais, pessoas físicas ou jurídicas, e cooperativas.', 'Prazo ligado ao ciclo da cultura.'],
  ['Custeio pecuário', 'Cobrir despesas de manutenção do rebanho (alimentação, sanidade, manejo).', 'Pecuaristas e cooperativas.', 'Prazo ligado ao ciclo da atividade.'],
  ['Investimento rural', 'Bens e serviços duráveis da propriedade (benfeitorias, máquinas, formação de lavouras).', 'Produtores rurais e cooperativas.', 'Prazos maiores, conforme o projeto.'],
  ['Comercialização', 'Apoiar o armazenamento e a venda da produção.', 'Produtores e cooperativas.', 'Prazo curto, ligado à comercialização.'],
  ['Industrialização', 'Beneficiamento e processamento da produção agropecuária.', 'Cooperativas e agroindústrias.', 'Conforme o projeto.'],
  ['Modernização de propriedades', 'Atualização de estruturas e tecnologia na propriedade.', 'Produtores rurais.', 'Conforme o projeto.'],
  ['Irrigação', 'Sistemas de irrigação e uso eficiente da água.', 'Produtores rurais.', 'Conforme o projeto.'],
  ['Aquisição de equipamentos', 'Compra de tratores, implementos e outros equipamentos.', 'Produtores e empresas do agronegócio.', 'Conforme o bem financiado.'],
  ['Sustentabilidade rural', 'Práticas de baixa emissão, recuperação de áreas e energia renovável.', 'Produtores rurais.', 'Conforme o projeto.'],
];
const DOCS = 'Costumam ser pedidos: documento de identificação, comprovante de endereço, comprovantes de propriedade ou posse da terra (como CCIR), CAR, projeto ou orçamento e comprovação de renda. A lista exata depende da instituição e da linha.';

/* Retorna as parcelas em centavos. Price (parcelas fixas) ou SAC (amortização constante). */
function simulate({ P, n, car, rate, sys }) {
  const i = Math.pow(1 + rate / 100, 1 / 12) - 1, m = n - car, rows = []; let bal = P;
  const pmt = i === 0 ? P / m : (P * i) / (1 - Math.pow(1 + i, -m));
  for (let k = 1; k <= n; k++) {
    const j = Math.round(bal * i); let a = 0;
    if (k > car) { a = sys === 'price' ? Math.round(pmt - j) : Math.round(P / m); if (k === n) a = bal; }
    a = Math.min(a, bal); bal -= a; rows.push({ k, juros: j, amort: a, parcela: j + a, saldo: bal });
  }
  return rows;
}

VIEWS.credito = {
  label: 'Crédito rural',
  render() {
    return `<h1>EduBank Crédito Rural</h1><p class="sub">Conheça as modalidades e simule cenários de financiamento.</p>
    <div class="note"><b>Atenção:</b> a simulação é ilustrativa e não é proposta nem aprovação de crédito. Taxas, prazos e elegibilidade dependem da linha de crédito, da instituição financiadora e de análise própria. Informações gerais: confirme sempre com a instituição.</div>
    <div class="grid two">${MODS.map((m) => `<div class="card"><h2>${m[0]}</h2><p><b>Finalidade:</b> ${m[1]}</p><p><b>Público:</b> ${m[2]}</p><p><b>Prazo:</b> ${m[3]}</p><details><summary>Documentação</summary><p class="muted">${DOCS}</p></details></div>`).join('')}</div>
    <div class="card" style="margin-top:16px"><h2>Simulador</h2><form id="sf" novalidate><div class="form-grid">
      <div><label for="s-mod">Finalidade</label><select id="s-mod">${opts(MODS.map((m) => m[0]))}</select></div>
      <div><label for="s-v">Valor solicitado (R$)</label><input id="s-v" inputmode="decimal"></div>
      <div><label for="s-n">Prazo total (meses)</label><input id="s-n" inputmode="numeric"></div>
      <div><label for="s-c">Carência (meses)</label><input id="s-c" inputmode="numeric" value="0"></div>
      <div><label for="s-r">Taxa de juros (% ao ano)</label><input id="s-r" inputmode="decimal"></div>
      <div><label for="s-s">Sistema</label><select id="s-s">${opts([['price', 'Price (parcelas fixas)'], ['sac', 'SAC (amortização constante)']])}</select></div>
      <div><label for="s-a">Atividade econômica</label><input id="s-a"></div>
      <div><label for="s-i">Renda mensal estimada (R$)</label><input id="s-i" inputmode="decimal"></div></div>
      <p class="err" id="s-err" role="alert"></p><button class="btn" type="submit">Simular</button></form><div id="sres"></div></div>`;
  },
  bind() {
    let last = null;
    $('#sf').onsubmit = (e) => {
      e.preventDefault(); const err = (t) => { $('#s-err').textContent = t; return false; };
      const P = parseMoney($('#s-v').value), n = parseInt($('#s-n').value, 10), car = parseInt($('#s-c').value || '0', 10), rate = parseNum($('#s-r').value), inc = $('#s-i').value.trim() ? parseMoney($('#s-i').value) : 0;
      if (!(P > 0)) return err('Informe um valor solicitado válido, maior que zero.');
      if (!(n >= 1 && n <= 480)) return err('Prazo deve ser de 1 a 480 meses.');
      if (!(car >= 0 && car < n)) return err('A carência deve ser menor que o prazo total.');
      if (isNaN(rate) || rate < 0 || rate > 200) return err('Informe a taxa anual entre 0 e 200 (use a taxa da linha que você está avaliando).');
      if (isNaN(inc)) return err('Renda mensal inválida.');
      err(''); const sys = $('#s-s').value, rows = simulate({ P, n, car, rate, sys });
      const tot = rows.reduce((s, r) => s + r.parcela, 0), full = rows.find((r) => r.k > car), comp = inc > 0 ? Math.round((full.parcela / inc) * 100) : null;
      last = { mod: $('#s-mod').value, valor: P, prazo: n };
      const cs = DB.data().customers.filter((c) => c.status === 'ativo');
      $('#sres').innerHTML = `<div class="grid" style="margin:16px 0"><div class="card"><div class="muted">Primeira parcela cheia</div><h2>${brl(full.parcela)}</h2></div><div class="card"><div class="muted">Total pago</div><h2>${brl(tot)}</h2></div><div class="card"><div class="muted">Total de juros</div><h2>${brl(tot - P)}</h2></div><div class="card"><div class="muted">Comprometimento da renda</div><h2>${comp === null ? '—' : comp + '%'}</h2></div></div>
      <div class="tw"><table><thead><tr><th>Mês</th><th>Parcela</th><th>Juros</th><th>Amortização</th><th>Saldo devedor</th></tr></thead><tbody>${rows.slice(0, 24).map((r) => `<tr><td>${r.k}</td><td>${brl(r.parcela)}</td><td>${brl(r.juros)}</td><td>${brl(r.amort)}</td><td>${brl(r.saldo)}</td></tr>`).join('')}</tbody></table></div>${rows.length > 24 ? `<p class="muted">Mostrando 24 de ${rows.length} parcelas.</p>` : ''}
      <p class="muted">Cenário ilustrativo, sem tarifas, seguros ou impostos. Valores arredondados ao centavo.</p>
      ${cs.length ? `<div class="form-grid"><div><label for="s-cl">Vincular a um cliente</label><select id="s-cl">${opts(cs.map((c) => [c.id, c.name]))}</select></div></div><div class="actions"><button class="btn ghost" id="s-save">Salvar simulação no cliente</button></div>` : '<p class="muted">Cadastre um cliente para vincular simulações.</p>'}`;
      $('#s-save')?.addEventListener('click', () => { DB.data().credits.push({ id: uid(), customerId: $('#s-cl').value, at: new Date().toISOString(), status: 'Simulação', ...last }); persist(); notify('Simulação de crédito salva.'); toast('Simulação salva no cliente.'); });
    };
  },
};
