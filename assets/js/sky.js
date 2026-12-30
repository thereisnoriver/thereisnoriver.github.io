// Front page sky: one place, seen through a whole day. Stars turn around
// Polaris, the Sun rises, crosses, and sets, and night returns. The land and
// the houses stay where they are.
//
// The page colors follow the sky: dark theme at night, light theme by day.
// Everything pauses once the sky is scrolled out of view. Visitors who prefer
// reduced motion get a still picture that matches their theme.
//
// The horizon divides the page: sky and vision above, everything else below.
(function () {
  var canvas = document.getElementById("sky");
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d");
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");

  var DAY = 75; // seconds for one whole day
  // Moments of the day, from 0 to 1.
  var RISE = 0.44, SET = 0.93; // the Sun crosses the horizon
  var LIGHT = 0.505, DARK = 0.895; // the page changes theme
  var START_NIGHT = 0.2, START_DAY = 0.53; // where the day starts for each theme
  // Sky colors through the day: [moment, top, middle, horizon, houses]
  var SKY = [
    [0, "#0a0f1f", "#0e1833", "#23345f", "#2b3a68"],
    [0.38, "#0a0f1f", "#0e1833", "#23345f", "#2b3a68"],
    [0.44, "#1a2a58", "#56619a", "#ec9c74", "#232a50"],
    [0.49, "#4f80c2", "#a3bce0", "#ffd3a3", "#5f77a6"],
    [0.56, "#8dbdec", "#b5d6f4", "#cbe1f5", "#7d9dc2"],
    [0.82, "#8dbdec", "#b5d6f4", "#cbe1f5", "#7d9dc2"],
    [0.885, "#5d88c6", "#bfb3d2", "#ffc288", "#7383ad"],
    [0.935, "#222c5c", "#6d5689", "#ea835c", "#2a2b52"],
    [0.98, "#0a0f1f", "#0e1833", "#23345f", "#2b3a68"],
    [1, "#0a0f1f", "#0e1833", "#23345f", "#2b3a68"],
  ];
  // Houses on the horizon: [position 0-1, width, height]
  var HORIZON = 0.1; // height of the ground, as a share of the picture
  var HOUSES = [[0.565, 15, 9], [0.6, 11, 8], [0.84, 13, 9], [0.875, 18, 10], [0.915, 11, 7]];
  var SPEED = 0.035; // radians per second: one full turn takes about 3 minutes
  var TRAIL = 0.5; // length of every trail, in radians
  var OPENING = 5; // seconds in which the trails grow after the page loads
  var START = -86; // degrees: the Big Dipper begins below Polaris
  var COLORS = ["190,210,255", "255,255,255", "255,226,190", "160,190,250"];

  // Real positions: right ascension (hours) and declination (degrees).
  var DIPPER = [
    [11.062, 61.75], // Dubhe
    [11.031, 56.38], // Merak
    [11.897, 53.69], // Phecda
    [12.257, 57.03], // Megrez
    [12.9, 55.96], // Alioth
    [13.399, 54.93], // Mizar
    [13.792, 49.31], // Alkaid
  ];
  var DIPPER_LINES = [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6]];
  var CASSIOPEIA = [
    [0.153, 59.15],
    [0.675, 56.54],
    [0.945, 60.72],
    [1.43, 60.24],
    [1.907, 63.67],
  ];
  var CASSIOPEIA_LINES = [[0, 1], [1, 2], [2, 3], [3, 4]];

  // Two layers of clouds drift by day.
  var CLOUDS = [
    // Thin, high clouds.
    { seed: 11, fx: 4, fy: 5, cut: 0.5, soft: 0.34, alpha: 0.6, top: 0, height: 0.62, speed: 5 },
    // Fuller clouds near the horizon.
    { seed: 29, fx: 6, fy: 5, cut: 0.5, soft: 0.17, alpha: 0.95, top: 0.36, height: 0.56, speed: 11 },
  ];

  var stars = [], w, h, px, py, scale, visible = true, frame = null;
  var turn = 0, clock = 0, last = 0, moment, colors, theme;
  var root = document.documentElement;
  var bar = document.getElementById("navbar");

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
    var narrow = w < 700;
    px = w * (narrow ? 0.62 : 0.78);
    py = narrow ? 170 : h * 0.43;
    // Pixels per degree of sky, chosen so the Big Dipper clears the ground.
    scale = narrow ? 3.3 : Math.min((h * 0.44) / 41, (w - px) / 41);
    var reach = Math.hypot(Math.max(px, w - px), Math.max(py, h - py));
    var next = random(20261230);
    var count = Math.round(reach / (narrow ? 1.7 : 1.9));
    stars = [];
    for (var i = 0; i < count; i++) {
      stars.push({
        r: 9 + (reach - 9) * ((i + next()) / count),
        a: next() * Math.PI * 2,
        width: 0.5 + next() * next() * 1.3,
        alpha: 0.12 + next() * next() * 0.6,
        color: COLORS[Math.floor(next() * COLORS.length)],
      });
    }
  }

  function place(star) {
    var a = ((star[0] * 15 + START) * Math.PI) / 180 - turn;
    var r = (90 - star[1]) * scale;
    return [px + r * Math.cos(a), py + r * Math.sin(a)];
  }

  function line(a, b) {
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
  }

  function constellation(list, lines, strength) {
    var points = list.map(place);
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(190,210,255," + 0.45 * strength + ")";
    lines.forEach(function (l) { line(points[l[0]], points[l[1]]); });
    points.forEach(function (p, i) {
      var twinkle = still.matches ? 1 : 0.85 + 0.15 * Math.sin(clock * 2.2 + i * 1.9);
      ctx.fillStyle = "rgba(150,185,255," + 0.2 * strength * twinkle + ")";
      ctx.beginPath();
      ctx.arc(p[0], p[1], 7, 0, 7);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255," + strength * twinkle + ")";
      ctx.beginPath();
      ctx.arc(p[0], p[1], 2.4, 0, 7);
      ctx.fill();
    });
    return points;
  }

  function label(text, x, y, color, halo) {
    ctx.font = "400 14px Roboto, sans-serif";
    ctx.fillStyle = color;
    ctx.shadowColor = halo;
    ctx.shadowBlur = 8;
    ctx.fillText(text, x, y);
    ctx.shadowBlur = 0;
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = "round";
    if (document.documentElement.getAttribute("data-theme") === "dark") night();
    else day();
  }

  // Draws one cloud layer to its own canvas. The pattern repeats sideways, so
  // the layer can scroll forever.
  function paintClouds(layer) {
    var W = 1024, H = 300;
    var c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    var next = random(layer.seed), grid = [];
    for (var i = 0; i < 65536; i++) grid.push(next());

    function noise(x, y, period) {
      var x0 = Math.floor(x), y0 = Math.floor(y), u = x - x0, v = y - y0;
      u = u * u * (3 - 2 * u);
      v = v * v * (3 - 2 * v);
      function at(i, j) { return grid[((j & 255) << 8) | ((i % period) & 255)]; }
      var top = at(x0, y0) * (1 - u) + at(x0 + 1, y0) * u;
      var low = at(x0, y0 + 1) * (1 - u) + at(x0 + 1, y0 + 1) * u;
      return top * (1 - v) + low * v;
    }
    function density(x, y) {
      var sum = 0, size = 0.5, k = 1;
      for (var o = 0; o < 6; o++) {
        sum += size * noise(x * layer.fx * k, y * layer.fy * k + o * 17, layer.fx * k);
        size /= 2;
        k *= 2;
      }
      return sum;
    }

    var g = c.getContext("2d"), image = g.createImageData(W, H), d = image.data;
    for (var y = 0; y < H; y++) {
      var v = y / H;
      var edge = Math.min(1, v * 4, (1 - v) * 4); // fade at the top and bottom
      for (var x = 0; x < W; x++) {
        var n = density(x / W, v);
        var t = Math.max(0, Math.min(1, (n - layer.cut) / layer.soft));
        t = t * t * (3 - 2 * t) * edge;
        // Thicker parts are a little darker underneath.
        var shade = Math.max(0, Math.min(1, (density(x / W, v - 0.05) - layer.cut) / layer.soft)) * t;
        var q = (y * W + x) * 4;
        d[q] = 255 - 38 * shade;
        d[q + 1] = 255 - 24 * shade;
        d[q + 2] = 255 - 8 * shade;
        d[q + 3] = 255 * t * layer.alpha;
      }
    }
    g.putImageData(image, 0, 0);
    return c;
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

  function colorsAt(m) {
    var i = 0;
    while (i < SKY.length - 2 && m >= SKY[i + 1][0]) i++;
    var a = SKY[i], b = SKY[i + 1], t = (m - a[0]) / (b[0] - a[0]);
    return [1, 2, 3, 4].map(function (k) { return mix(rgb(a[k]), rgb(b[k]), t); });
  }

  function glow(x, y, radius, stops) {
    var light = ctx.createRadialGradient(x, y, 0, x, y, radius);
    stops.forEach(function (s) { light.addColorStop(s[0], s[1]); });
    ctx.fillStyle = light;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function draw() {
    var narrow = w < 700;
    var ground = h * (1 - HORIZON);
    colors = colorsAt(moment);
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = "round";

    var air = ctx.createLinearGradient(0, 0, 0, ground);
    air.addColorStop(0, css(colors[0]));
    air.addColorStop(0.55, css(colors[1]));
    air.addColorStop(1, css(colors[2]));
    ctx.fillStyle = air;
    ctx.fillRect(0, 0, w, h);

    var starlight = 1 - ease(0.39, 0.47, moment) + ease(0.925, 0.985, moment);
    if (starlight > 0) {
      ctx.globalAlpha = starlight;
      night();
      ctx.globalAlpha = 1;
    }

    // The Sun follows the turning sky: up on the right, down on the left.
    var way = (moment - RISE) / (SET - RISE);
    var height = Math.sin(Math.PI * way);
    if (way < -0.15 || way > 1.15) height = -1;
    var x = narrow ? w * (0.92 - 0.8 * way) : w * (0.95 - 0.42 * way);
    var y = ground - height * (narrow ? ground - 100 : h * 0.68);
    var low = 1 - ease(0.05, 0.6, height);
    var up = ease(-0.4, 0.05, height);
    var warm = mix([255, 240, 205], [255, 150, 80], low);
    if (up > 0) {
      glow(x, y, Math.max(h, 420) * 0.95, [
        [0, css(warm, 0.8 * up)],
        [0.3, css(warm, 0.32 * up)],
        [1, css(warm, 0)],
      ]);
    }

    var daylight = ease(0.41, 0.54, moment) * (1 - ease(0.88, 0.965, moment));
    if (daylight > 0) {
      CLOUDS.forEach(function (layer) {
        if (!layer.white) {
          layer.white = paintClouds(layer);
          layer.rosy = tint(layer.white, "#ffad8a");
        }
        var width = Math.max(1500, w * 1.15) * (narrow ? 0.7 : 1);
        var from = ((clock * layer.speed) % width) - width;
        for (; from < w; from += width) {
          ctx.globalAlpha = daylight * (1 - low);
          ctx.drawImage(layer.white, from, h * layer.top, width, h * layer.height);
          ctx.globalAlpha = daylight * low * 0.8;
          ctx.drawImage(layer.rosy, from, h * layer.top, width, h * layer.height);
        }
      });
      ctx.globalAlpha = 1;
    }

    if (!narrow) veil(narrow);

    if (height > -0.3) {
      var disc = narrow ? 18 : 24;
      if (narrow) ctx.globalAlpha = 1 - low; // stays clear of the text below
      var core = mix([255, 255, 252], [255, 226, 170], low);
      glow(x, y, disc * 6, [[0, css(core, 0.9)], [0.3, css(warm, 0.4)], [1, css(warm, 0)]]);
      glow(x, y, disc * 1.3, [[0, css(core)], [0.7, css(core)], [1, css(core, 0)]]);
      ctx.globalAlpha = 1;
    }

    if (narrow) veil(narrow);

    land();
    paintBar();
  }

  // Quiets the sky behind the text: deep blue by night, pale by day.
  function veil(narrow) {
    var day = ease(LIGHT, LIGHT + 0.024, moment) * (1 - ease(DARK, DARK + 0.024, moment));
    if (still.matches) day = theme === "light" ? 1 : 0;
    var shade = narrow ? ctx.createLinearGradient(0, h * 0.25, 0, h * 0.5) : ctx.createLinearGradient(0, 0, w * 0.78, 0);
    [[mix(colors[0], [6, 10, 26], 0.72), 0.86 * (1 - day)], [[232, 242, 253], 0.55 * day]].forEach(function (v) {
      if (v[1] <= 0) return;
      for (var i = 0; i <= 8; i++) {
        var t = i / 8;
        var strength = narrow ? ease(0, 1, t) : 1 - ease(0.42, 1, t);
        shade.addColorStop(t, css(v[0], v[1] * strength));
      }
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, w, h);
      shade = narrow ? ctx.createLinearGradient(0, h * 0.25, 0, h * 0.5) : ctx.createLinearGradient(0, 0, w * 0.78, 0);
    });
  }

  // The menu bar is clear at the top of the page and fills in once scrolled.
  function paintBar() {
    if (!bar) return;
    var open = bar.querySelector('[aria-expanded="true"]');
    var solid = open ? 1 : Math.min(1, window.scrollY / 120);
    bar.style.backgroundColor = css(colors[0], solid);
  }

  // The horizon: one long, gentle line.
  function horizon(x) {
    var t = x / Math.max(w, 700);
    return h * (1 - HORIZON) + Math.sin(t * 5.2 + 0.6) * 7 + Math.sin(t * 11 + 2) * 2.5;
  }

  function land() {
    HOUSES.forEach(function (b, i) {
      if (w < 700 && i % 2) return; // fewer houses on a small screen
      var x = Math.round(b[0] * w), y = Math.round(horizon(x)) + 3;
      ctx.fillStyle = css(colors[3]);
      ctx.fillRect(x - b[1] / 2, y - b[2] - 3, b[1], b[2] + 3);
      ctx.beginPath();
      ctx.moveTo(x - b[1] / 2 - 2, y - b[2] - 3);
      ctx.lineTo(x, y - b[2] - 9);
      ctx.lineTo(x + b[1] / 2 + 2, y - b[2] - 3);
      ctx.fill();
      // Lights go out one by one at dawn and come back at dusk.
      var lamp = 1 - ease(0, 0.012, moment - 0.44 - i * 0.008) + ease(0, 0.012, moment - 0.9 - i * 0.009);
      if (lamp > 0) {
        ctx.globalAlpha = lamp;
        glow(x, y - b[2] / 2 - 2, 13, [[0, "rgba(255,206,120,0.55)"], [1, "rgba(255,206,120,0)"]]);
        ctx.fillStyle = "#ffdc93";
        ctx.fillRect(x - 1.5, y - b[2] / 2 - 4, 3, 4);
        ctx.globalAlpha = 1;
      }
    });
    // The ground is cut out, so the page itself shows through as the land.
    ctx.beginPath();
    ctx.moveTo(-4, horizon(-4));
    for (var x = 0; x <= w + 4; x += 6) ctx.lineTo(x, horizon(x));
    ctx.lineTo(w + 6, h + 2);
    ctx.lineTo(-4, h + 2);
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "#000";
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";
    // A fine line keeps the edge clear at every hour.
    ctx.beginPath();
    for (x = -4; x <= w + 6; x += 6) ctx.lineTo(x, horizon(x));
    ctx.lineWidth = 1.25;
    ctx.strokeStyle = css(mix(colors[3], colors[2], 0.35), 0.75);
    ctx.stroke();
  }

  function tint(image, color) {
    var c = document.createElement("canvas");
    c.width = image.width;
    c.height = image.height;
    var g = c.getContext("2d");
    g.drawImage(image, 0, 0);
    g.globalCompositeOperation = "source-atop";
    g.globalAlpha = 0.6;
    g.fillStyle = color;
    g.fillRect(0, 0, c.width, c.height);
    return c;
  }

  function night() {
    var open = still.matches ? 1 : Math.min(1, clock / OPENING);
    var trail = 0.01 + TRAIL * (1 - Math.pow(1 - open, 3));
    stars.forEach(function (s) {
      var head = s.a - turn;
      ctx.lineWidth = s.width;
      ctx.strokeStyle = "rgba(" + s.color + "," + s.alpha + ")";
      ctx.beginPath();
      ctx.arc(px, py, s.r, head, head + trail);
      ctx.stroke();
    });

    constellation(CASSIOPEIA, CASSIOPEIA_LINES, 0.7);
    var dipper = constellation(DIPPER, DIPPER_LINES, 1);
    // Merak and Dubhe point to Polaris.
    ctx.setLineDash([2, 6]);
    ctx.strokeStyle = "rgba(255,226,170,0.5)";
    line(dipper[0], [px, py]);
    ctx.setLineDash([]);

    glow(px, py, 26, [[0, "rgba(255,226,170,0.6)"], [1, "rgba(255,226,170,0)"]]);
    ctx.fillStyle = "#fff3d6";
    ctx.beginPath();
    ctx.arc(px, py, 3.8, 0, 7);
    ctx.fill();
    label("Polaris", px + 13, py - 11, "#ffe9bf", "#080d1c");
  }

  // Changes the page theme with the sky, without touching the saved setting.
  function follow() {
    var want = moment >= LIGHT && moment < DARK ? "light" : "dark";
    if (want === theme) return;
    theme = want;
    root.classList.add("sky-turning");
    root.setAttribute("data-theme", want);
    setTimeout(function () { root.classList.remove("sky-turning"); }, 2000);
  }

  // Moves to the part of the day that fits the theme the visitor picked.
  function jump() {
    theme = root.getAttribute("data-theme") === "dark" ? "dark" : "light";
    moment = theme === "dark" ? START_NIGHT : START_DAY;
    if (still.matches) moment = theme === "dark" ? 0.2 : 0.62;
  }

  function tick(now) {
    var step = Math.min(0.1, (now - last) / 1000);
    last = now;
    clock += step;
    // The sky turns faster at first, then settles.
    turn += step * SPEED * (1 + 2.5 * Math.max(0, 1 - clock / OPENING));
    moment = (moment + step / DAY) % 1;
    follow();
    draw();
    frame = requestAnimationFrame(tick);
  }

  function update() {
    var run = visible && !document.hidden && !still.matches;
    if (run && frame === null) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    } else if (!run && frame !== null) {
      cancelAnimationFrame(frame);
      frame = null;
      draw();
    }
  }

  jump();
  layout();
  draw();
  update();
  window.addEventListener("resize", function () { layout(); draw(); });
  window.addEventListener("scroll", paintBar, { passive: true });
  if (bar) bar.addEventListener("click", function () { setTimeout(paintBar, 0); });
  document.addEventListener("visibilitychange", update);
  new MutationObserver(function () {
    if (root.getAttribute("data-theme") === theme) return;
    jump();
    draw();
  }).observe(root, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  if (document.fonts) document.fonts.ready.then(draw);
  if (still.addEventListener) still.addEventListener("change", update);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      update();
    }).observe(canvas);
  }
})();
