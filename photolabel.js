/* ─────────────────────────────────────────────────────────────
   圣诞澍 · 照片粒子标签
   捏取一张照片时，在手指位置聚出这张照片对应的几个字；松手散掉。
   粒子逻辑与开场 / 尾声卡片同一套：金色四色、easeOutQuint、带辉光。
   照片索引来自程序里的 window.__activePhoto（由 index-*.js 写出）。
   删除 index.html 里引用本文件的那一行即可完全恢复。
   ───────────────────────────────────────────────────────────── */
(function () {
  "use strict";

  // 01–06 对应的字
  var CAPTIONS = [
    "cuteness",
    "摆烂也可爱",
    "想念",
    "beauty",
    "签上都成真",
    "毛茸茸"
  ];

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

  var canvas = document.createElement("canvas");
  canvas.id = "cs-photolabel";
  canvas.style.cssText =
    "position:fixed;left:0;top:0;display:block;pointer-events:none;z-index:85000;";
  document.body.appendChild(canvas);

  var ctx = canvas.getContext("2d");
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var W = 0, H = 0;

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener("resize", resize);

  var parts = [];
  var anchor = { x: 0, y: 0 };
  var boxW = 0, boxH = 0;
  var mode = "idle"; // idle | in | out
  var t0 = 0;
  var timer = 0;
  var outAt = 0;

  function easeOutQuint(t) { return 1 - Math.pow(1 - t, 5); }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  function rebuild(text) {
    var gs = window.__gs;
    var ax = (gs && typeof gs.x === "number") ? gs.x * W : W / 2;
    var ay = (gs && typeof gs.y === "number") ? gs.y * H : H / 2;

    var isLatin = /^[\x21-\x7e ]+$/.test(text);
    var size = Math.max(38, Math.min(W * 0.072, H * 0.10, 72));
    if (isLatin) size = Math.min(size * 1.25, H * 0.17);
    var FF = isLatin
      ? 'italic 700 SIZEpx "Playfair Display","Noto Serif SC",serif'
      : '700 SIZEpx "Noto Serif SC","Playfair Display",serif';

    var probe = document.createElement("canvas").getContext("2d");
    probe.font = FF.replace("SIZE", size);
    var tw = probe.measureText(text).width;
    if (tw > W * 0.78) {
      size = size * (W * 0.78) / tw;
      probe.font = FF.replace("SIZE", size);
      tw = probe.measureText(text).width;
    }

    // 文字整体放在手指上方一点，避免压住照片
    anchor.x = Math.min(W - tw / 2 - 20, Math.max(tw / 2 + 20, ax));
    anchor.y = Math.min(H - 40, Math.max(60, ay - Math.min(H * 0.11, 88)));
    boxW = tw + size * 1.8;
    boxH = size * 2.6;

    var pad = size * 0.5;
    var bw = Math.ceil(tw + pad * 2);
    var bh = Math.ceil(size * 2 + pad * 2);

    var off = document.createElement("canvas");
    off.width = bw;
    off.height = bh;
    var o = off.getContext("2d");
    o.font = probe.font;
    o.textAlign = "center";
    o.textBaseline = "middle";
    o.fillStyle = "#fff";
    o.fillText(text, bw / 2, bh / 2);

    var img = o.getImageData(0, 0, bw, bh).data;
    var pts = [];
    var step = isLatin ? 3 : 2;
    for (var y = 0; y < bh; y += step) {
      for (var x = 0; x < bw; x += step) {
        if (img[(y * bw + x) * 4 + 3] > 128) {
          pts.push([
            anchor.x - bw / 2 + x + (Math.random() - 0.5),
            anchor.y - bh / 2 + y + (Math.random() - 0.5)
          ]);
        }
      }
    }
    if (!pts.length) { parts = []; return; }

    var cap = 2400;
    if (pts.length > cap) {
      var picked = [];
      var rate = cap / pts.length;
      for (var i = 0; i < pts.length; i++) if (Math.random() < rate) picked.push(pts[i]);
      pts = picked;
    }

    parts = pts.map(function (q) {
      var ang = Math.random() * Math.PI * 2;
      var dist = 80 + Math.random() * 170;
      return {
        tx: q[0],
        ty: q[1],
        sx: anchor.x + Math.cos(ang) * dist,
        sy: anchor.y + Math.sin(ang) * dist * 0.8,
        delay: Math.random() * 0.28,
        dur: 0.7 + Math.random() * 0.5,
        r: 0.7 + Math.random() * 1.0,
        col: GOLD[(Math.random() * GOLD.length) | 0],
        glow: Math.random() < 0.2,
        phase: Math.random() * Math.PI * 2,
        vx: 0,
        vy: 0
      };
    });
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    if (mode === "in") {
      var t = (Date.now() - t0) / 1000;

      // 文字背后铺一层柔和暗场：背景再亮，字也看得清
      var fadeIn = clamp01(t / 0.45);
      var rad = Math.max(boxW, boxH) * 0.56;
      var g = ctx.createRadialGradient(anchor.x, anchor.y, 0, anchor.x, anchor.y, rad);
      g.addColorStop(0, "rgba(3,6,16," + (0.62 * fadeIn).toFixed(3) + ")");
      g.addColorStop(0.55, "rgba(3,6,16," + (0.34 * fadeIn).toFixed(3) + ")");
      g.addColorStop(1, "rgba(3,6,16,0)");
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = g;
      ctx.fillRect(anchor.x - rad, anchor.y - rad, rad * 2, rad * 2);

      ctx.globalCompositeOperation = "lighter";
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        var k = clamp01((t - p.delay) / p.dur);
        if (k <= 0) continue;
        var e = easeOutQuint(k);
        var x = p.sx + (p.tx - p.sx) * e;
        var y = p.sy + (p.ty - p.sy) * e;
        if (k >= 1) {
          x += Math.sin(t * 1.3 + p.phase) * 0.5;
          y += Math.cos(t * 1.1 + p.phase) * 0.5;
        }
        var a = e * (k >= 1 ? 0.82 + 0.18 * Math.sin(t * 1.7 + p.phase) : 1);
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
    } else if (mode === "out") {
      var tt = (Date.now() - outAt) / 1000;
      var life = 0.9;
      var fade = clamp01(1 - tt / life);
      if (fade <= 0) {
        parts = [];
        mode = "idle";
        ctx.clearRect(0, 0, W, H);
        return;
      }
      var rad2 = Math.max(boxW, boxH) * 0.56;
      var g2 = ctx.createRadialGradient(anchor.x, anchor.y, 0, anchor.x, anchor.y, rad2);
      g2.addColorStop(0, "rgba(3,6,16," + (0.62 * fade).toFixed(3) + ")");
      g2.addColorStop(0.55, "rgba(3,6,16," + (0.34 * fade).toFixed(3) + ")");
      g2.addColorStop(1, "rgba(3,6,16,0)");
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = g2;
      ctx.fillRect(anchor.x - rad2, anchor.y - rad2, rad2 * 2, rad2 * 2);
      ctx.globalCompositeOperation = "lighter";
      for (var j = 0; j < parts.length; j++) {
        var q = parts[j];
        if (!q.vx) {
          var dx = q.tx - anchor.x, dy = q.ty - anchor.y;
          var len = Math.sqrt(dx * dx + dy * dy) || 1;
          var sp = 40 + Math.random() * 90;
          q.vx = dx / len * sp;
          q.vy = dy / len * sp - 20;
        }
        var px = q.tx + q.vx * tt;
        var py = q.ty + q.vy * tt + 40 * tt * tt;
        var rr = q.r * (q.glow ? 2.3 : 1.25) * fade;
        ctx.globalAlpha = fade * (q.glow ? 0.34 : 0.95);
        ctx.drawImage(DOT, px - rr, py - rr, rr * 2, rr * 2);
        if (!q.glow) {
          ctx.globalAlpha = fade;
          ctx.fillStyle = "rgb(" + q.col[0] + "," + q.col[1] + "," + q.col[2] + ")";
          ctx.beginPath();
          ctx.arc(px, py, q.r * 0.7 * fade, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    }
  }

  function loop() {
    try { draw(); } catch (e) { /* 静默，不打断页面 */ }
    timer = setTimeout(loop, 16);
  }
  loop();

  function show(idx) {
    var text = CAPTIONS[idx];
    if (!text) return;
    rebuild(text);
    if (!parts.length) return;
    mode = "in";
    t0 = Date.now();
  }

  function hide() {
    if (mode !== "in") { if (mode === "idle") return; }
    if (!parts.length) return;
    for (var i = 0; i < parts.length; i++) { parts[i].vx = 0; parts[i].vy = 0; }
    outAt = Date.now();
    mode = "out";
  }

  /* ── 盯住程序写出的 __activePhoto ──
       -1 → 没捏；0..N → 正在展示第 N 张照片 */
  var lastIdx = -1;
  setInterval(function () {
    var idx = window.__activePhoto;
    if (typeof idx !== "number") idx = -1;
    if (idx === lastIdx) return;
    lastIdx = idx;
    if (idx >= 0) show(idx);
    else hide();
  }, 50);

  // 调试入口：控制台执行 __photolabel(2) 可直接预览第 3 张的字
  window.__photolabel = function (i) { show(i | 0); };
})();