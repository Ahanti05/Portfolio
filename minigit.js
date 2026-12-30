/* MiniGit: a small model of commits, branches and merges, drawn as coloured lines. */
(() => {
  const form = document.getElementById("minigit"), svg = form.querySelector("svg"), still = matchMedia("(prefers-reduced-motion: reduce)");
  const NS = "http://www.w3.org/2000/svg", STEP = 62, MAX = 8;
  const names = ["main", "feature"], colours = ["#176b1b", "#c2410c"], rows = [62, 142];
  let commits, tips, current;

  const add = (tag, attributes, text) => {
    const element = document.createElementNS(NS, tag);
    for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
    if (text) element.textContent = text;
    svg.append(element);
    return element;
  };
  const point = (i) => [38 + i * STEP, rows[commits[i].line]];

  function track(from, to, colour, late) {
    const [x1, y1] = point(from), [x2, y2] = point(to), drop = Math.min(Math.abs(y2 - y1), x2 - x1 - 16);
    const turn = late ? x2 - drop - 6 : x1 + 6;
    const d = y1 === y2 ? `M${x1} ${y1}H${x2}` : `M${x1} ${y1}H${turn}L${turn + drop} ${y2}H${x2}`;
    const path = add("path", { d, fill: "none", stroke: colour, "stroke-width": 8, "stroke-linejoin": "round", "stroke-linecap": "round" });
    if (to === commits.length - 1 && !still.matches) {
      const length = path.getTotalLength();
      path.animate([{ strokeDasharray: length, strokeDashoffset: length }, { strokeDasharray: length, strokeDashoffset: 0 }], { duration: 450, easing: "ease-out" });
    }
  }

  function draw() {
    svg.replaceChildren();
    commits.forEach(({ parents, line }, i) => parents.forEach((parent, n) => track(parent, i, colours[n ? commits[parent].line : line], n > 0)));
    commits.forEach(({ parents }, i) => {
      const [cx, cy] = point(i);
      add("circle", { cx, cy, r: parents.length > 1 ? 14 : 10, fill: "#fff", stroke: "#060d08", "stroke-width": 4 });
      if (parents.length > 1) add("circle", { cx, cy, r: 5, fill: "#060d08" });
    });
    const together = tips[0] === tips[1];
    tips.forEach((tip, line) => {
      if (tip === null || (together && line !== current)) return;
      const [x, y] = point(tip), text = `● ${names[current]}${together ? `, ${names[1 - current]}` : ""}`;
      add("text", { x: Math.max(x, together ? 62 : 38), y: commits[tip].line ? y + 36 : y - 24, "text-anchor": "middle", fill: colours[line], "font-weight": 700, "font-size": 17 }, line === current ? text : names[line]);
    });
    const full = commits.length >= MAX;
    form.querySelector("[value=commit]").disabled = full;
    form.querySelector("[value=branch]").textContent = tips[1] === null ? "New branch" : `Switch to ${names[1 - current]}`;
    form.querySelector("[value=merge]").disabled = full || !canMerge();
  }

  const above = (id, seen = new Set()) => {
    if (!seen.has(id)) { seen.add(id); commits[id].parents.forEach((parent) => above(parent, seen)); }
    return seen;
  };
  const canMerge = () => tips[1] !== null && !above(tips[current]).has(tips[1 - current]);

  function say(command, text) {
    const code = document.createElement("strong");
    code.textContent = command;
    form.querySelector("output").replaceChildren(code, document.createElement("br"), text);
  }

  function commit(parents) {
    commits.push({ parents, line: current });
    tips[current] = commits.length - 1;
  }

  const actions = {
    commit() {
      commit([tips[current]]);
      say('minigit commit -m "..."', `A new snapshot on ${names[current]}.${commits.length >= MAX ? " The map is full, so start again." : ""}`);
    },
    branch() {
      const first = tips[1] === null;
      if (first) tips[1] = tips[0];
      current = 1 - current;
      say(`minigit checkout ${first ? "-b " : ""}${names[current]}`, first ? "Same commit, new name. Only one tiny file was made." : `You are on ${names[current]} now.`);
    },
    merge() {
      const other = 1 - current, mine = tips[current], theirs = tips[other];
      if (above(theirs).has(mine)) {
        tips[current] = theirs;
        say(`minigit merge ${names[other]}`, "Nothing changed here since the split, so the branch just moves forward.");
      } else {
        commit([mine, theirs]);
        say(`minigit merge ${names[other]}`, "Both lines join. The new commit has two parents.");
      }
    },
    reset() {
      commits = [{ parents: [], line: 0 }, { parents: [0], line: 0 }];
      tips = [1, null];
      current = 0;
      say("minigit init", "Two commits so far. Now make a branch.");
    },
  };
  form.addEventListener("submit", (event) => { event.preventDefault(); });
  form.addEventListener("click", ({ target }) => {
    if (target.matches("button")) { actions[target.value](); draw(); }
  });
  actions.reset();
  draw();
})();
