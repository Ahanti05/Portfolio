/* RepoCity: a small city made from the real history of the express repo.
   Each row is one file: its size at 12 moments (tenths of a KB, 0 = not there yet) and how often it changed (0 to 100). */
const cityDates = ["2009-06","2009-12","2010-03","2010-07","2010-08","2011-03","2011-05","2011-11","2012-05","2014-01","2014-08","2026-12"];
const cityCounts = [7,43,87,48,104,189,206,208,210,200,209,223];
const cityFiles = [
  [[0,35,46,31,31,34,39,49,57,42,39,99],100],
  [[0,0,0,6,7,7,11,12,11,14,23,27],91],
  [[0,1,33,108,124,172,249,279,325,412,660,1187],79],
  [[0,1,3,0,0,9,13,13,13,15,17,16],74],
  [[0,0,0,0,0,92,101,137,149,183,224,254],62],
  [[0,0,0,0,0,71,71,90,87,116,104,151],62],
  [[0,0,0,0,0,27,24,18,56,64,58,52],53],
  [[0,0,1,1,1,1,1,1,2,2,1,3],47],
  [[0,0,0,0,0,0,0,124,119,119,121,140],44],
  [[0,0,0,0,0,67,106,17,16,18,18,36],44],
  [[0,0,0,0,0,0,0,24,121,136,210,296],41],
  [[0,0,0,0,0,0,0,50,69,89,125,157],41],
  [[0,0,0,0,0,0,0,16,40,47,48,49],35],
  [[0,0,0,0,0,0,0,35,65,65,43,62],32],
  [[0,0,0,0,0,0,0,0,13,33,115,172],29],
  [[0,0,0,0,0,0,0,26,22,43,43,79],29],
  [[0,0,0,0,0,0,0,0,0,68,91,109],26],
  [[0,0,0,0,0,0,0,75,69,60,63,98],26],
  [[0,0,0,0,0,0,0,0,55,69,18,37],26],
  [[0,0,0,0,0,0,0,0,17,17,25,28],26],
  [[0,0,0,0,0,0,0,7,18,16,15,24],26],
  [[0,0,0,0,0,0,0,38,41,48,78,169],24],
  [[0,0,0,0,0,0,0,0,24,23,70,76],24],
  [[0,0,0,0,0,0,0,0,26,33,47,60],24],
  [[0,0,0,0,0,0,0,10,13,17,20,30],24],
  [[0,0,0,0,0,0,0,0,16,14,21,26],24],
  [[0,0,0,0,0,0,0,0,21,21,23,23],24],
  [[0,0,0,0,0,9,8,10,8,8,9,12],24],
  [[0,0,0,0,0,0,0,0,13,13,67,141],21],
  [[0,0,0,0,0,0,0,0,9,25,25,44],21],
  [[0,0,0,0,0,0,0,0,30,29,30,31],21],
  [[0,0,0,0,0,0,0,13,13,11,19,31],21],
  [[0,0,0,0,0,0,0,0,24,28,26,26],21],
  [[0,0,0,0,0,0,0,0,11,11,12,13],21],
  [[0,0,0,0,0,0,0,0,0,11,11,13],21],
  [[0,0,0,0,0,0,0,0,6,9,10,10],21],
  [[0,0,0,0,0,0,0,0,0,31,29,131],18],
  [[0,0,0,0,0,0,0,0,13,13,30,38],18],
  [[0,0,0,0,0,0,0,0,0,7,30,36],18],
  [[0,0,0,0,0,0,0,0,29,29,28,33],18],
  [[0,0,0,0,0,0,0,0,24,10,25,32],18],
  [[0,0,0,0,0,0,0,0,9,8,8,32],18],
  [[0,0,0,0,0,0,0,0,29,32,29,30],18],
  [[0,0,0,0,0,0,0,0,25,23,23,30],18],
  [[0,0,0,0,0,0,0,0,10,8,18,29],18],
  [[0,0,0,0,0,0,0,0,21,21,21,22],18],
  [[0,0,0,0,0,0,0,0,8,7,18,20],18],
  [[0,0,0,0,0,0,0,0,8,8,14,15],18],
  [[0,0,0,0,0,0,0,0,9,9,8,13],18],
];

