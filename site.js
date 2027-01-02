const $ = (selector, root = document) => root.querySelector(selector);
const calm = matchMedia("(prefers-reduced-motion: reduce)");

/* Protect the database: same map and rules as the game on my GitHub profile. */
const nodes = {
  internet: ["Internet", 8, 50],
  web: ["Website", 29, 16], vpn: ["VPN", 29, 50], mail: ["Mail", 29, 84],
  laptop: ["Laptop", 49, 69],
  app: ["App server", 69, 16], build: ["Build server", 69, 50], files: ["File server", 69, 84],
  db: ["Database", 91, 50],
};
const edges = [
  ["internet", "web"], ["internet", "vpn"], ["internet", "mail"], ["web", "app"], ["web", "build"],
  ["vpn", "build"], ["vpn", "laptop"], ["mail", "laptop"], ["laptop", "build"], ["laptop", "files"],
  ["app", "db"], ["build", "db"], ["files", "db"],
];
const board = $("#board"), statusText = $("#status"), narrow = matchMedia("(max-width: 48rem)");
let held, patched, over;

const lines = edges.map(() => {
  const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
  $("svg", board).append(line);
  return line;
});
const boxes = Object.fromEntries(Object.entries(nodes).map(([id, [label, x, y]]) => {
  const box = document.createElement("button");
  box.type = "button";
  box.style.cssText = `--x:${x}%;--y:${y}%`;
  box.append(label, document.createElement("small"));
  box.addEventListener("click", () => patch(id));
  board.append(box);
  return [id, box];
}));

function attackerMoves() {
  const distance = { db: 0 }, queue = ["db"];
  while (queue.length) {
    const node = queue.shift();
    for (const [from, to] of edges) {
      if (to === node && !(from in distance) && !patched.includes(from)) {
        distance[from] = distance[node] + 1;
        queue.push(from);
      }
    }
  }
  const moves = edges.filter(([from, to]) => held.includes(from) && !held.includes(to) && to in distance).map(([, to]) => to);
  const best = Math.min(...moves.map((to) => distance[to]));
  return moves.filter((to) => distance[to] === best);
}

function patch(id) {
  patched.push(id);
  const name = nodes[id][0], moves = attackerMoves();
  if (!moves.length) {
    over = true;
    statusText.textContent = `You patched ${name} and cut off every route. The database is safe!`;
  } else {
    const target = moves[Math.floor(Math.random() * moves.length)];
    held.push(target);
    over = target === "db";
    statusText.textContent = over
      ? `You patched ${name}, but the attacker reached the database. Hint: look for the servers every route passes through.`
      : `You patched ${name}. The attacker took ${nodes[target][0]}. Your move.`;
  }
  render();
  if (over) $("#reset").focus({ preventScroll: true });
}

function render() {
  for (const [id, box] of Object.entries(boxes)) {
    const isHeld = held.includes(id), isSafe = patched.includes(id);
    const state = id === "internet" ? "attacker" : isHeld ? "taken over" : isSafe ? "patched" : id === "db" ? "protect this" : "at risk";
    box.className = `node ${isHeld ? "held" : isSafe ? "safe" : id === "db" ? "goal" : ""} ${id === held.at(-1) ? "latest" : ""}`;
    box.disabled = over || isHeld || isSafe || id === "db";
    $("small", box).textContent = state;
  }
  edges.forEach(([from, to], i) => {
    const [, x1, y1] = nodes[from], [, x2, y2] = nodes[to];
    const points = narrow.matches ? [y1, x1, y2, x2] : [x1, y1, x2, y2];
    ["x1", "y1", "x2", "y2"].forEach((name, n) => lines[i].setAttribute(name, points[n]));
    const cut = patched.includes(from) || patched.includes(to);
    lines[i].setAttribute("class", cut ? "cut" : held.includes(from) ? "route" : "");
  });
}

function reset() {
  held = ["internet"]; patched = []; over = false;
  statusText.textContent = "Pick a server to patch. Then the attacker moves.";
  render();
}
$("#reset").addEventListener("click", reset);
narrow.addEventListener("change", render);
reset();
$(".game").hidden = false;

/* VulnPrio: 100 dots per ranking. */
const reveal = new IntersectionObserver((entries) => {
  for (const entry of entries) if (entry.isIntersecting) {
    entry.target.classList.add("seen");
    reveal.unobserve(entry.target);
  }
}, { threshold: 0.6 });
for (const row of document.querySelectorAll(".dots")) {
  const grid = document.createElement("div");
  grid.className = "grid";
  grid.setAttribute("aria-hidden", "true");
  for (let n = 0; n < 100; n++) {
    const dot = document.createElement("i");
    if (n < row.dataset.hits) { dot.className = "hit"; dot.style.setProperty("--n", n); }
    grid.append(dot);
  }
  row.append(grid);
  reveal.observe(row);
}

function show(form, level, number, text) {
  const output = $("output", form), strong = document.createElement("b");
  strong.textContent = number;
  output.className = level;
  output.replaceChildren(strong, text);
}
function live(id, update) {
  const form = document.getElementById(id);
  form.addEventListener("submit", (event) => event.preventDefault());
  form.addEventListener("input", () => update(form));
  update(form);
}

