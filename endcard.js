/* ─────────────────────────────────────────────────────────────
   圣诞澍 · 尾声卡片
   第一遍音乐播完后：画面淡出为深蓝，金色粒子从无到有聚出一句话。
   粒子逻辑与开场 personal.js 的 buildParticleGate 一致：
   从画面外沿环形飞入、按横坐标错峰、easeOutQuint 收敛、暖金四色、部分带辉光。
   删除 index.html 里引用本文件的那一行即可完全恢复。
   ───────────────────────────────────────────────────────────── */
(function () {
  "use strict";

  var LINES = ["愿今夜的星光", "落在你身旁"];

  var GOLD = [
    [255, 236, 226], // 香槟粉
    [255, 208, 192], // 浅粉金
    [247, 176, 164], // 玫瑰金
    [236, 148, 148]  // 深玫瑰
  ];

  var BG =
    "radial-gradient(120% 95% at 50% 46%, #081230 0%, #060c22 58%, #03050f 100%)";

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


  function easeOutQuint(t) { return 1 - Math.pow(1 - t, 5); }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  function runEndcard(opts) {
    opts = opts || {};

    var wrap = document.createElement("div");
    wrap.id = "cs-endcard";
    wrap.style.cssText =
      "position:fixed;inset:0;z-index:90000;opacity:0;pointer-events:none;" +
      "transition:opacity 1400ms ease;background:" + BG + ";";

    var canvas = document.createElement("canvas");
    canvas.style.cssText = "position:absolute;inset:0;display:block;";
    wrap.appendChild(canvas);

    var hint = document.createElement("div");
    hint.textContent = "轻触任意处，回到圣诞树";
    hint.style.cssText =
      "position:absolute;left:0;right:0;bottom:6.5%;text-align:center;" +
      'color:rgba(255,204,190,0.72);font:400 15px/1.6 "Noto Serif SC",serif;' +
      "letter-spacing:0.18em;opacity:0;transition:opacity 900ms ease;user-select:none;";
    wrap.appendChild(hint);

    // 音乐署名（Ikson 的曲子要求署名），放在最不抢戏的位置
    var credit = document.createElement("div");
    credit.textContent = "♪ Christmas — Ikson";
    credit.style.cssText =
      "position:absolute;left:0;right:0;bottom:2.6%;text-align:center;" +
      'color:rgba(255,204,190,0.34);font:400 11px/1.6 "Noto Serif SC",serif;' +
      "letter-spacing:0.12em;user-select:none;";
    wrap.appendChild(credit);

    document.body.appendChild(wrap);

    // 1) 画面淡出（用定时器，不依赖 requestAnimationFrame）
    setTimeout(function () { wrap.style.opacity = "1"; }, 30);

    var ctx = canvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0, H = 0;
    var parts = [];
    var startAt = 0;
    var timer = 0;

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
      var off = document.createElement("canvas");
      off.width = W;
      off.height = H;
      var o = off.getContext("2d");

      var FONT = '700 SIZEpx "Noto Serif SC","Playfair Display","Songti SC","SimSun",serif';

      // 先把字号定成 100 量一下最长的一行，再按可用宽度缩放
      o.font = FONT.replace("SIZE", 100);
      var widest = 0;
      for (var i = 0; i < LINES.length; i++) {
        widest = Math.max(widest, o.measureText(LINES[i]).width);
      }
      var size = 100 * (W * 0.78) / (widest || 1);
      size = Math.min(size, H * 0.2);

      var lineH = size * 1.5;
      var blockH = lineH * LINES.length;
      var topY = H * 0.5 - blockH / 2 + lineH / 2;

      o.clearRect(0, 0, W, H);
      o.font = FONT.replace("SIZE", size);
      o.textAlign = "center";
      o.textBaseline = "middle";
      o.fillStyle = "#fff";
      for (var j = 0; j < LINES.length; j++) {
        o.fillText(LINES[j], W / 2, topY + j * lineH);
      }

      var img = o.getImageData(0, 0, W, H).data;
      var step = W < 700 ? 2 : 3;
      var pts = [];
      for (var y = 0; y < H; y += step) {
        for (var x = 0; x < W; x += step) {
          if (img[(y * W + x) * 4 + 3] > 128) {
            pts.push([x + (Math.random() - 0.5) * 1.6, y + (Math.random() - 0.5) * 1.6]);
          }
        }
      }
      if (!pts.length) return;

      var cap = W < 700 ? 3600 : 8200;
      if (pts.length > cap) {
        var picked = [];
        var rate = cap / pts.length;
        for (var k = 0; k < pts.length; k++) {
          if (Math.random() < rate) picked.push(pts[k]);
        }
        pts = picked;
      }

      parts = pts.map(function (q) {
        var ang = Math.random() * Math.PI * 2;
        var dist = Math.max(W, H) * (0.42 + Math.random() * 0.55);
        return {
          tx: q[0],
          ty: q[1],
          sx: W / 2 + Math.cos(ang) * dist,
          sy: H * 0.5 + Math.sin(ang) * dist * 0.7,
          delay: (q[0] / W) * 0.9 + Math.random() * 0.85,
          dur: 2.2 + Math.random() * 1.1,
          r: 0.7 + Math.random() * 1.15,
          col: GOLD[(Math.random() * GOLD.length) | 0],
          glow: Math.random() < 0.18,
          phase: Math.random() * Math.PI * 2
        };
      });
    }

    function draw(now) {
      var t = (now - startAt) / 1000;
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";

      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        var k = clamp01((t - p.delay) / p.dur);
        if (k <= 0) continue;
        var e = easeOutQuint(k);

        var x = p.sx + (p.tx - p.sx) * e;
        var y = p.sy + (p.ty - p.sy) * e;

        // 归位后极轻微的呼吸感，和开场一致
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
    }

    function loop() {
      try {
        draw(Date.now());
      } catch (err) {
        clearTimeout(timer);
        fail(err, "draw");
        return;
      }
      timer = setTimeout(loop, 16);
    }

    // 点一下：淡回圣诞树
    var closed = false;
    function dismiss() {
      if (closed) return;
      closed = true;
      clearTimeout(timer);
      hint.style.opacity = "0";
      wrap.style.opacity = "0";
      wrap.style.pointerEvents = "none";
      setTimeout(function () {
        if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
        if (opts.onClose) opts.onClose();
      }, 950);
    }
    wrap.addEventListener("click", dismiss);

    layout();
    window.addEventListener("resize", function () {
      if (closed) return;
      layout();
    });

    // 等淡出走完再让粒子起飞
    startAt = Date.now() + 1200;
    loop();

    // 粒子基本归位后才接受点击，免得手一抖就把卡片点没了
    setTimeout(function () {
      if (closed) return;
      wrap.style.pointerEvents = "auto";
      wrap.style.cursor = "pointer";
      hint.style.opacity = "1";
    }, 1200 + 2800);
  }

  function fail(err, where) {
    if (window.console) console.error("[endcard]", where, err);
  }

  /* ── 等音频元素出现，并且只在第一遍播完时触发一次 ── */
  var fired = false;

  function onEnded(audio) {
    if (fired) return;
    fired = true;

    var prevVolume = audio.volume;
    try {
      runEndcard({
        onClose: function () {
          // 回到圣诞树时把音量还回去
          try { audio.volume = prevVolume; } catch (e) {}
        }
      });
    } catch (err) { fail(err, "onEnded"); }

    // 文字起势之后让音乐继续，音量压低，给这行字留空间
    try {
      audio.loop = true;
      audio.volume = 0.35;
      audio.play().catch(function () {});
    } catch (e) {}
  }

  // 临近结尾的判定：不依赖 ended，循环状态下也能命中
  function nearEnd(audio) {
    if (fired || !audio) return;
    var d = audio.duration;
    if (!isFinite(d) || d <= 0) return;
    if (audio.currentTime >= d - 0.30) onEnded(audio);
  }

  function hook(audio) {
    if (!audio) return;
    audio.loop = false; // 关掉循环，ended 才会触发
    if (!audio.__csEndcardHooked) {
      audio.__csEndcardHooked = true;
      audio.addEventListener("ended", function () { onEnded(audio); });
      audio.addEventListener("timeupdate", function () { nearEnd(audio); });
    }
  }

  // 持续轮询：兜住「程序重建音频对象」「loop 被重置」「ended 漏触发」三种情况
  setInterval(function () {
    var a = window.__christmasAudio;
    if (!a || fired) return;
    hook(a);
    nearEnd(a);
  }, 250);

  // 预览：?endcard=1 直接触发（配合 ?nointro=1 跳过开场）
  if (/[?&]endcard/.test(location.search)) {
    setTimeout(function () {
      if (fired) return;
      fired = true;
      try { runEndcard(); } catch (err) { fail(err, "preview"); }
    }, 700);
  }
})();