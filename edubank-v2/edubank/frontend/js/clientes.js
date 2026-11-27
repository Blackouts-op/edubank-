/* Cadastro e carteira de clientes */
const TYPES = [['pf', 'Pessoa física'], ['rural', 'Produtor rural'], ['pj', 'Pessoa jurídica'], ['coop', 'Cooperativa'], ['agro', 'Empresa do agronegócio']];
const typeName = (t) => (TYPES.find((x) => x[0] === t) || [, t])[1];
const isCPF = (t) => t === 'pf' || t === 'rural';
const cState = { q: '', doc: '', city: '', uf: '', type: '', status: '', sort: 'name', page: 1 };
const PER = 8;

function customerForm(c) {
  const r = c?.rural || {}, e = !!c;
  return `<h2>${e ? 'Editar cliente' : 'Novo cliente'}</h2><form id="cf" novalidate><div class="form-grid">
  <div><label for="f-type">Tipo de cadastro</label><select id="f-type" ${e ? 'disabled' : ''}>${opts(TYPES, c?.type)}</select></div>
  <div><label for="f-name">Nome completo / razão social</label><input id="f-name" value="${esc(c?.name)}" autocomplete="off"></div>
  <div><label for="f-doc" id="l-doc">CPF</label><input id="f-doc" value="${e ? fullDoc(c.doc) : ''}" ${e ? 'disabled' : ''} inputmode="numeric" autocomplete="off"></div>
  <div><label for="f-birth" id="l-birth">Data de nascimento</label><input id="f-birth" type="date" value="${esc(c?.birth)}" max="${today()}"></div>
  <div><label for="f-email">E-mail</label><input id="f-email" type="email" value="${esc(c?.email)}" autocomplete="off"></div>
  <div><label for="f-phone">Telefone</label><input id="f-phone" value="${esc(c?.phone)}" inputmode="tel" autocomplete="off"></div>
  <div><label for="f-cep">CEP</label><input id="f-cep" value="${esc(c?.cep)}" inputmode="numeric" autocomplete="off"></div>
  <div><label for="f-addr">Endereço</label><input id="f-addr" value="${esc(c?.address)}" autocomplete="off"></div>
  <div><label for="f-city">Cidade</label><input id="f-city" value="${esc(c?.city)}" autocomplete="off"></div>
  <div><label for="f-uf">Estado</label><select id="f-uf"><option value="">Selecione</option>${opts(UFS, c?.uf)}</select></div>
  <div class="full"><label for="f-act">Profissão ou atividade econômica</label><input id="f-act" value="${esc(c?.activity)}" autocomplete="off"></div>
  <fieldset class="full" id="rural" style="border:1px solid var(--line);border-radius:10px"><legend>Dados do produtor rural</legend><div class="form-grid">
    <div><label for="r-prop">Nome da propriedade</label><input id="r-prop" value="${esc(r.prop)}"></div>
    <div><label for="r-mun">Município</label><input id="r-mun" value="${esc(r.mun)}"></div>
    <div><label for="r-uf">Estado</label><select id="r-uf"><option value="">Selecione</option>${opts(UFS, r.uf)}</select></div>
    <div><label for="r-area">Área produtiva (ha)</label><input id="r-area" value="${esc(r.area)}" inputmode="decimal"></div>
    <div><label for="r-ativ">Atividade agrícola</label><input id="r-ativ" value="${esc(r.ativ)}"></div>
    <div><label for="r-prod">Tipo de produção</label><input id="r-prod" value="${esc(r.prod)}"></div>
    <div><label for="r-cult">Culturas cultivadas</label><input id="r-cult" value="${esc(r.cult)}"></div>
    <div><label for="r-irr">Irrigação</label><select id="r-irr">${opts([['', 'Selecione'], ['nao', 'Não possui'], ['parcial', 'Parcial'], ['total', 'Total']], r.irr)}</select></div>
    <div class="full"><label for="r-fin">Necessidade de financiamento</label><input id="r-fin" value="${esc(r.fin)}"></div></div></fieldset>
  <label class="chk full"><input type="checkbox" id="f-ok" ${e ? 'checked' : ''}> Confirmo que tenho autorização do titular para registrar estes dados, apenas para a finalidade de gestão do relacionamento financeiro.</label></div>
  <p class="err" id="f-err" role="alert"></p><div class="actions"><button class="btn" type="submit">${e ? 'Salvar alterações' : 'Cadastrar'}</button><button class="btn ghost" type="button" id="f-cancel">Cancelar</button></div></form>`;
}

