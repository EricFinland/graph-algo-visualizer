# Graph Algorithm Visualizer

An interactive, browser-based visualizer for

- Breadth-First Search (BFS)
- Dijkstra's shortest-path algorithm

on a weighted directed graph that you build by clicking.

Everything is implemented in **vanilla JavaScript and SVG** — no
frameworks, bundlers, or external dependencies — so you can view the
entire implementation in a single file.

## Why this is technically interesting

This project showcases several skills that matter for frontend and
systems-oriented roles:

- **Algorithm implementation** – BFS and Dijkstra are implemented in a
  reusable `Graph` class (`src/main.js`), separate from rendering.
- **Stateful, interactive UI** – Mouse interactions (add node, add
  edge, drag to move) are coordinated with the underlying graph model
  and rendered with SVG.
- **Step-by-step visualization** – Each algorithm produces a sequence of
  "steps" (visit, relax, settle) that are replayed over time to animate
  the algorithm and log its progress.
- **Zero-build tooling** – The app is a static HTML/CSS/JS site. That
  keeps the environment simple and makes it easy to reason about how the
  browser is doing the work.

## Project structure

```text
graph-algo-visualizer/
├─ index.html       # Layout and controls
├─ style.css        # Styling using CSS grid + dark theme
└─ src/
   └─ main.js       # Graph model + algorithms + SVG rendering
```

## Running the visualizer

Because this is a static site, you can open it directly in your browser.
However, using a small local HTTP server avoids CORS issues and makes it
behave more like a deployed app.

### Option 1: Open the file directly

1. Navigate to this folder in your file explorer.
2. Double-click `index.html`.
3. Your default browser should open the visualizer.

### Option 2: Run a tiny local web server (recommended)

If you have Python installed (you likely do if you're using this
portfolio), you can serve the project on `http://localhost:8000`:

```bash
# From the graph-algo-visualizer folder
py -m http.server 8000
# or on macOS / Linux
python3 -m http.server 8000
```

Then navigate to:

- <http://localhost:8000/>

## How to use it

1. **Build a graph**
   - Choose **Add Node** mode and click in the canvas to create nodes.
   - Switch to **Add Edge** and click a source node, then a target node.
     - You'll be prompted for an edge weight (default is `1`).
   - Use **Move** to drag nodes around for clarity.

2. **Choose algorithm and parameters**
   - Select **BFS (unweighted)** or **Dijkstra (weighted)**.
   - Set the **Start node** and **Target node** from the dropdowns.
   - Optionally adjust the **Step delay (ms)** to slow down or speed up
     the animation.

3. **Run and inspect**
   - Click **Run** to animate all steps with the chosen delay.
   - Use **Step** to advance one algorithm step at a time.
   - The **Algorithm steps** panel logs each event:
     - BFS visits
     - Dijkstra node settlements
     - Dijkstra edge relaxations

On load, the app seeds a small demo graph so you can press **Run**
immediately to see Dijkstra in action.

## Testing the core graph logic

The core `Graph` class (add nodes/edges, BFS, Dijkstra) is written so it
can be exercised without the DOM:

```js
const g = new Graph();
const a = g.addNode(0, 0);
const b = g.addNode(1, 0);
const c = g.addNode(2, 0);

g.addEdge(a, b, 1);

g.addEdge(b, c, 2);

console.log(g.bfsSteps(a, c));
console.log(g.dijkstraSteps(a, c));
```

You can run this snippet directly from the browser console on the
visualizer page or by importing `Graph` into a separate test harness if
you want to wire it up to a formal JS test runner.

## Git: how to publish this to GitHub

A local Git repository has already been initialized for you.

After you create an empty GitHub repository (for example
`graph-algo-visualizer`), run the following from **this** folder:

```bash
# 1. Add the remote (replace <your-username> and repo name)
git remote add origin git@github.com:<your-username>/graph-algo-visualizer.git

# 2. Ensure main branch name
git branch -M main

# 3. Push your local history
git push -u origin main
```

This keeps all Git operations local until you're ready to publish.
