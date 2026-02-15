// Minimal graph model and algorithm visualizer.

class Graph {
  constructor() {
    /** @type {Map<string, {x:number,y:number}>} */
    this.nodes = new Map();
    /** @type {Map<string, Array<{to:string, weight:number}>>} */
    this.adj = new Map();
    this.nextId = 1;
  }

  addNode(x, y) {
    const id = String(this.nextId++);
    this.nodes.set(id, { x, y });
    if (!this.adj.has(id)) this.adj.set(id, []);
    return id;
  }

  addEdge(from, to, weight = 1) {
    if (!this.nodes.has(from) || !this.nodes.has(to)) return;
    if (!this.adj.has(from)) this.adj.set(from, []);
    this.adj.get(from).push({ to, weight });
  }

  bfsSteps(start, target) {
    /** @type {Array<any>} */
    const steps = [];
    const visited = new Set();
    const q = [start];
    visited.add(start);

    while (q.length) {
      const current = q.shift();
      steps.push({ type: "visit", node: current, frontier: Array.from(q) });
      if (current === target) break;
      for (const { to } of this.adj.get(current) ?? []) {
        if (!visited.has(to)) {
          visited.add(to);
          q.push(to);
        }
      }
    }
    return steps;
  }

  dijkstraSteps(start, target) {
    const dist = new Map();
    const prev = new Map();
    const unvisited = new Set(this.nodes.keys());
    for (const n of unvisited) dist.set(n, Infinity);
    dist.set(start, 0);

    /** @type {Array<any>} */
    const steps = [];

    const getClosest = () => {
      let best = null;
      let bestDist = Infinity;
      for (const n of unvisited) {
        const d = dist.get(n) ?? Infinity;
        if (d < bestDist) {
          bestDist = d;
          best = n;
        }
      }
      return best;
    };

    while (unvisited.size) {
      const u = getClosest();
      if (u == null || dist.get(u) === Infinity) break;
      unvisited.delete(u);
      steps.push({ type: "settle", node: u, dist: new Map(dist) });
      if (u === target) break;

      for (const { to, weight } of this.adj.get(u) ?? []) {
        if (!unvisited.has(to)) continue;
        const alt = (dist.get(u) ?? Infinity) + weight;
        if (alt < (dist.get(to) ?? Infinity)) {
          dist.set(to, alt);
          prev.set(to, u);
          steps.push({ type: "relax", from: u, to, dist: new Map(dist) });
        }
      }
    }

    return steps;
  }
}

// Rendering ---------------------------------------------------------------

const svg = document.getElementById("graph-canvas");
const modeButtons = {
  addNode: document.getElementById("mode-add-node"),
  addEdge: document.getElementById("mode-add-edge"),
  move: document.getElementById("mode-move"),
};
const runBtn = document.getElementById("run-btn");
const stepBtn = document.getElementById("step-btn");
const resetBtn = document.getElementById("reset-btn");
const algSelect = document.getElementById("algorithm-select");
const delayInput = document.getElementById("delay-input");
const startSelect = document.getElementById("start-node-select");
const targetSelect = document.getElementById("target-node-select");
const logList = document.getElementById("log-list");

const graph = new Graph();
let currentMode = "addNode";
let edgeStart = null;
let dragNode = null;
let dragOffset = { x: 0, y: 0 };
let steps = [];
let stepIndex = 0;
let timer = null;

function setMode(mode) {
  currentMode = mode;
  for (const [key, btn] of Object.entries(modeButtons)) {
    if (key === mode) btn.classList.add("primary");
    else btn.classList.remove("primary");
  }
}

for (const [mode, btn] of Object.entries(modeButtons)) {
  btn.addEventListener("click", () => setMode(mode));
}

function svgPoint(evt) {
  const rect = svg.getBoundingClientRect();
  return { x: evt.clientX - rect.left, y: evt.clientY - rect.top };
}

function refreshNodeSelects() {
  const selects = [startSelect, targetSelect];
  for (const s of selects) {
    s.innerHTML = "";
    for (const id of graph.nodes.keys()) {
      const opt = document.createElement("option");
      opt.value = id;
      opt.textContent = id;
      s.appendChild(opt);
    }
  }
}

function render() {
  svg.innerHTML = "";

  // Arrowhead marker
  const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
  const marker = document.createElementNS("http://www.w3.org/2000/svg", "marker");
  marker.setAttribute("id", "arrowhead");
  marker.setAttribute("viewBox", "0 0 10 10");
  marker.setAttribute("refX", "10");
  marker.setAttribute("refY", "5");
  marker.setAttribute("markerWidth", "6");
  marker.setAttribute("markerHeight", "6");
  marker.setAttribute("orient", "auto-start-reverse");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", "M 0 0 L 10 5 L 0 10 z");
  path.setAttribute("fill", "#e5e7eb");
  marker.appendChild(path);
  defs.appendChild(marker);
  svg.appendChild(defs);

  // Draw edges first
  for (const [from, edges] of graph.adj.entries()) {
    const fromPos = graph.nodes.get(from);
    if (!fromPos) continue;
    for (const { to, weight } of edges) {
      const toPos = graph.nodes.get(to);
      if (!toPos) continue;
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", String(fromPos.x));
      line.setAttribute("y1", String(fromPos.y));
      line.setAttribute("x2", String(toPos.x));
      line.setAttribute("y2", String(toPos.y));
      line.setAttribute("class", "edge");
      svg.appendChild(line);

      const midX = (fromPos.x + toPos.x) / 2;
      const midY = (fromPos.y + toPos.y) / 2;
      const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
      label.setAttribute("x", String(midX));
      label.setAttribute("y", String(midY - 6));
      label.setAttribute("class", "edge-weight");
      label.textContent = String(weight);
      svg.appendChild(label);
    }
  }

  // Draw nodes
  for (const [id, pos] of graph.nodes.entries()) {
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.dataset.id = id;

    const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    circle.setAttribute("cx", String(pos.x));
    circle.setAttribute("cy", String(pos.y));
    circle.setAttribute("r", "16");
    circle.setAttribute("class", "node");
    g.appendChild(circle);

    const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
    text.setAttribute("x", String(pos.x));
    text.setAttribute("y", String(pos.y));
    text.setAttribute("class", "node-label");
    text.textContent = id;
    g.appendChild(text);

    svg.appendChild(g);
  }
}