function openCustomerForm(id) {
  const c = id ? DB.data().customers.find((x) => x.id === id) : null;
  const m = modal(customerForm(c));
  const sync = () => {
    const t = c ? c.type : $('#f-type').value;
    $('#l-doc').textContent = isCPF(t) ? 'CPF' : 'CNPJ';
    $('#l-birth').textContent = isCPF(t) ? 'Data de nascimento' : 'Data de abertura';
    $('#rural').hidden = t !== 'rural';
  };
  $('#f-type').onchange = sync; sync(); $('#f-cancel').onclick = closeModal;
  $('#cf').onsubmit = (ev) => { ev.preventDefault(); saveCustomer(c); };
}

function saveCustomer(old) {
  const v = (i) => $('#' + i).value.trim(), err = (t) => { $('#f-err').textContent = t; return false; };
  const type = old ? old.type : v('f-type'), doc = old ? old.doc : digits(v('f-doc'));
  const d = { name: v('f-name'), birth: v('f-birth'), email: v('f-email'), phone: v('f-phone'), cep: digits(v('f-cep')), address: v('f-addr'), city: v('f-city'), uf: v('f-uf'), activity: v('f-act') };
  if (d.name.length < 3) return err('Informe o nome completo (mínimo 3 caracteres).');
  if (!old && !(isCPF(type) ? validCPF(doc) : validCNPJ(doc))) return err(`${isCPF(type) ? 'CPF' : 'CNPJ'} inválido. Confira os números.`);
  if (!old && DB.data().customers.some((x) => x.doc === doc)) return err('Já existe um cliente com este documento.');
  if (!d.birth || d.birth > today()) return err('Informe uma data válida, que não seja futura.');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) return err('E-mail inválido.');
  if (![10, 11].includes(digits(d.phone).length)) return err('Telefone deve ter DDD + número (10 ou 11 dígitos).');
  if (d.cep.length !== 8) return err('CEP deve ter 8 dígitos.');
  if (!d.address || !d.city || !d.uf || !d.activity) return err('Preencha endereço, cidade, estado e atividade.');
  if (!$('#f-ok').checked) return err('É necessário confirmar a autorização do titular.');
  let rural = null;
  if (type === 'rural') {
    rural = { prop: v('r-prop'), mun: v('r-mun'), uf: v('r-uf'), area: v('r-area'), ativ: v('r-ativ'), prod: v('r-prod'), cult: v('r-cult'), irr: v('r-irr'), fin: v('r-fin') };
    if (!rural.prop || !rural.mun || !rural.uf || !rural.ativ) return err('Produtor rural: informe propriedade, município, estado e atividade agrícola.');
    if (rural.area && !(parseNum(rural.area) > 0)) return err('Área produtiva inválida.');
  }
  const now = new Date().toISOString();
  if (old) {
    const hist = [];
    Object.entries(d).forEach(([k, val]) => { if (String(old[k] ?? '') !== String(val)) hist.push({ at: now, field: k, from: old[k] ?? '', to: val }); });
    if (rural) Object.entries(rural).forEach(([k, val]) => { if (String(old.rural?.[k] ?? '') !== String(val)) hist.push({ at: now, field: 'rural.' + k, from: old.rural?.[k] ?? '', to: val }); });
    if (!hist.length) { closeModal(); return toast('Nenhuma alteração para salvar.'); }
    Object.assign(old, d, { rural, updated: now }); old.history.push(...hist);
    notify('Cadastro atualizado: ' + old.name);
  } else {
    DB.data().customers.push({ id: uid(), type, doc, ...d, rural, status: 'ativo', created: now, updated: now, history: [{ at: now, field: 'cadastro', from: '', to: 'Cliente cadastrado' }], obs: '', consent: now });
    notify('Cliente cadastrado: ' + d.name);
  }
  persist(); closeModal(); toast(old ? 'Cadastro atualizado.' : 'Cliente cadastrado.'); VIEWS.clientes.refresh();
}

