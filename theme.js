"use strict";
(function () {
    var mode = 'system';
    try {
        mode = localStorage.getItem('hw_theme') || 'system';
    }
    catch (e) { }
    if (mode === 'light' || mode === 'dark')
        document.documentElement.setAttribute('data-theme', mode);
})();
