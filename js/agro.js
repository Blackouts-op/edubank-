/* AgroBank Agro: propriedades rurais, custos, receitas e sustentabilidade (autodeclarada) */
const PRACTICES = ['Plantio direto ou cultivo mínimo', 'Integração lavoura-pecuária-floresta', 'Reserva legal e APP regularizadas', 'Monitoramento do uso de água', 'Energia renovável'];

function propForm(p) {
  p = p || {}; const e = !!p.id;
  return `<h2>${e ? 'Editar propriedade' : 'Nova propriedade'}</h2><form id="pf" novalidate><div class="form-grid">
  <div><label for="p-n">Nome</label><input id="p-n" value="${esc(p.name)}"></div><div><label for="p-l">Localização (município/UF)</label><input id="p-l" value="${esc(p.loc)}"></div>
  <div><label for="p-at">Área total (ha)</label><input id="p-at" value="${esc(p.at)}" inputmode="decimal"></div><div><label for="p-ap">Área produtiva (ha)</label><input id="p-ap" value="${esc(p.ap)}" inputmode="decimal"></div>
  <div><label for="p-a">Atividade</label><input id="p-a" value="${esc(p.act)}"></div><div><label for="p-c">Tipo de cultivo</label><input id="p-c" value="${esc(p.cult)}"></div>
  <div><label for="p-co">Custos (R$)</label><input id="p-co" value="${p.custo != null ? (p.custo / 100).toFixed(2).replace('.', ',') : ''}" inputmode="decimal"></div>
  <div><label for="p-re">Receita estimada (R$)</label><input id="p-re" value="${p.receita != null ? (p.receita / 100).toFixed(2).replace('.', ',') : ''}" inputmode="decimal"></div>
  <div><label for="p-in">Investimentos (R$)</label><input id="p-in" value="${p.invest != null ? (p.invest / 100).toFixed(2).replace('.', ',') : ''}" inputmode="decimal"></div>
  <fieldset class="full" style="border:1px solid var(--line);border-radius:10px"><legend>Práticas sustentáveis (autodeclaradas)</legend>${PRACTICES.map((x, i) => `<label class="chk"><input type="checkbox" class="pr" value="${i}" ${(p.prac || []).includes(i) ? 'checked' : ''}> ${x}</label>`).join('')}</fieldset></div>
  <p class="err" id="p-err" role="alert"></p><div class="actions"><button class="btn" type="submit">Salvar</button><button class="btn ghost" type="button" id="p-x">Cancelar</button></div></form>`;
}

VIEWS.agro = {
  label: 'AgroBank Agro',
  render() {
    const L = DB.data().props;
    return `<h1>AgroBank Agro</h1><p class="sub">Gestão financeira das suas propriedades rurais.</p><div class="actions"><button class="btn" id="np">Nova propriedade</button></div>
    ${!L.length ? `<div class="card">${emptyState('Nenhuma propriedade cadastrada', 'Cadastre uma propriedade para ver custos, receita e indicadores.')}</div>` : `
    <div class="card"><h2>Custos × receita estimada</h2><div class="chart-box"><canvas id="ag"></canvas></div></div>
    <div class="grid two">${L.map((p) => { const mg = p.receita - p.custo, prod = p.ap > 0 ? Math.round(p.receita / p.ap) : 0, pa = p.at > 0 ? Math.round((p.ap / p.at) * 100) : 0, sus = Math.round(((p.prac || []).length / PRACTICES.length) * 100);
      return `<div class="card"><h2>${esc(p.name)}</h2><p class="muted">${esc(p.loc)} · ${esc(p.act)} · ${esc(p.cult)}</p>
      <div class="row"><span style="flex:1">Margem estimada</span><b class="${mg >= 0 ? 'pos' : 'neg'}">${brl(mg)}</b></div>
      <div class="row"><span style="flex:1">Receita por hectare produtivo</span><b>${brl(prod)}</b></div>
      <div class="row"><span style="flex:1">Investimentos</span><b>${brl(p.invest)}</b></div>
      <div class="row"><span style="flex:1">Área produtiva / total</span><b>${pa}%</b></div>
      <div style="margin-top:8px"><div class="row" style="border:0;padding:0"><span style="flex:1">Sustentabilidade (autodeclarada)</span><b>${sus}%</b></div><div class="bar"><i style="width:${sus}%"></i></div></div>
      <div class="actions"><button class="btn ghost sm" data-e="${p.id}">Editar</button><button class="btn ghost sm" data-d="${p.id}">Excluir</button></div></div>`; }).join('')}</div>`}`;
  },
  bind() {
    const open = (p) => { modal(propForm(p)); $('#p-x').onclick = closeModal; $('#pf').onsubmit = (e) => { e.preventDefault(); save(p); }; };
    const save = (old) => {
      const v = (i) => $('#' + i).value.trim(), err = (t) => { $('#p-err').textContent = t; };
      const at = parseNum(v('p-at')), ap = parseNum(v('p-ap')), custo = parseMoney(v('p-co') || '0'), receita = parseMoney(v('p-re') || '0'), invest = parseMoney(v('p-in') || '0');
      if (v('p-n').length < 2 || !v('p-l') || !v('p-a') || !v('p-c')) return err('Preencha nome, localização, atividade e tipo de cultivo.');
      if (!(at > 0) || isNaN(ap) || ap < 0) return err('Informe áreas válidas em hectares.');
      if (ap > at) return err('A área produtiva não pode ser maior que a área total.');
      if ([custo, receita, invest].some(isNaN)) return err('Valores em R$ inválidos. Use, por exemplo, 12345,67.');
      const o = { name: v('p-n'), loc: v('p-l'), at, ap, act: v('p-a'), cult: v('p-c'), custo, receita, invest, prac: $$('.pr:checked').map((x) => +x.value) };
      if (old?.id) Object.assign(old, o); else DB.data().props.push({ id: uid(), ...o });
      persist(); notify('Propriedade salva: ' + o.name); closeModal(); toast('Propriedade salva.'); go();
    };
    $('#np').onclick = () => open();
    $$('[data-e]').forEach((b) => b.onclick = () => open(DB.data().props.find((x) => x.id === b.dataset.e)));
    $$('[data-d]').forEach((b) => b.onclick = () => confirmBox('Excluir esta propriedade?', () => { DB.data().props = DB.data().props.filter((x) => x.id !== b.dataset.d); persist(); toast('Propriedade excluída.'); go(); }, 'Excluir'));
    if ($('#ag')) { const L = DB.data().props; mkChart('ag', { type: 'bar', data: { labels: L.map((p) => p.name), datasets: [{ label: 'Custos', data: L.map((p) => p.custo / 100), backgroundColor: '#C7A65A', borderRadius: 5 }, { label: 'Receita estimada', data: L.map((p) => p.receita / 100), backgroundColor: '#23834A', borderRadius: 5 }] }, options: { scales: { y: moneyTick } } }); }
  },
};