function openCustomer(id) {
  const c = DB.data().customers.find((x) => x.id === id); if (!c) return;
  const cr = DB.data().credits.filter((x) => x.customerId === id);
  const m = modal(`<h2>${esc(c.name)} <span class="tag">${c.status}</span></h2>
  <div class="row"><b style="width:160px">Tipo</b>${typeName(c.type)}</div>
  <div class="row"><b style="width:160px">${isCPF(c.type) ? 'CPF' : 'CNPJ'}</b><span id="docv">${maskDoc(c.doc)}</span> <button class="btn ghost sm" id="reveal">Mostrar</button></div>
  <div class="row"><b style="width:160px">Contato</b>${esc(c.email)} · ${esc(c.phone)}</div>
  <div class="row"><b style="width:160px">Endereço</b>${esc(c.address)}, ${esc(c.city)}/${esc(c.uf)} · CEP ${esc(c.cep)}</div>
  <div class="row"><b style="width:160px">Atividade</b>${esc(c.activity)}</div>
  <div class="row"><b style="width:160px">Cadastro</b>${fmtDate(c.created)} · atualizado em ${fmtDate(c.updated)}</div>
  ${c.rural ? `<div class="row"><b style="width:160px">Propriedade</b>${esc(c.rural.prop)} — ${esc(c.rural.mun)}/${esc(c.rural.uf)} · ${esc(c.rural.ativ)} ${c.rural.area ? '· ' + esc(c.rural.area) + ' ha' : ''}</div>` : ''}
  <h2 style="margin-top:16px">Solicitações / simulações de crédito</h2>${cr.length ? cr.map((x) => `<div class="row"><span style="flex:1">${fmtDate(x.at)} · ${esc(x.mod)} · ${brl(x.valor)} em ${x.prazo} meses</span><span class="tag">${esc(x.status)}</span></div>`).join('') : '<p class="muted">Nenhuma simulação vinculada. Use o módulo Crédito rural.</p>'}
  <h2 style="margin-top:16px">Observações administrativas</h2><textarea id="obs" rows="3">${esc(c.obs)}</textarea>
  <h2 style="margin-top:16px">Histórico de alterações</h2>${[...c.history].reverse().map((h) => `<div class="row"><span class="muted" style="width:120px">${fmtDate(h.at)}</span><span>${esc(h.field)}${h.from !== '' ? ': ' + esc(h.from) + ' → ' : ': '}${esc(h.to)}</span></div>`).join('')}
  <div class="actions"><button class="btn" id="b-obs">Salvar observações</button><button class="btn ghost" id="b-edit">Editar</button><button class="btn ghost" id="b-st">${c.status === 'ativo' ? 'Inativar' : 'Reativar'}</button><button class="btn danger" id="b-del">Excluir</button><button class="btn ghost" id="b-x">Fechar</button></div>`);
  $('#reveal', m).onclick = (e) => { const s = $('#docv', m); const show = e.target.textContent === 'Mostrar'; s.textContent = show ? fullDoc(c.doc) : maskDoc(c.doc); e.target.textContent = show ? 'Ocultar' : 'Mostrar'; };
  $('#b-obs', m).onclick = () => { const o = $('#obs', m).value; if (o !== c.obs) { c.history.push({ at: new Date().toISOString(), field: 'observações', from: '', to: 'Atualizadas' }); c.obs = o; c.updated = new Date().toISOString(); persist(); } toast('Observações salvas.'); };
  $('#b-edit', m).onclick = () => openCustomerForm(id);
  $('#b-st', m).onclick = () => { const to = c.status === 'ativo' ? 'inativo' : 'ativo'; c.history.push({ at: new Date().toISOString(), field: 'situação', from: c.status, to }); c.status = to; c.updated = new Date().toISOString(); persist(); closeModal(); toast('Situação: ' + to); VIEWS.clientes.refresh(); };
  $('#b-del', m).onclick = () => confirmBox('Excluir este cliente remove o cadastro e o histórico deste navegador. Se houver obrigação legal de guarda dos dados, prefira Inativar. Deseja excluir?', () => {
    DB.data().customers = DB.data().customers.filter((x) => x.id !== id); DB.data().credits = DB.data().credits.filter((x) => x.customerId !== id); persist(); toast('Cliente excluído.'); VIEWS.clientes.refresh(); }, 'Excluir');
  $('#b-x', m).onclick = closeModal;
}

