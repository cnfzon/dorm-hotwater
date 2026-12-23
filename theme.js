// 在頁面繪製前套用主題（system／light／dark），避免先閃一下預設主題。
(function () {
  var mode = 'system';
  try { mode = localStorage.getItem('hw_theme') || 'system'; } catch (e) { /* 私密模式 */ }
  if (mode === 'light' || mode === 'dark') document.documentElement.setAttribute('data-theme', mode);
})();
