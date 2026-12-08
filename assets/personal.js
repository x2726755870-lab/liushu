/* ─────────────────────────────────────────────────────────────
   圣诞澍 · 外挂层
   不碰打包好的 index-*.js，只在外围做五件事：
     1. 开场：金色粒子从无到有聚出「圣诞澍」，屏上再无别的字
     2. 文案：把通用英文/口号换成给刘澍的
     3. 界面：藏掉模式胶囊、工程面板、倒计时
     4. 相册：首次打开把 photos/01..06.jpg 写进程序的相册
     5. 保留原包的手势交互（捏合爆炸 / 手掌推粒子）
   删掉 index.html 里那两行引用即可完全恢复原样。
   ───────────────────────────────────────────────────────────── */
(function () {
  "use strict";

  /* ═══════════════════════════════════════════════════════════
     1. 开场：粒子字
     ═══════════════════════════════════════════════════════════ */

  var GOLD = [
    [255, 236, 226], // 香槟粉
    [255, 208, 192], // 浅粉金
    [247, 176, 164], // 玫瑰金
    [236, 148, 148]  // 深玫瑰
  ];

  function makeDotSprite() {
    var s = 64;
    var c = document.createElement("canvas");
    c.width = c.height = s;
    var g = c.getContext("2d");
    var grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.25, "rgba(255,232,224,0.95)");
    grad.addColorStop(0.55, "rgba(255,176,176,0.45)");
    grad.addColorStop(1, "rgba(255,140,156,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, s, s);
    return c;
  }

  var DOT = makeDotSprite();

  function buildParticleGate(onDone) {
    var gate = document.createElement("div");
    gate.id = "cs-gate";
    // 自带样式，不依赖外部 CSS
    gate.style.cssText =
      "position:fixed;inset:0;z-index:99999;cursor:pointer;opacity:1;" +
      "background:radial-gradient(120% 95% at 50% 46%, #081230 0%, #060c22 58%, #03050f 100%);";

    var canvas = document.createElement("canvas");
    canvas.style.cssText = "position:absolute;inset:0;display:block;";
    gate.appendChild(canvas);
    document.body.appendChild(gate);

    var ctx = canvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0, H = 0;
    var parts = [];
    var startAt = 0;
    var finished = false;
    var sceneCanvas = null;
    var treeShown = false;

    // 时间轴（秒）
    var T_MORPH = 6.4;  // 开始化成树
    var T_FADE = 8.4;   // 开始整层淡出
    var T_END = 10.4;   // 结束

    // 调试定格：?gatestage=5.5 冻结在这一秒（正常播放时为 -1）
    var FREEZE = (function () {
      var m = /gatestage=([\d.]+)/.exec(location.search);
      return m ? parseFloat(m[1]) : -1;
    })();

    function layout() {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      canvas.style.width = W + "px";
      canvas.style.height = H + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
    }

    function build() {
      var TEXT = "圣诞澍";
      var off = document.createElement("canvas");
      off.width = W;
      off.height = H;
      var o = off.getContext("2d");

      var size = Math.min(W * 0.2, H * 0.34);
      var FONT = '700 SIZEpx "Playfair Display","Noto Serif SC","Songti SC","SimSun",serif';
      o.font = FONT.replace("SIZE", size);
      var w = o.measureText(TEXT).width;
      if (w > W * 0.78) {
        size = size * (W * 0.78) / w;
        o.font = FONT.replace("SIZE", size);
      }

      o.clearRect(0, 0, W, H);
      o.textAlign = "center";
      o.textBaseline = "middle";
      o.fillStyle = "#fff";
      o.fillText(TEXT, W / 2, H * 0.46);

      var img = o.getImageData(0, 0, W, H).data;
      var step = 3;
      var pts = [];
      for (var y = 0; y < H; y += step) {
        for (var x = 0; x < W; x += step) {
          if (img[(y * W + x) * 4 + 3] > 128) {
            pts.push([x + (Math.random() - 0.5) * 1.6, y + (Math.random() - 0.5) * 1.6]);
          }
        }
      }
      if (!pts.length) return;

      var cap = W < 700 ? 3200 : 7600;
      if (pts.length > cap) {
        var picked = [];
        var rate = cap / pts.length;
        for (var i = 0; i < pts.length; i++) if (Math.random() < rate) picked.push(pts[i]);
        pts = picked;
      }

      // 树的目标轮廓（与后面真树的位置对齐）
      var apexY = H * 0.10;
      var baseY = H * 0.80;
      var cx = W / 2;
      var coneW = W * 0.19;

      parts = pts.map(function (q) {
        var ang = Math.random() * Math.PI * 2;
        var dist = Math.max(W, H) * (0.42 + Math.random() * 0.5);
        var h = Math.sqrt(Math.random());
        var my = baseY - h * (baseY - apexY);
        var halfW = (1 - h) * coneW;
        return {
          tx: q[0],
          ty: q[1],
          sx: W / 2 + Math.cos(ang) * dist,
          sy: H * 0.46 + Math.sin(ang) * dist * 0.75,
          delay: (q[0] / W) * 1.0 + Math.random() * 0.9,
          dur: 2.3 + Math.random() * 1.1,
          r: 0.7 + Math.random() * 1.15,
          col: GOLD[(Math.random() * GOLD.length) | 0],
          glow: Math.random() < 0.16,
          phase: Math.random() * Math.PI * 2,
          mx: cx + (Math.random() * 2 - 1) * halfW,
          my: my,
          swirl: Math.random() < 0.5 ? -1 : 1
        };
      });
    }

    function easeOutQuint(t) { return 1 - Math.pow(1 - t, 5); }
    function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
    function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

    function draw(now) {
      var t = (now - startAt) / 1000;
      if (FREEZE >= 0) t = FREEZE;

      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";

      var mt = clamp01((t - T_MORPH) / (T_END - 1.0 - T_MORPH));

      if (t >= T_MORPH && !treeShown && onDone) {
        treeShown = true;
        onDone();
      }

      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        var k = clamp01((t - p.delay) / p.dur);
        if (k <= 0) continue;
        var e = easeOutQuint(k);

        var x = p.sx + (p.tx - p.sx) * e;
        var y = p.sy + (p.ty - p.sy) * e;

        if (k >= 1 && t < T_MORPH) {
          x += Math.sin(t * 1.3 + p.phase) * 0.5;
          y += Math.cos(t * 1.1 + p.phase) * 0.5;
        }

        var a = e * (k >= 1 ? 0.82 + 0.18 * Math.sin(t * 1.7 + p.phase) : 1);

        if (mt > 0) {
          // 底部先长、顶部后长：读起来是"树在往上生长"，不是整块平移
          var hN = clamp01((H * 0.80 - p.my) / (H * 0.70));
          var md = (1 - hN) * 0.42;
          var local = clamp01((mt - md) / 0.58);
          var em = easeInOut(local);

          // 走弧线而不是直线，飞行时有"绕"的质感
          var dx = p.mx - p.tx;
          var dy = p.my - p.ty;
          var nx = -dy;
          var ny = dx;
          var nlen = Math.sqrt(nx * nx + ny * ny) || 1;
          var amp = Math.sin(Math.PI * em) * 34 * p.swirl;

          x = p.tx + dx * em + (nx / nlen) * amp;
          y = p.ty + dy * em + (ny / nlen) * amp;

          a *= 1 - clamp01((local - 0.76) / 0.24);
        }

        var r = p.r * (0.5 + 0.5 * e) * (p.glow ? 2.3 : 1.25);
        ctx.globalAlpha = a * (p.glow ? 0.34 : 1);
        ctx.drawImage(DOT, x - r, y - r, r * 2, r * 2);

        if (!p.glow) {
          ctx.globalAlpha = a;
          ctx.fillStyle = "rgb(" + p.col[0] + "," + p.col[1] + "," + p.col[2] + ")";
          ctx.beginPath();
          ctx.arc(x, y, p.r * 0.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";

      if (t > T_FADE) {
        // 真树不是"突然出现"，而是从底部往上像光一样漫上来
        if (!sceneCanvas) sceneCanvas = document.querySelector("#root canvas");
        var rev = easeInOut(clamp01((t - T_FADE) / (T_END - T_FADE)));
        if (sceneCanvas) {
          var edgePct = rev * 132;
          var mask = "linear-gradient(to top, #000 0%, #000 " + edgePct.toFixed(1) +
                     "%, rgba(0,0,0,0) " + (edgePct + 34).toFixed(1) + "%)";
          sceneCanvas.style.webkitMaskImage = mask;
          sceneCanvas.style.maskImage = mask;
        }
        gate.style.opacity = String(1 - clamp01((t - T_FADE) / 1.55) * 0.96);
      }
      if (FREEZE < 0 && t > T_END && !finished) dismiss();
    }

    var raf = 0;
    function loop(now) {
      draw(now);
      raf = requestAnimationFrame(loop);
    }

    function dismiss() {
      if (finished) return;
      finished = true;
      gate.style.opacity = "0";
      if (sceneCanvas) { sceneCanvas.style.maskImage = "none"; sceneCanvas.style.webkitMaskImage = "none"; sceneCanvas.style.opacity = "1"; }
      setTimeout(function () {
        if (gate.parentNode) gate.parentNode.removeChild(gate);
      }, 600);
    }

    // 点一下：直接跳到化树
    gate.addEventListener("click", function () {
      var t = (performance.now() - startAt) / 1000;
      if (t < T_MORPH) startAt -= (T_MORPH - t) * 1000;
    }, true);

    function start() {
      startAt = performance.now();
      loop(startAt);
    }

    layout();
    window.addEventListener("resize", function () {
      cancelAnimationFrame(raf);
      layout();
      raf = requestAnimationFrame(loop);
    });

    // 画布里的字不会自己触发字体下载，先显式加载，再开演（最多等 1.5 秒）
    var started = false;
    function go() { if (started) return; started = true; start(); }
    if (document.fonts && document.fonts.load) {
      Promise.all([
        document.fonts.load('700 100px "Noto Serif SC"', "圣诞澍"),
        document.fonts.load('700 100px "Noto Serif SC"', "愿今夜的星光落在你身旁")
      ]).then(go, go);
      setTimeout(go, 1500);
    } else {
      go();
    }
  }

  /* ═══════════════════════════════════════════════════════════
     2. 文案替换
     ═══════════════════════════════════════════════════════════ */
  var REPLACE = [
    ["Merry Christmas", "圣诞澍"],
    ["璀璨圣诞树 · 点亮冬日心愿", "愿今夜的星光，落在你身旁"],
    ["CHRISTMAS EVE IS COMING", "FOR 刘 澍 · 2026"],
    ["回忆相册", "我们的照片"],
    ["支持 JPG / PNG / WEBP，照片保存在本机浏览器，悬停可删除", "照片只保存在这台设备里"]
  ];

  function rewriteString(t) {
    for (var i = 0; i < REPLACE.length; i++) {
      if (t.indexOf(REPLACE[i][0]) !== -1) t = t.split(REPLACE[i][0]).join(REPLACE[i][1]);
    }
    return t;
  }

  function rewriteText(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var hit = [];
    var n;
    while ((n = walker.nextNode())) {
      var t = n.nodeValue;
      if (!t || !t.trim()) continue;
      for (var i = 0; i < REPLACE.length; i++) {
        if (t.indexOf(REPLACE[i][0]) !== -1) {
          hit.push([n, t.split(REPLACE[i][0]).join(REPLACE[i][1])]);
          break;
        }
      }
    }
    for (var j = 0; j < hit.length; j++) hit[j][0].nodeValue = hit[j][1];
  }

  /* ═══════════════════════════════════════════════════════════
     3. 界面清理：模式胶囊 / 工程面板 / 倒计时
     ═══════════════════════════════════════════════════════════ */
  var HIDE_LABELS = ["圣诞树", "星光漂浮"];
  var COUNT_RE = /^\d+\s*(天|时|分|秒|days?|hrs?|mins?|secs?)$/i;

  var COUNT_ROW = /^\d+天\d+时\d+分\d+秒$/;

  function hideCountdown() {
    var all = document.body.querySelectorAll("div, section, ul, li");
    var best = null;
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      var txt = (el.textContent || "").replace(/\s+/g, "");
      if (txt.length > 24) continue;
      if (!COUNT_ROW.test(txt)) continue;
      // 取最内层那个（子元素最少的），避免把整个面板一起藏了
      if (!best || el.children.length <= best.children.length) best = el;
    }
    if (best) best.classList.add("cs-hidden");
  }

  function tidyChrome() {
    hideCountdown();

    // 注意：右上角「模式胶囊 + 相机 + 齿轮」是同一个容器，
    // 早先按文字去藏胶囊会把相机图标一起藏掉，所以胶囊不碰。

    // 相机图标后面的齿轮（「圣诞布置」工程面板）
    var cam = document.querySelector('button[title*="手势控制"]');
    if (cam && cam.nextElementSibling) cam.nextElementSibling.classList.add("cs-hidden");
  }

  /* ═══════════════════════════════════════════════════════════
     4. 照片预装
     ═══════════════════════════════════════════════════════════ */
  var DB_NAME = "christmas-tree";
  var STORE = "gallery";
  var SEED_FLAG = "cs_photos_seeded_v4";

  // 返回 Promise：照片写完（或确认不用写 / 写失败）后 resolve，永不 reject。
  // index.html 会等它 resolve 之后才加载主程序，这样首次打开不需要刷新页面。
  function seedPhotos() {
    return new Promise(function (resolve) {
      var done = false;
      function finish() { if (!done) { done = true; resolve(); } }
      setTimeout(finish, 6000); // 照片太慢也别让树一直不出来

      try {
        if (localStorage.getItem(SEED_FLAG)) { finish(); return; }
      } catch (e) { /* 无痕模式等：当作没写过，继续 */ }

      var names = ["01", "02", "03", "04", "05", "06"];
      var jobs = names.map(function (n) {
        return fetch("photos/" + n + ".jpg", { cache: "no-store" })
          .then(function (r) { return r.ok ? r.blob() : null; })
          .catch(function () { return null; });
      });

      Promise.all(jobs)
        .then(function (blobs) {
          var have = blobs.filter(Boolean);
          if (!have.length) { finish(); return; }

          var req = indexedDB.open(DB_NAME, 1);
          req.onupgradeneeded = function () {
            var db = req.result;
            if (!db.objectStoreNames.contains(STORE)) {
              db.createObjectStore(STORE, { keyPath: "id" });
            }
          };
          req.onerror = function () { finish(); };
          req.onsuccess = function () {
            var db = req.result;
            try {
              var tx = db.transaction(STORE, "readwrite");
              var store = tx.objectStore(STORE);
              have.forEach(function (blob, i) {
                store.put({ id: "seed-" + i, blob: blob });
              });
              tx.oncomplete = function () {
                db.close();
                try { localStorage.setItem(SEED_FLAG, "1"); } catch (e) {}
                finish();
              };
              tx.onerror = function () { db.close(); finish(); };
            } catch (err) { db.close(); finish(); }
          };
        })
        .catch(finish);
    });
  }

  /* ═══════════════════════════════════════════════════════════
     启动
     ═══════════════════════════════════════════════════════════ */
  function boot() {

    var q = location.search;
    var skipGate = q.indexOf("nointro") !== -1;

    function afterGate() {
      // 门帘走完，把程序自带的开场也点掉，直接看树
      setTimeout(function () {
        var btns = document.querySelectorAll("button");
        for (var i = 0; i < btns.length; i++) {
          if ((btns[i].textContent || "").trim() === "跳过") {
            btns[i].click();
            return;
          }
        }
        var el = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2);
        if (el && el.click) el.click();
      }, 120);
    }

    if (!skipGate) buildParticleGate(afterGate);

    rewriteText(document.body);
    tidyChrome();

    // 只在 React 挂载的几个时间点清理一次，别跟着每次 DOM 变动全量扫描
    [700, 1600, 3200, 6000, 10000].forEach(function (ms) {
      setTimeout(function () {
        rewriteText(document.body);
        tidyChrome();
      }, ms);
    });

    // 只处理新增的节点（相册面板等是点开才出现的），不再每次全量扫描
    var added = [];
    var pending = 0;
    var observer = new MutationObserver(function (muts) {
      for (var m = 0; m < muts.length; m++) {
        for (var k = 0; k < muts[m].addedNodes.length; k++) added.push(muts[m].addedNodes[k]);
      }
      if (pending || !added.length) return;
      pending = setTimeout(function () {
        pending = 0;
        var batch = added; added = [];
        for (var i = 0; i < batch.length; i++) {
          var n = batch[i];
          if (n.nodeType === 3) {
            var r = rewriteString(n.nodeValue);
            if (r !== n.nodeValue) n.nodeValue = r;
          } else if (n.nodeType === 1 && n.isConnected) {
            rewriteText(n);
          }
        }
      }, 120);
    });
    observer.observe(document.body, { childList: true, subtree: true });

    if (q.indexOf("autoskip") !== -1) {
      setTimeout(afterGate, 1000);
    }

    // 主程序由 index.html 等这个 Promise 之后再加载
    window.__csSeed = seedPhotos();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();