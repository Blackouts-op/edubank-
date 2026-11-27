# EduBank — versão sem banco de dados e sem API

Plataforma financeira feita só com **HTML, CSS e JavaScript**. Os dados ficam no seu navegador (localStorage). O Node.js serve apenas para abrir o site.

## Parte 1 — Abrir o projeto
1. Instale o VS Code e abra a pasta `edubank` (Arquivo → Abrir Pasta).
2. Abra o terminal: **Terminal → Novo Terminal**.
3. Confira o Node.js: `node -v` (deve mostrar uma versão, como v20.x).

## Parte 2 — Rodar
**Opção A (usa o Node.js):** no terminal, na pasta `edubank`, rode:
```
node server.js
```
Abra http://localhost:3000. Deixe o terminal aberto. Para parar: Ctrl+C.

**Opção B (Live Server):** instale a extensão Live Server, clique com o botão direito em `frontend/index.html` → Open with Live Server.

Não há `npm install`, nenhuma dependência para baixar. O gráfico usa Chart.js e a fonte usa Google Fonts, ambos via internet; sem conexão, o gráfico mostra um aviso e a fonte cai para outra.

## Onde mexer
- **Cores:** `frontend/css/style.css`, bloco `:root` (modo escuro em `[data-theme=dark]`).
- **Menu:** `ORDER` em `frontend/js/main.js`.
- **Cada tela:** um arquivo em `frontend/js/` (`clientes.js`, `contas.js`, `saude.js`, `credito.js`, `agro.js`, `config.js`, `dashboard.js`).
- **Armazenamento:** `storage.js`. **Funções comuns:** `utils.js`.
- **Logotipo:** `frontend/assets/logo/edubank-logo.svg`.

## O que o sistema faz
Visão geral com gráficos, carteira de clientes (cadastro por tipo, campos de produtor rural, busca, filtros, paginação, histórico de alterações, inativar/excluir), contas e extrato com CSV, saúde financeira com relatório CSV/PDF, crédito rural com simulador Price/SAC, EduBank Agro com propriedades e indicadores, notificações, modo escuro, limite por operação e backup.

## Dados reais: o que isso significa aqui
- Nada vem preenchido. Você digita seus próprios dados, e o saldo é calculado a partir dos seus registros (comece com uma entrada de "saldo inicial").
- **O EduBank não movimenta dinheiro**: transferências e pagamentos são anotações. Não há Pix nem conexão com bancos (isso exigiria servidor e um provedor autorizado).
- Valores são guardados em centavos (inteiros) para não haver erro de arredondamento.

## Limites importantes
- **Sem login e sem criptografia:** quem abrir este navegador no seu usuário vê os dados. Não use para dados sensíveis de terceiros em computador compartilhado.
- Os dados existem só neste navegador. Limpar os dados do navegador apaga tudo: use **Configurações → Exportar backup** com frequência.
- Não há envio de documentos nem perfis de acesso (administrador, gerente, atendente): isso exige back-end.
- LGPD: o cadastro exige a confirmação de autorização do titular. Para uso profissional com clientes reais, procure orientação jurídica.

## Problemas comuns
- **Porta 3000 em uso:** `set PORT=3001 && node server.js` (Windows CMD) ou use o Live Server.
- **Página em branco:** abra o console (F12) e veja o erro; confira se rodou o servidor na pasta `edubank` e abriu a URL correta.
- **Gráfico não aparece:** sem internet, o Chart.js não carrega.
- **Dados sumiram:** o navegador ou a janela anônima limpou o armazenamento; importe o backup.
