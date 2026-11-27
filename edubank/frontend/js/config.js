/* Perfil, aparência, limites e cópia de segurança */
VIEWS.config = {
  label: 'Configurações',
  render() {
    const p = DB.data().profile;
    return `<h1>Configurações</h1><p class="sub">Perfil, aparência e cópia de segurança.</p>
    <div class="note"><b>Privacidade:</b> os dados ficam apenas neste navegador, sem criptografia e sem senha. Não use em computadores compartilhados para dados sensíveis de terceiros e faça cópias de segurança. Apagar os dados do navegador apaga o EduBank.</div>
    <div class="card"><h2>Perfil</h2><div class="form-grid"><div><label for="c-n">Nome de exibição</label><input id="c-n" value="${esc(p.name)}"></div>
    <div><label for="c-l">Limite por operação (R$, 0 = sem limite)</label><input id="c-l" value="${(p.limit / 100).toFixed(2).replace('.', ',')}" inputmode="decimal"></div></div>
    <p class="err" id="c-err" role="alert"></p><div class="actions"><button class="btn" id="c-save">Salvar</button><button class="btn ghost" id="c-theme">Modo ${p.theme === 'dark' ? 'claro' : 'escuro'}</button></div></div>
    <div class="card"><h2>Cópia de segurança</h2><p class="muted">Exporte todos os dados em um arquivo JSON e importe depois, neste ou em outro navegador.</p>
    <div class="actions"><button class="btn" id="c-exp">Exportar backup</button><button class="btn ghost" id="c-imp">Importar backup</button><input type="file" id="c-file" accept="application/json" hidden></div></div>
    <div class="card"><h2>Apagar tudo</h2><p class="muted">Remove clientes, registros, propriedades e configurações deste navegador.</p><button class="btn danger" id="c-reset">Apagar todos os dados</button></div>`;
  },
  bind() {
    const p = DB.data().profile;
    $('#c-save').onclick = () => { const l = parseMoney($('#c-l').value || '0'); if (isNaN(l)) return ($('#c-err').textContent = 'Limite inválido.'); p.name = $('#c-n').value.trim(); p.limit = l; persist(); toast('Configurações salvas.'); };
    $('#c-theme').onclick = () => { setTheme(p.theme === 'dark' ? 'light' : 'dark'); go(); };
    $('#c-exp').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(DB.data(), null, 2)], { type: 'application/json' })); a.download = `edubank-backup-${today()}.json`; a.click(); URL.revokeObjectURL(a.href); toast('Backup exportado. Guarde em local seguro.'); };
    $('#c-imp').onclick = () => $('#c-file').click();
    $('#c-file').onchange = (e) => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { try { const d = JSON.parse(r.result); if (d.v !== 2 || !Array.isArray(d.customers) || !Array.isArray(d.tx) || !Array.isArray(d.props)) throw 0; confirmBox('Importar substitui todos os dados atuais. Continuar?', () => { DB.replace({ ...DB.empty(), ...d }); setTheme(DB.data().profile.theme); toast('Backup importado.'); go(); }, 'Importar'); } catch (x) { toast('Arquivo inválido: não é um backup do EduBank.', true); } }; r.readAsText(f); };
    $('#c-reset').onclick = () => confirmBox('Apagar TODOS os dados? Esta ação não pode ser desfeita.', () => { DB.replace(DB.empty()); setTheme('light'); toast('Dados apagados.'); go(); }, 'Apagar tudo');
  },
};
