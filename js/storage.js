/* Armazenamento local (localStorage). Os dados ficam SOMENTE neste navegador, sem criptografia.
   Valores em dinheiro são guardados em CENTAVOS (inteiros) para evitar erros de arredondamento. */
const DB = (() => {
  const KEY = 'edubank-v2';
  const empty = () => ({ v: 2, profile: { name: '', theme: 'light', limit: 0 }, customers: [], tx: [], props: [], credits: [], notes: [] });
  let d;
  try { d = JSON.parse(localStorage.getItem(KEY)) || empty(); } catch (e) { d = empty(); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch (e) { return false; } };
  const replace = (n) => { d = n; save(); };
  return { data: () => d, save, empty, replace };
})();
