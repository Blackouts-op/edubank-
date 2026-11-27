# Arquitetura
Aplicação de página única (SPA) em JavaScript puro. `main.js` troca as telas pelo hash da URL; cada tela é um objeto em `VIEWS` com `render()` (HTML) e `bind()` (eventos). Dados: `DB` (localStorage), valores em centavos. Gráficos: Chart.js. `server.js` apenas serve arquivos estáticos.
