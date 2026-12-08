(function () {
  'use strict';

  function burst() {
    window.__forceBurstAt = performance.now();
  }

  function camBtn() { return document.querySelector('button[title*="手势控制"]'); }
  function gearBtn() { var c = camBtn(); return c ? c.nextElementSibling : null; }
  function panelOpen() {
    return Array.prototype.some.call(document.querySelectorAll('h3'), function (h) {
      return (h.textContent || '').trim() === '圣诞布置';
    });
  }
  function withPanel(fn) {
    var was = panelOpen();
    if (was) { fn(); return; }
    var g = gearBtn();
    if (!g) { fn(); return; }
    g.click();
    setTimeout(function () {
      fn();
      setTimeout(function () { if (panelOpen()) { var gg = gearBtn(); if (gg) gg.click(); } }, 90);
    }, 90);
  }
  function findBtn(txt) {
    var list = document.querySelectorAll('button');
    for (var i = 0; i < list.length; i++) {
      if ((list[i].innerText || '').trim() === txt) return list[i];
    }
    return null;
  }
  function toggleMode() {
    withPanel(function () {
      var isFloat = document.body.innerText.indexOf('星光漂浮模式') >= 0;
      var b = findBtn(isFloat ? '圣诞树' : '星光漂浮');
      if (b) b.click();
    });
  }
  function toggleMusic() {
    withPanel(function () {
      var b = findBtn('暂停音乐') || findBtn('播放音乐');
      if (b) b.click();
    });
  }
  function toggleGesture() {
    var c = camBtn();
    if (c) c.click();
  }

  window.addEventListener('keydown', function (e) {
    var el = e.target || {};
    var tag = (el.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = (e.key || '').toLowerCase();
    if (k === 'b') { e.preventDefault(); burst(); }
    else if (k === 'g') { e.preventDefault(); toggleGesture(); }
    else if (k === 'm') { e.preventDefault(); toggleMode(); }
    else if (e.key === ' ') { e.preventDefault(); toggleMusic(); }
    else if (k === 'f') {
      e.preventDefault();
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
      } else {
        document.exitFullscreen && document.exitFullscreen();
      }
    }
  }, true);

  window.__ct = {
    burst: burst,
    toggleMode: toggleMode,
    toggleMusic: toggleMusic,
    toggleGesture: toggleGesture
  };
})();