/* TalentAI: the same three people, re-ordered for each job. */
const talent = [
  { name: "Candidate A", fits: [94, 41, 38], why: ["Built a support assistant on an LLM API.", "Knows AI, but not images.", "Mostly works on the server side."] },
  { name: "Candidate B", fits: [37, 92, 29], why: ["Knows AI, but not language models.", "Trained a camera system to find cracks.", "No web projects."] },
  { name: "Candidate C", fits: [58, 24, 95], why: ["Has built chat screens, not the AI behind them.", "No image projects.", "Made live charts in React."] },
];
const ranking = $(".ranking");
const cards = talent.map(({ name }) => {
  const card = document.createElement("li"), title = document.createElement("strong"), score = document.createElement("b"), why = document.createElement("span");
  title.textContent = name;
  card.append(title, score, why);
  return { card, score, why };
});
live("talent", (form) => {
  const job = Number($(":checked", form).value);
  const before = cards.map(({ card }) => card.isConnected ? card.getBoundingClientRect().top : null);
  talent.forEach((person, i) => {
    cards[i].score.textContent = person.fits[job];
    cards[i].why.textContent = person.why[job];
    cards[i].card.style.setProperty("--fit", `${person.fits[job]}%`);
  });
  ranking.append(...talent.map((_, i) => i).sort((a, b) => talent[b].fits[job] - talent[a].fits[job]).map((i) => cards[i].card));
  if (!calm.matches) cards.forEach(({ card }, i) => {
    const moved = before[i] === null ? 0 : before[i] - card.getBoundingClientRect().top;
    if (moved) card.animate([{ transform: `translateY(${moved}px)` }, { transform: "none" }], { duration: 550, easing: "cubic-bezier(.2,.8,.2,1)" });
  });
});

/* NoticeCheck: which numbers in a forwarded message are not in the notice? */
const offer = "Join on 1 February 2027. The stipend is Rs 8,000 a month. Pay a training fee of Rs 5,000.";
const figures = (text) => text.replace(/(\d),(?=\d)/g, "$1").match(/\d+/g);
live("notice", (form) => {
  const message = $(":checked", form).value;
  const wrong = figures(message).filter((n) => !figures(offer).includes(n));
  const missing = figures(offer).filter((n) => !figures(message).includes(n));
  const notes = [wrong.length && `Not in the notice: ${wrong.join(", ")}`, missing.length && `Left out: ${missing.join(", ")}`].filter(Boolean);
  show(form, wrong.length ? "bad" : missing.length ? "mid" : "good", wrong.length || missing.length ? "Check" : "OK",
    notes.length ? `${notes.join(". ")}.` : "No number differs. That alone does not prove it is true.");
});

live("resume", (form) => {
  const boxes = [...form.querySelectorAll("input")];
  const missing = boxes.filter((box) => !box.checked).map((box) => box.parentElement.textContent.trim());
  const score = Math.round((1 - missing.length / boxes.length) * 100);
  show(form, score > 75 ? "good" : score > 45 ? "mid" : "bad", `${score}%`,
    missing.length ? `keyword match. Missing: ${missing.join(", ")}.` : "keyword match. Nothing missing.");
});

live("findit", (form) => {
  let score = ($("[type=range]", form).value / 100) * 0.6;
  for (const box of form.querySelectorAll(":checked")) score += Number(box.value);
  score = Math.round(score * 100) / 100;
  const [level, text] = score >= 0.7 ? ["good", "Likely match. Both people are notified."]
    : score >= 0.45 ? ["mid", "Possible match. It's shown, but nobody is notified."]
    : ["bad", "Not a match."];
  show(form, level, score.toFixed(2), text);
});

/* Crowd: dots change colour with the number of close neighbours. */
const canvas = $("#crowd canvas"), pen = canvas.getContext("2d"), field = { w: 560, h: 260 };
pen.scale(3, 3); // drawn at three times the size, so it stays sharp on large screens
let people = [], visible = false, frame;
function step() {
  pen.clearRect(0, 0, field.w, field.h);
  for (const p of people) {
    p.angle += (Math.random() - 0.5) * 0.3;
    p.x += Math.cos(p.angle) * 0.7 + (field.w / 2 - p.x) * 0.0012;
    p.y += Math.sin(p.angle) * 0.7 + (field.h / 2 - p.y) * 0.0012;
    if (p.x < 8 || p.x > field.w - 8 || p.y < 8 || p.y > field.h - 8) p.angle += Math.PI;
    p.x = Math.min(field.w - 8, Math.max(8, p.x));
    p.y = Math.min(field.h - 8, Math.max(8, p.y));
  }
  for (const p of people) {
    const near = people.filter((q) => Math.hypot(p.x - q.x, p.y - q.y) < 38).length;
    pen.fillStyle = near > 8 ? "#ff6b4a" : near > 4 ? "#ffe14a" : "#61f23c";
    pen.beginPath();
    pen.arc(p.x, p.y, 5, 0, Math.PI * 2);
    pen.fill();
  }
}
function loop() {
  step();
  if (visible && !calm.matches) frame = requestAnimationFrame(loop);
}
live("crowd", (form) => {
  const count = Number($("[type=range]", form).value);
  while (people.length < count) people.push({ x: Math.random() * field.w, y: Math.random() * field.h, angle: Math.random() * 6.3 });
  people.length = count;
  const [level, text] = count > 110 ? ["bad", "people. Alert: dangerous density."] : count > 65 ? ["mid", "people. Getting crowded."] : ["good", "people. Safe."];
  show(form, level, count, text);
  if (!visible || calm.matches) step();
});
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  cancelAnimationFrame(frame);
  if (visible) loop();
}).observe(canvas);

/* Mark the section you are reading in the top menu. */
const menu = [...document.querySelectorAll(".top nav a")];
const reading = new IntersectionObserver((entries) => {
  for (const { isIntersecting, target } of entries) {
    const link = menu.find((a) => a.hash === `#${target.id}`);
    if (isIntersecting) link.setAttribute("aria-current", "true"); else link.removeAttribute("aria-current");
  }
}, { rootMargin: "-50% 0px -50% 0px" });
for (const link of menu) reading.observe($(link.hash));
