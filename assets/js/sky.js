// Front page sky: one place, by day (light theme) or by night (dark theme).
//
// By day there is only the Sun. By night the stars turn around Polaris, so
// slowly that a visitor may only notice after a while. Switching the theme
// fades one sky into the other. The horizon and the houses never move, and the
// horizon divides the page: sky and vision above, everything else below.
(function () {
  var canvas = document.getElementById("sky");
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d");
  var root = document.documentElement;
  var bar = document.getElementById("navbar");
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");

  var TURN = 30; // minutes for the stars to go around once
  var FADE = 2; // seconds to change between day and night
  var HORIZON = 0.1; // height of the ground, as a share of the picture

  // Sky colors: top, middle, horizon, houses
  var NIGHT = ["#070b18", "#0d1630", "#1f2f58", "#2b3a68"].map(rgb);
  var DAY = ["#8dbdec", "#b5d6f4", "#d6e8f8", "#7d9dc2"].map(rgb);
  var STARLIGHT = ["190,210,255", "255,255,255", "255,255,255", "255,230,200"];

  // Real positions: right ascension (hours), declination (degrees), size.
  var KNOWN = [
    [2.53, 89.26, 2.5], // Polaris, less than one degree from the center
    [11.062, 61.75, 2.1], // The Big Dipper: Dubhe
    [11.031, 56.38, 1.9], // Merak
    [11.897, 53.69, 1.9], // Phecda
    [12.257, 57.03, 1.6], // Megrez
    [12.9, 55.96, 2.1], // Alioth
    [13.399, 54.93, 2], // Mizar
    [13.792, 49.31, 2.1], // Alkaid
    [0.153, 59.15, 1.8], // Cassiopeia
    [0.675, 56.54, 1.8],
    [0.945, 60.72, 1.8],
    [1.43, 60.24, 1.7],
    [1.907, 63.67, 1.5],
  ];
  var START = -70; // degrees: the Big Dipper begins below Polaris

  // Houses on the horizon: [position 0-1, width, height]
  var HOUSES = [[0.565, 15, 9], [0.6, 11, 8], [0.84, 13, 9], [0.875, 18, 10], [0.915, 11, 7]];

  var stars, w, h, px, py, narrow;
  var turn = 0, clock = 0, last = 0, drawn = 0, frame = null, visible = true;
  var day = isLight() ? 1 : 0; // 0 is night, 1 is day

  function isLight() {
    return root.getAttribute("data-theme") !== "dark";
  }
  function rgb(hex) {
    var n = parseInt(hex.slice(1), 16);
    return [n >> 16, (n >> 8) & 255, n & 255];
  }
  function mix(a, b, t) {
    return a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); });
  }
  function css(c, alpha) {
    return "rgba(" + c.join() + "," + (alpha === undefined ? 1 : alpha) + ")";
  }
  // Goes smoothly from 0 to 1 while t moves from a to b.
  function ease(a, b, t) {
    t = Math.max(0, Math.min(1, (t - a) / (b - a)));
    return t * t * (3 - 2 * t);
  }
  // Small seeded generator, so the sky looks the same on every visit.
  function random(seed) {
    return function () {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
  }

  function layout() {
    var ratio = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    narrow = w < 700;
    px = w * (narrow ? 0.74 : 0.8);
    py = narrow ? 104 : h * 0.27;

    // Pixels per degree of sky.
    var scale = narrow ? 3.2 : Math.min((h * 0.52) / 41, 8);
    var reach = Math.hypot(Math.max(px, w - px), Math.max(py, h - py));
    var next = random(20261230);
    stars = KNOWN.map(function (k, i) {
      return {
        r: (90 - k[1]) * scale,
        a: ((k[0] * 15 + START) * Math.PI) / 180,
        size: k[2] * (narrow ? 0.8 : 1),
        alpha: 1,
        color: i ? "225,235,255" : "255,244,220",
        halo: i ? 5 : 9,
      };
    });
    var count = Math.round((reach * reach) / (narrow ? 900 : 1500));
    for (var i = 0; i < count; i++) {
      var bright = Math.pow(next(), 5); // many faint stars, few bright ones
      stars.push({
        r: reach * Math.sqrt(next()), // spreads them evenly over the sky
        a: next() * Math.PI * 2,
        size: 0.45 + bright * 0.9,
        alpha: 0.18 + next() * 0.3 + bright * 0.45,
        color: STARLIGHT[Math.floor(next() * STARLIGHT.length)],
      });
    }
    stars.forEach(function (s) {
      s.pace = 0.5 + next() * 1.3; // every star twinkles in its own time
      s.phase = next() * 7;
    });
  }

  function glow(x, y, radius, stops) {
    var light = ctx.createRadialGradient(x, y, 0, x, y, radius);
    stops.forEach(function (s) { light.addColorStop(s[0], s[1]); });
    ctx.fillStyle = light;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  function dot(x, y, size) {
    ctx.beginPath();
    ctx.arc(x, y, size, 0, 7);
    ctx.fill();
  }

  function draw() {
    var light = ease(0, 1, day);
    var c = NIGHT.map(function (n, i) { return mix(n, DAY[i], light); });
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, w, h);
    var air = ctx.createLinearGradient(0, 0, 0, h * (1 - HORIZON));
    air.addColorStop(0, css(c[0]));
    air.addColorStop(0.55, css(c[1]));
    air.addColorStop(1, css(c[2]));
    ctx.fillStyle = air;
    ctx.fillRect(0, 0, w, h);

    if (light < 1) drawStars(1 - light);
    if (light > 0) drawSun(light);
    veil(light);
    land(c, light);
    paintBar();
  }

  function drawStars(strength) {
    stars.forEach(function (s) {
      var a = s.a - turn; // counterclockwise, as when facing north
      var x = px + s.r * Math.cos(a), y = py + s.r * Math.sin(a);
      if (x < -9 || x > w + 9 || y < -9 || y > h) return;
      var twinkle = still.matches ? 1 : 0.86 + 0.14 * Math.sin(clock * s.pace + s.phase);
      // Stars fade in the haze near the horizon.
      var clear = 1 - 0.75 * ease(0.55, 0.9, y / h);
      ctx.globalAlpha = strength * s.alpha * twinkle * (s.halo ? 1 : clear);
      if (s.halo) glow(x, y, s.halo, [[0, "rgba(" + s.color + ",0.35)"], [1, "rgba(" + s.color + ",0)"]]);
      ctx.fillStyle = "rgb(" + s.color + ")";
      dot(x, y, s.size);
    });
    ctx.globalAlpha = 1;
  }

  function drawSun(strength) {
    var disc = narrow ? 17 : 24;
    ctx.globalAlpha = strength;
    glow(px, py, Math.max(h, 420) * 0.95, [
      [0, "rgba(255,246,220,0.9)"],
      [0.25, "rgba(255,248,228,0.42)"],
      [1, "rgba(255,250,238,0)"],
    ]);
    glow(px, py, disc * 5, [[0, "rgba(255,250,228,0.9)"], [0.3, "rgba(255,246,212,0.4)"], [1, "rgba(255,248,225,0)"]]);
    glow(px, py, disc * 1.3, [[0, "rgb(255,255,253)"], [0.7, "rgb(255,255,250)"], [1, "rgba(255,253,238,0)"]]);
    ctx.globalAlpha = 1;
  }

  // Quiets the sky behind the text.
  function veil(light) {
    [[[6, 10, 24], 0.55 * (1 - light)], [[232, 242, 253], 0.4 * light]].forEach(function (v) {
      if (v[1] <= 0) return;
      var shade = narrow ? ctx.createLinearGradient(0, h * 0.24, 0, h * 0.42) : ctx.createLinearGradient(0, 0, w * 0.78, 0);
      for (var i = 0; i <= 8; i++) {
        shade.addColorStop(i / 8, css(v[0], v[1] * (narrow ? ease(0, 1, i / 8) : 1 - ease(0.35, 1, i / 8))));
      }
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, w, h);
    });
  }

  // The horizon: one long, gentle line.
  function horizon(x) {
    var t = x / Math.max(w, 700);
    return h * (1 - HORIZON) + Math.sin(t * 5.2 + 0.6) * 7 + Math.sin(t * 11 + 2) * 2.5;
  }

  function land(c, light) {
    HOUSES.forEach(function (b, i) {
      if (narrow && i % 2) return; // fewer houses on a small screen
      var x = Math.round(b[0] * w), y = Math.round(horizon(x)) + 3;
      ctx.fillStyle = css(c[3]);
      ctx.fillRect(x - b[1] / 2, y - b[2] - 3, b[1], b[2] + 3);
      ctx.beginPath();
      ctx.moveTo(x - b[1] / 2 - 2, y - b[2] - 3);
      ctx.lineTo(x, y - b[2] - 9);
      ctx.lineTo(x + b[1] / 2 + 2, y - b[2] - 3);
      ctx.fill();
      if (light < 1) {
        ctx.globalAlpha = 1 - light;
        glow(x, y - b[2] / 2 - 2, 13, [[0, "rgba(255,206,120,0.5)"], [1, "rgba(255,206,120,0)"]]);
        ctx.fillStyle = "#ffdc93";
        ctx.fillRect(x - 1.5, y - b[2] / 2 - 4, 3, 4);
        ctx.globalAlpha = 1;
      }
    });
    // The ground is cut out, so the page itself shows through as the land.
    ctx.beginPath();
    for (var x = -6; x <= w + 6; x += 6) ctx.lineTo(x, horizon(x));
    ctx.lineTo(w + 6, h + 2);
    ctx.lineTo(-6, h + 2);
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "#000";
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";
    // A fine line keeps the edge clear.
    ctx.beginPath();
    for (x = -6; x <= w + 6; x += 6) ctx.lineTo(x, horizon(x));
    ctx.lineWidth = 1.25;
    ctx.strokeStyle = css(mix(c[3], c[2], 0.35), 0.75);
    ctx.stroke();
  }

  // The menu bar is clear at the top of the page and fills in once scrolled.
  function paintBar() {
    if (!bar) return;
    var open = bar.querySelector('[aria-expanded="true"]');
    var solid = open ? 1 : Math.min(1, window.scrollY / 120);
    bar.style.backgroundColor = css(mix(NIGHT[0], DAY[0], ease(0, 1, day)), solid);
  }

  function tick(now) {
    frame = requestAnimationFrame(tick);
    var step = Math.min(0.1, (now - last) / 1000);
    last = now;
    clock += step;
    turn += (step * Math.PI * 2) / (TURN * 60);
    var goal = isLight() ? 1 : 0;
    var fading = day !== goal;
    if (fading) day = goal ? Math.min(1, day + step / FADE) : Math.max(0, day - step / FADE);
    // Nothing moves by day, and the stars are slow, so few frames are needed.
    if (fading || (day === 0 && now - drawn > 40)) {
      drawn = now;
      draw();
    }
  }

  function update() {
    var run = visible && !document.hidden && !still.matches;
    if (run && frame === null) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    } else if (!run && frame !== null) {
      cancelAnimationFrame(frame);
      frame = null;
    }
    if (!run) {
      day = isLight() ? 1 : 0;
      draw();
    }
  }

  layout();
  draw();
  update();
  window.addEventListener("resize", function () { layout(); draw(); });
  window.addEventListener("scroll", paintBar, { passive: true });
  if (bar) bar.addEventListener("click", function () { setTimeout(paintBar, 0); });
  document.addEventListener("visibilitychange", update);
  if (still.addEventListener) still.addEventListener("change", update);

  // When the visitor switches the theme, the page colors fade with the sky.
  var theme = isLight(), timer;
  new MutationObserver(function () {
    if (isLight() === theme) return;
    theme = isLight();
    root.classList.add("sky-turning");
    clearTimeout(timer);
    timer = setTimeout(function () { root.classList.remove("sky-turning"); }, FADE * 1000 + 200);
    if (frame === null) update();
  }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      update();
    }).observe(canvas);
  }
})();