(() => {
  const form = document.getElementById("repocity"), view = form.querySelector("canvas"), slider = form.querySelector("[type=range]"), play = form.querySelector("button");
  const ctx = view.getContext("2d"), SHARP = 3, still = matchMedia("(prefers-reduced-motion: reduce)");
  const side = 7, last = cityDates.length - 1;
  // The biggest files stand at the back, so they do not hide the small ones.
  const order = cityFiles.map((_, i) => i).sort((a, b) => cityFiles[b][0][last] - cityFiles[a][0][last]);
  const spots = Array.from({ length: side * side }, (_, i) => [i % side, Math.floor(i / side)]).sort((a, b) => a[0] + a[1] - b[0] - b[1] || a[0] - b[0]);
  const towers = order.map((file, i) => ({ x: spots[i][0], y: spots[i][1], sizes: cityFiles[file][0], heat: cityFiles[file][1] / 100, now: 0, flash: 0, seed: file }));
  const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(" ")})`;
  const tall = (size) => (size ? 7 + 17 * Math.log2(1 + size / 9) : 0);
  let timer, frame, seen = false;

  function shape(points, fill) {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function draw() {
    frame = 0;
    let moving = false;
    const w = view.width / SHARP, h = view.height / SHARP, tw = 36, th = 18, ox = w / 2, oy = h - side * th * 2 - 14;
    ctx.setTransform(SHARP, 0, 0, SHARP, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const at = (x, y) => [ox + (x - y) * tw, oy + (x + y) * th];
    shape([at(-.25, -.25), at(side + .1, -.25), at(side + .1, side + .1), at(-.25, side + .1)], "#0b3a1b");
    for (const t of towers) {
      const goal = tall(t.sizes[slider.value]);
      t.now += (goal - t.now) * (still.matches ? 1 : 0.12);
      t.flash *= still.matches ? 0 : 0.95;
      if (Math.abs(goal - t.now) > 0.3 || t.flash > 0.02) moving = true;
      const g = 0.1, [ax, ay] = at(t.x + g, t.y + g), [bx, by] = at(t.x + 1 - g, t.y + g), [cx, cy] = at(t.x + 1 - g, t.y + 1 - g), [dx, dy] = at(t.x + g, t.y + 1 - g), z = t.now;
      if (z < 1) { shape([[ax, ay], [bx, by], [cx, cy], [dx, dy]], "#0f4a23"); continue; }
      const glow = Math.min(1, t.heat ** 1.2 + t.flash * 0.7);
      shape([[dx, dy], [cx, cy], [cx, cy - z], [dx, dy - z]], mix([14, 62, 30], [58, 150, 34], glow));
      shape([[cx, cy], [bx, by], [bx, by - z], [cx, cy - z]], mix([9, 42, 21], [38, 104, 26], glow));
      shape([[ax, ay - z], [bx, by - z], [cx, cy - z], [dx, dy - z]], mix([44, 120, 58], [186, 255, 120], glow));
      for (let row = 0; row * 11 + 12 < z; row++) for (let col = 0; col < 3; col++) for (const right of [0, 1]) {
        if ((t.seed * 7 + row * 13 + col * 5 + right * 3) % 5 < 2) continue;
        const f = (col + .28) / 3, e = f + .15, y0 = row * 11 + 6;
        const p = (k) => (right ? [cx + (bx - cx) * k, cy + (by - cy) * k] : [dx + (cx - dx) * k, dy + (cy - dy) * k]);
        const [x1, y1] = p(f), [x2, y2] = p(e);
        shape([[x1, y1 - y0], [x2, y2 - y0], [x2, y2 - y0 - 5], [x1, y1 - y0 - 5]], right ? "#ffe14a99" : "#ffe14ad9");
      }
    }
    if (moving && seen) frame = requestAnimationFrame(draw);
  }

  let before = 0;
  function update() {
    const step = Number(slider.value);
    towers.forEach((t) => { if (step > before && t.sizes[step] !== t.sizes[step - 1]) t.flash = 1; });
    before = step;
    const when = new Date(`${cityDates[step]}-15`).toLocaleDateString("en", { month: "long", year: "numeric" });
    slider.setAttribute("aria-valuetext", when);
    show(form, "good", cityCounts[step], `files in express, ${when}`);
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function stop() { clearInterval(timer); timer = 0; play.textContent = "Play the history"; }
  function start() {
    slider.value = 0;
    update();
    play.textContent = "Pause";
    timer = setInterval(() => { slider.value = Number(slider.value) + 1; update(); if (Number(slider.value) >= last) stop(); }, 620);
  }
  form.addEventListener("submit", (event) => event.preventDefault());
  slider.addEventListener("input", () => { stop(); update(); });
  play.addEventListener("click", () => (timer ? stop() : start()));
  let first = true;
  new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    if (!seen) return;
    if (first && !still.matches) start(); else if (!frame) frame = requestAnimationFrame(draw);
    first = false;
  }, { threshold: 0.5 }).observe(view);
  slider.value = last;
  update();
})();
