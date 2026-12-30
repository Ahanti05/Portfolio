/* A swarm of tiles that assembles into each layer of a full-stack app.
   Plain canvas: every tile is a small 3D square with a spring pulling it home. */
{
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let paused = false;
  const swarms = [];

  /* ---------- Shapes: lists of [x, y, z, yaw, pitch, brightness], roughly -1 to 1 ---------- */
  const CELL = 0.075;
  const cell = (col, row, light = 1, z = 0) => [col * CELL, row * CELL, z, 0, 0, light];

  function interfaceShape() {
    const out = [], W = 15, H = 10;
    const block = (x1, y1, x2, y2, light, z = 0) => {
      for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) out.push(cell(x, y, light, z));
    };
    for (let x = -W; x <= W; x++) { out.push(cell(x, -H), cell(x, H), cell(x, -H + 3, 0.7)); }
    for (let y = -H + 1; y < H; y++) out.push(cell(-W, y), cell(W, y));
    for (const x of [-13, -11, -9]) out.push(cell(x, -8.5, 1.2));
    block(-12, -4, -3, -3, 1.2, 0.18); block(-12, -1, -5, -1, 0.6, 0.1);
    block(-12, 1, -8, 2, 1.3, 0.25);
    block(2, -4, 12, 2, 0.75, 0.3);
    for (const x of [-12, -3, 6]) block(x, 5, x + 6, 7, 0.9, 0.2);
    return out;
  }

  function textShape(text, cols) {
    const c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true });
    const font = `900 40px "Arial Black", Arial, sans-serif`;
    g.font = font;
    const wide = Math.ceil(g.measureText(text).width) + 4;
    c.width = wide; c.height = 60;
    g.font = font; g.textBaseline = "middle"; g.fillText(text, 2, 30);
    const data = g.getImageData(0, 0, wide, 60).data, stepSize = wide / cols, out = [];
    for (let y = stepSize / 2; y < 60; y += stepSize) for (let x = stepSize / 2; x < wide; x += stepSize) {
      if (data[(Math.floor(y) * wide + Math.floor(x)) * 4 + 3] > 120) out.push(cell((x - wide / 2) / stepSize, (y - 30) / stepSize));
    }
    return out;
  }

  /* Curly braces around three request dots, drawn as pixels. */
  function apiShape() {
    const brace = ["..####", ".#####", ".##...", ".##...", ".##...", ".##...", ".##...", "###...", "##....", "###...", ".##...", ".##...", ".##...", ".##...", ".##...", ".#####", "..####"];
    const out = [];
    brace.forEach((line, y) => [...line].forEach((mark, x) => {
      if (mark === "#") for (const z of [0, -0.12]) out.push(cell(x - 13, y - 8, z ? 0.55 : 1.1, z), cell(13 - x, y - 8, z ? 0.55 : 1.1, z));
    }));
    for (const cx of [-4, 0, 4]) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) out.push(cell(cx + x, y, 1.3, 0.2));
    return out;
  }

  function databaseShape() {
    const out = [], R = 0.74, around = 52;
    for (const top of [-0.72, -0.16, 0.4]) {
      for (let row = 0; row < 4; row++) for (let i = 0; i < around; i++) {
        const a = (i / around) * Math.PI * 2;
        out.push([Math.sin(a) * R, top + row * 0.088, Math.cos(a) * R, a, 0, row === 0 ? 1.2 : 0.9]);
      }
    }
    for (let ring = 1; ring < 8; ring++) {
      const r = ring * 0.092, count = Math.round((Math.PI * 2 * r) / 0.1);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        out.push([Math.sin(a) * r, -0.76, Math.cos(a) * r, a, Math.PI / 2, 1.3]);
      }
    }
    return out;
  }

  function modelShape() {
    const out = [], layers = [3, 5, 5, 2];
    const at = (layer, i) => [-1.08 + layer * 0.72, (i - (layers[layer] - 1) / 2) * 0.4, Math.sin(layer * 2 + i * 1.7) * 0.28];
    layers.forEach((count, layer) => {
      for (let i = 0; i < count; i++) {
        const [x, y, z] = at(layer, i);
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) out.push([x + a * CELL, y + b * CELL, z, 0, 0, 1.25]);
        if (layer < 3) for (let j = 0; j < layers[layer + 1]; j++) {
          const [x2, y2, z2] = at(layer + 1, j);
          for (let t = 0.24; t < 0.8; t += 0.105) out.push([x + (x2 - x) * t, y + (y2 - y) * t, z + (z2 - z) * t, 0, 0, 0.5, 0.45]);
        }
      }
    });
    return out;
  }

  /* A robot made of hollow boxes. Each box is its front, sides, top and bottom. */
  function robotShape() {
    const out = [], quarter = Math.PI / 2;
    const box = (cx, cy, w, h, d, light) => {
      const x0 = cx - (w - 1) / 2, y0 = cy - (h - 1) / 2, z0 = -(d - 1) / 2;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) out.push(cell(x0 + x, y0 + y, light(x, y), (d / 2) * CELL));
        for (let z = 0; z < d; z++) for (const side of [-1, 1]) out.push([(cx + side * w / 2) * CELL, (y0 + y) * CELL, (z0 + z) * CELL, side * quarter, 0, 0.9]);
      }
      for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) for (const side of [-1, 1]) out.push([(x0 + x) * CELL, (cy + side * h / 2) * CELL, (z0 + z) * CELL, 0, quarter, side < 0 ? 1.15 : 0.6]);
    };
    box(0, -6, 13, 9, 7, (x, y) => {
      if (x < 2 || x > 10 || y < 2 || y > 6) return 1;
      if (y < 5 && y > 2 && (x === 3 || x === 4 || x === 8 || x === 9)) return 1.6;
      return y === 6 && x > 4 && x < 8 ? 1.4 : 0.22;
    });
    box(0, 4, 9, 7, 5, (x, y) => (y > 1 && y < 5 && x > 1 && x < 7 ? ((x + y) % 2 ? 1.4 : 0.35) : 0.95));
    for (const side of [-1, 1]) {
      box(side * 6.5, 4, 2, 6, 3, () => 0.8);
      box(side * 2.5, 9.5, 3, 3, 4, () => 0.8);
    }
    for (let i = 0; i < 3; i++) out.push(cell(0, -11.5 - i, i === 2 ? 1.6 : 0.8));
    return out;
  }

  const shapes = { robot: robotShape, interface: interfaceShape, api: apiShape, database: databaseShape, model: modelShape, hello: () => textShape("HELLO", 46) };

  /* ---------- Colour ramp, dark green to bright lime ---------- */
  const ramp = Array.from({ length: 24 }, (_, i) => {
    const t = i / 23, mix = (a, b, c) => Math.round(t < 0.6 ? a + (b - a) * (t / 0.6) : b + (c - b) * ((t - 0.6) / 0.4));
    return `rgb(${mix(10, 60, 176)},${mix(44, 196, 255)},${mix(20, 40, 128)})`;
  });
  const random = (a, b) => a + Math.random() * (b - a);

  class Swarm {
    constructor(canvas, place, count = innerWidth < 768 ? 560 : 860) {
      this.canvas = canvas; this.pen = canvas.getContext("2d"); this.place = place;
      this.pointer = { x: -9999, y: -9999 }; this.yaw = 0; this.pitch = 0; this.time = 0; this.visible = false;
      this.tiles = Array.from({ length: count }, () => ({
        x: random(-3.2, -0.6), y: random(-1.4, 1.4), z: random(-1, 1), vx: 0, vy: 0, vz: 0,
        tx: 0, ty: 0, tz: 0, yaw: 0, pitch: 0, light: 1, size: 1, wait: 0,
        spinA: random(-3, 3), spinB: random(-3, 3), phase: random(0, 6.28), loose: true,
      }));
      new ResizeObserver(() => this.resize()).observe(canvas);
      new IntersectionObserver(([entry]) => { this.visible = entry.isIntersecting; wake(); }).observe(canvas);
      canvas.parentElement.addEventListener("pointermove", (event) => {
        const box = canvas.getBoundingClientRect();
        this.pointer.x = event.clientX - box.left; this.pointer.y = event.clientY - box.top;
      });
      canvas.parentElement.addEventListener("pointerleave", () => { this.pointer.x = this.pointer.y = -9999; });
      swarms.push(this);
    }

    resize() {
      const { clientWidth: w, clientHeight: h } = this.canvas, ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4.5e6 / (w * h || 1))); // keeps very large windows fast
      if (!w || !h) return;
      this.canvas.width = w * ratio; this.canvas.height = h * ratio;
      this.pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      this.w = w; this.h = h;
      Object.assign(this, this.place(w, h));
      this.draw();
    }

    form(name) {
      const points = shapes[name]();
      const order = this.tiles.map((_, i) => i).sort(() => Math.random() - 0.5);
      order.forEach((index, n) => {
        const tile = this.tiles[index], point = points[n];
        tile.wait = Math.floor(random(0, 34));
        tile.loose = !point;
        if (point) {
          [tile.tx, tile.ty, tile.tz, tile.yaw, tile.pitch, tile.light, tile.size = 1] = point;
        } else {
          /* Spare tiles drift around the shape. */
          const a = random(0, 6.28), r = random(1.35, 2.6);
          tile.tx = Math.max(-1.7, Math.cos(a) * r); tile.ty = Math.sin(a) * r * 0.62; tile.tz = random(-1.6, 0.4);
          tile.light = random(0.25, 0.7); tile.size = random(0.4, 1);
        }
        tile.vx += random(-0.035, 0.035); tile.vy += random(-0.035, 0.035); tile.vz += random(0, 0.05);
      });
      if (still.matches || paused) { this.settle(); this.draw(); }
    }

    settle() {
      for (const t of this.tiles) { t.x = t.tx; t.y = t.ty; t.z = t.tz; t.vx = t.vy = t.vz = 0; t.wait = 0; }
    }

    step() {
      this.time += 1 / 60;
      const near = this.pointer.x > -999;
      const aimYaw = near ? (this.pointer.x / this.w - 0.5) * 0.7 : Math.sin(this.time * 0.45) * 0.38;
      const aimPitch = near ? (0.5 - this.pointer.y / this.h) * 0.4 : Math.sin(this.time * 0.3) * 0.1;
      this.yaw += (aimYaw - this.yaw) * 0.05; this.pitch += (aimPitch - this.pitch) * 0.05;
      const px = (this.pointer.x - this.cx) / this.scale, py = (this.pointer.y - this.cy) / this.scale;
      for (const t of this.tiles) {
        if (t.wait > 0) t.wait--;
        else {
          const pull = t.loose ? 0.004 : 0.03, sway = t.loose ? 0.12 : 0;
          t.vx += (t.tx + Math.sin(this.time * 0.5 + t.phase) * sway - t.x) * pull;
          t.vy += (t.ty + Math.cos(this.time * 0.4 + t.phase) * sway - t.y) * pull;
          t.vz += (t.tz - t.z) * pull;
        }
        const dx = t.x - px, dy = t.y - py, d = Math.hypot(dx, dy);
        if (d < 0.42 && d > 0.001) {
          const push = (0.42 - d) * 0.05;
          t.vx += (dx / d) * push; t.vy += (dy / d) * push; t.vz += push * 0.9;
        }
        t.vx *= 0.86; t.vy *= 0.86; t.vz *= 0.86;
        t.x += t.vx; t.y += t.vy; t.z += t.vz;
      }
    }

    draw() {
      if (!this.w) return;
      const { pen, scale, cx, cy } = this;
      const tilt = this.pitch - 0.22, cosY = Math.cos(this.yaw), sinY = Math.sin(this.yaw), cosP = Math.cos(tilt), sinP = Math.sin(tilt);
      const turn = (x, y, z) => {
        const x1 = x * cosY + z * sinY, z1 = z * cosY - x * sinY;
        return [x1, y * cosP + z1 * sinP, z1 * cosP - y * sinP];
      };
      const half = CELL * 0.385, quads = [];
      for (const t of this.tiles) {
        const [x, y, z] = turn(t.x, t.y, t.z);
        /* The further a tile is from home, the more it tumbles. */
        const away = t.loose ? 1 + this.time * 0.25 : Math.min(1.5, Math.hypot(t.x - t.tx, t.y - t.ty, t.z - t.tz) * 1.6);
        const a = t.yaw + t.spinA * away, b = t.pitch + t.spinB * away;
        const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), s = half * t.size;
        const u = turn(ca * s, 0, -sa * s), v = turn(sa * sb * s, cb * s, ca * sb * s);
        const nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0];
        const length = Math.hypot(nx, ny, nz) || 1, face = nz < 0 ? -1 : 1;
        const lit = Math.max(0, (face * (nx * -0.35 + ny * -0.55 + nz * 0.76)) / length);
        const shade = (0.22 + lit * 0.72) * t.light * (0.86 + z * 0.24);
        quads.push([z, x, y, u, v, Math.max(0, Math.min(23, Math.round(shade * 21)))]);
      }
      quads.sort((p, q) => p[0] - q[0]);
      pen.clearRect(0, 0, this.w, this.h);
      pen.lineJoin = "round"; pen.lineWidth = Math.max(1, scale * CELL * 0.16);
      for (const [z, x, y, u, v, tone] of quads) {
        pen.beginPath();
        for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          const f = (3.4 / Math.max(0.6, 3.4 - (z + u[2] * i + v[2] * j))) * scale;
          pen.lineTo(cx + (x + u[0] * i + v[0] * j) * f, cy + (y + u[1] * i + v[1] * j) * f);
        }
        pen.closePath();
        pen.fillStyle = pen.strokeStyle = ramp[tone];
        pen.fill(); pen.stroke();
      }
    }
  }

  /* ---------- One loop for everything, asleep when nothing is on screen ---------- */
  let frame = 0, last = 0, spare = 0;
  const running = () => !paused && !still.matches && swarms.some((s) => s.visible);
  function wake() { if (!frame && running()) { last = performance.now(); frame = requestAnimationFrame(tick); } }
  function tick(now) {
    frame = 0;
    spare = Math.min(8, spare + ((now - last) * 60) / 1000); last = now;
    const steps = Math.floor(spare); spare -= steps;
    if (steps) {
      for (const s of swarms) if (s.visible && s.w) { for (let i = 0; i < steps; i++) s.step(); s.draw(); }
      letters(steps);
    }
    if (running()) frame = requestAnimationFrame(tick);
  }

  /* ---------- Hero ---------- */
  const hero = new Swarm(document.getElementById("stack-swarm"), (w, h) => w < 768
    ? { cx: w / 2, cy: 205, scale: Math.min(w * 0.31, 135) }
    : { cx: w * 0.755, cy: h * 0.46, scale: Math.min(w * 0.165, h * 0.31) });
  const layers = document.querySelector(".layers"), layerText = document.getElementById("layer-text");
  const buttons = [...layers.querySelectorAll("[data-shape]")];
  let current = 0, chosen = false;
  function choose(index) {
    current = index;
    buttons.forEach((button, i) => button.setAttribute("aria-pressed", i === index));
    layerText.textContent = buttons[index].dataset.text;
    hero.form(buttons[index].dataset.shape);
  }
  buttons.forEach((button, i) => button.addEventListener("click", () => { chosen = true; choose(i); }));
  layers.hidden = false;
  choose(0);
  setInterval(() => {
    if (!chosen && hero.visible && !document.hidden && running()) choose((current + 1) % buttons.length);
  }, 5500);

  const motion = document.getElementById("motion");
  motion.hidden = still.matches;
  motion.addEventListener("click", () => {
    paused = !paused;
    motion.textContent = paused ? "Play motion" : "Pause motion";
    wake();
  });
  still.addEventListener("change", () => {
    motion.hidden = still.matches;
    if (still.matches) for (const s of swarms) { s.settle(); s.draw(); }
    wake();
  });

  /* ---------- Headline letters widen near the pointer ---------- */
  const heading = document.querySelector("h1"), glyphs = [];
  for (const line of heading.children) {
    const text = line.textContent;
    line.replaceChildren(...[...text].map((letter) => {
      const el = document.createElement("i");
      el.textContent = letter;
      if (letter === "o" && line === heading.lastElementChild) {
        el.className = "bot";
        el.innerHTML = '<svg viewBox="0 0 60 74"><path d="M30 14V5"/><circle cx="30" cy="5" r="5"/><rect x="2" y="14" width="56" height="58" rx="13"/><g><rect x="15" y="32" width="10" height="17" rx="4"/><rect x="35" y="32" width="10" height="17" rx="4"/></g></svg>';
      }
      glyphs.push({ el, width: 50, shown: 0 });
      return el;
    }));
  }
  function letters(steps) {
    if (!hero.visible) return;
    const boxes = hero.pointer.x > -999 ? glyphs.map(({ el }) => el.getBoundingClientRect()) : null;
    const origin = boxes && hero.canvas.getBoundingClientRect();
    const bot = heading.querySelector(".bot");
    if (bot) {
      const face = boxes && bot.getBoundingClientRect();
      const look = (from, to) => Math.max(-6, Math.min(6, (to - from) / 40)).toFixed(1);
      bot.style.setProperty("--look-x", face ? look(face.left + face.width / 2 - origin.left, hero.pointer.x) : 0);
      bot.style.setProperty("--look-y", face ? look(face.top + face.height / 2 - origin.top, hero.pointer.y) : 0);
    }
    glyphs.forEach((glyph, i) => {
      let aim = 85;
      if (boxes) {
        const box = boxes[i];
        const d = Math.hypot(box.left + box.width / 2 - origin.left - hero.pointer.x, box.top + box.height / 2 - origin.top - hero.pointer.y);
        aim += Math.max(0, 1 - d / 220) * 60;
      }
      glyph.width += (aim - glyph.width) * Math.min(1, 0.09 * steps);
      const width = Math.round(glyph.width);
      if (width !== glyph.shown) { glyph.shown = width; glyph.el.style.fontStretch = `${width}%`; }
    });
  }

  /* ---------- Robot beside the statement ---------- */
  const robot = new Swarm(document.getElementById("robot-swarm"), (w, h) => w < 768
    ? { cx: w / 2, cy: 215, scale: 150 }
    : { cx: w * 0.79, cy: h * 0.52, scale: Math.min(w * 0.18, h * 0.36) }, 1050);
  robot.form("robot");

  /* ---------- Contact: the tiles say hello when you arrive ---------- */
  const hello = new Swarm(document.getElementById("hello-swarm"), (w, h) => ({ cx: w / 2, cy: h * 0.3, scale: Math.min(w * 0.27, h * 0.36) }));
  hello.form("hello");
}