svg.addEventListener("mousedown", (evt) => {
  const pt = svgPoint(evt);
  const target = evt.target;
  if (!(target instanceof Element)) return;

  const nodeGroup = target.closest("g");
  const nodeId = nodeGroup?.dataset.id ?? null;

  if (currentMode === "addNode" && nodeId == null) {
    graph.addNode(pt.x, pt.y);
    refreshNodeSelects();
    render();
  } else if (currentMode === "addEdge" && nodeId) {
    if (!edgeStart) {
      edgeStart = nodeId;
    } else {
      if (edgeStart !== nodeId) {
        const weight = Number(prompt("Edge weight?", "1")) || 1;
        graph.addEdge(edgeStart, nodeId, weight);
        render();
      }
      edgeStart = null;
    }
  } else if (currentMode === "move" && nodeId) {
    dragNode = nodeId;
    const pos = graph.nodes.get(nodeId);
    if (!pos) return;
    dragOffset = { x: pt.x - pos.x, y: pt.y - pos.y };
  }
});

svg.addEventListener("mousemove", (evt) => {
  if (!dragNode) return;
  const pt = svgPoint(evt);
  const pos = graph.nodes.get(dragNode);
  if (!pos) return;
  pos.x = pt.x - dragOffset.x;
  pos.y = pt.y - dragOffset.y;
  render();
});

svg.addEventListener("mouseup", () => {
  dragNode = null;
});

function logStep(step) {
  const li = document.createElement("li");
  if (step.type === "visit") {
    li.textContent = `BFS: visit node ${step.node}, frontier=[${step.frontier.join(", ")}]`;
  } else if (step.type === "settle") {
    li.textContent = `Dijkstra: settle node ${step.node}, dist=${step.dist.get(step.node)}`;
  } else if (step.type === "relax") {
    li.textContent = `Dijkstra: relax edge ${step.from} → ${step.to}, newDist=${step.dist.get(
      step.to,
    )}`;
  }
  logList.appendChild(li);
  logList.scrollTop = logList.scrollHeight;
}

function clearLog() {
  logList.innerHTML = "";
}

function highlightStep(step) {
  const groups = svg.querySelectorAll("g");
  groups.forEach((g) => {
    const circle = g.querySelector("circle");
    if (circle) circle.setAttribute("class", "node");
  });

  if (step.type === "visit" || step.type === "settle") {
    const g = svg.querySelector(`g[data-id='${step.node}']`);
    const circle = g?.querySelector("circle");
    if (circle) circle.classList.add("visited");
  } else if (step.type === "relax") {
    const g = svg.querySelector(`g[data-id='${step.to}']`);
    const circle = g?.querySelector("circle");
    if (circle) circle.classList.add("frontier");
  }
}

function resetAnimation() {
  steps = [];
  stepIndex = 0;
  clearTimeout(timer);
  timer = null;
  clearLog();
  render();
}

function computeSteps() {
  const start = startSelect.value;
  const target = targetSelect.value || start;
  if (!start || !graph.nodes.has(start)) {
    alert("Please create nodes and select a valid start node.");
    return [];
  }
  if (!graph.nodes.size) return [];

  if (algSelect.value === "bfs") {
    return graph.bfsSteps(start, target);
  }
  return graph.dijkstraSteps(start, target);
}

function runStep() {
  if (stepIndex >= steps.length) return;
  const step = steps[stepIndex++];
  highlightStep(step);
  logStep(step);
}

runBtn.addEventListener("click", () => {
  resetAnimation();
  steps = computeSteps();
  if (!steps.length) return;

  const delay = Number(delayInput.value) || 0;
  function tick() {
    if (stepIndex >= steps.length) return;
    runStep();
    if (stepIndex < steps.length) {
      timer = setTimeout(tick, delay);
    }
  }
  tick();
});

stepBtn.addEventListener("click", () => {
  if (!steps.length || stepIndex >= steps.length) {
    steps = computeSteps();
    stepIndex = 0;
    clearLog();
  }
  runStep();
});

resetBtn.addEventListener("click", () => {
  resetAnimation();
});

// Seed with a small demo graph for instant feedback
(function seedDemo() {
  const width = svg.clientWidth || 600;
  const height = svg.clientHeight || 400;

  const a = graph.addNode(width * 0.2, height * 0.5);
  const b = graph.addNode(width * 0.5, height * 0.2);
  const c = graph.addNode(width * 0.5, height * 0.8);
  const d = graph.addNode(width * 0.8, height * 0.5);

  graph.addEdge(a, b, 1);
  graph.addEdge(a, c, 4);
  graph.addEdge(b, c, 2);
  graph.addEdge(b, d, 6);
  graph.addEdge(c, d, 1);

  refreshNodeSelects();
  startSelect.value = a;
  targetSelect.value = d;
  render();
})();