VIEWS.clientes = {
  label: 'Minha carteira de clientes',
  render() {
    return `<h1>Minha carteira de clientes</h1><p class="sub">Cadastre, pesquise e atualize seus clientes. Os dados ficam apenas neste navegador.</p>
    <div class="card"><div class="form-grid">
      <div><label for="q-name">Nome</label><input id="q-name" value="${esc(cState.q)}"></div><div><label for="q-doc">CPF/CNPJ</label><input id="q-doc" value="${esc(cState.doc)}" inputmode="numeric"></div>
      <div><label for="q-city">Cidade</label><input id="q-city" value="${esc(cState.city)}"></div><div><label for="q-uf">Estado</label><select id="q-uf"><option value="">Todos</option>${opts(UFS, cState.uf)}</select></div>
      <div><label for="q-type">Categoria</label><select id="q-type"><option value="">Todas</option>${opts(TYPES, cState.type)}</select></div>
      <div><label for="q-st">Situação</label><select id="q-st">${opts([['', 'Todas'], ['ativo', 'Ativo'], ['inativo', 'Inativo']], cState.status)}</select></div>
      <div><label for="q-sort">Ordenar por</label><select id="q-sort">${opts([['name', 'Nome (A–Z)'], ['new', 'Cadastro mais recente'], ['upd', 'Atualização mais recente']], cState.sort)}</select></div></div>
      <div class="actions"><button class="btn" id="new">Novo cliente</button></div></div><div class="card" id="tbl"></div>`;
  },
  refresh() {
    const L = DB.data().customers, s = cState;
    let l = L.filter((c) => c.name.toLowerCase().includes(s.q.toLowerCase()) && (!s.doc || c.doc.includes(digits(s.doc))) && c.city.toLowerCase().includes(s.city.toLowerCase()) && (!s.uf || c.uf === s.uf) && (!s.type || c.type === s.type) && (!s.status || c.status === s.status));
    l.sort((a, b) => s.sort === 'name' ? a.name.localeCompare(b.name, 'pt') : s.sort === 'new' ? b.created.localeCompare(a.created) : b.updated.localeCompare(a.updated));
    const pages = Math.max(1, Math.ceil(l.length / PER)); s.page = Math.min(s.page, pages);
    const box = $('#tbl'); if (!box) return;
    if (!L.length) { box.innerHTML = emptyState('Nenhum cliente cadastrado', 'Comece cadastrando o primeiro cliente.'); return; }
    if (!l.length) { box.innerHTML = emptyState('Nenhum resultado', 'Ajuste os filtros da pesquisa.'); return; }
    box.innerHTML = `<div class="tw"><table><thead><tr><th>Nome</th><th>CPF/CNPJ</th><th>Tipo</th><th>Cidade/UF</th><th>Telefone</th><th>E-mail</th><th>Situação</th><th>Cadastro</th><th>Atualização</th></tr></thead><tbody>${l.slice((s.page - 1) * PER, s.page * PER).map((c) => `<tr class="click" tabindex="0" data-id="${c.id}"><td>${esc(c.name)}</td><td>${maskDoc(c.doc)}</td><td>${typeName(c.type)}</td><td>${esc(c.city)}/${esc(c.uf)}</td><td>${esc(c.phone)}</td><td>${esc(c.email)}</td><td>${c.status}</td><td>${fmtDate(c.created)}</td><td>${fmtDate(c.updated)}</td></tr>`).join('')}</tbody></table></div>
    <div class="pager"><span class="muted">${l.length} cliente(s)</span><button class="btn ghost sm" id="pp" ${s.page <= 1 ? 'disabled' : ''}>Anterior</button><span>${s.page}/${pages}</span><button class="btn ghost sm" id="pn" ${s.page >= pages ? 'disabled' : ''}>Próxima</button></div>`;
    $$('tr.click', box).forEach((r) => { r.onclick = () => openCustomer(r.dataset.id); r.onkeydown = (e) => { if (e.key === 'Enter') openCustomer(r.dataset.id); }; });
    $('#pp').onclick = () => { s.page--; this.refresh(); }; $('#pn').onclick = () => { s.page++; this.refresh(); };
  },
  bind() {
    const map = { 'q-name': 'q', 'q-doc': 'doc', 'q-city': 'city', 'q-uf': 'uf', 'q-type': 'type', 'q-st': 'status', 'q-sort': 'sort' };
    Object.entries(map).forEach(([id, k]) => $('#' + id).addEventListener('input', (e) => { cState[k] = e.target.value; cState.page = 1; this.refresh(); }));
    $('#new').onclick = () => openCustomerForm(); this.refresh();
  },
};
