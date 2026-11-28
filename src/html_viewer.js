/**
 * Generates a self-contained, zero-CDN interactive knowledge_graph.html viewer.
 * Clicking any file highlights all connected files and shows a 1-paragraph plain-English explanation
 * plus incoming/outgoing connections and public symbols in the right side panel.
 */
export function generateInteractiveHtml(graph) {
  const payload = JSON.stringify({
    rootName: graph.rootName,
    scannedAt: graph.scannedAt,
    stats: graph.stats,
    nodes: graph.nodes.map((n) => ({
      id: n.id,
      label: n.label,
      language: n.language,
      layer: n.layer,
      symbols: n.symbols,
      loc: n.loc,
      summary_en: n.summary_en,
    })),
    edges: graph.edges,
  }).replace(/</g, "\\u003c");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${graph.rootName} — VeloMap Knowledge Graph</title>
<style>
  :root {
    --bg: #0d1117;
    --panel: #161b22;
    --card: #1f2630;
    --border: #30363d;
    --text: #e6edf3;
    --muted: #8b949e;
    --accent: #58a6ff;
    --cyan: #39d0d8;
    --purple: #a371f7;
    --green: #3fb950;
    --amber: #d29922;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    background: var(--bg);
    color: var(--text);
    height: 100vh;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  header {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 16px;
    background: var(--panel);
    border-bottom: 1px solid var(--border);
  }
  .brand { font-weight: 700; font-size: 15px; color: var(--cyan); }
  .repo { font-weight: 600; font-size: 14px; }
  .pill {
    font-size: 11px;
    padding: 3px 8px;
    border-radius: 999px;
    background: var(--card);
    border: 1px solid var(--border);
    color: var(--muted);
  }
  input, select {
    background: var(--bg);
    color: var(--text);
    border: 1px solid var(--border);
    border-radius: 6px;
    padding: 6px 10px;
    font-size: 12px;
  }
  input { width: 240px; }
  .main {
    flex: 1;
    display: grid;
    grid-template-columns: 260px 1fr 380px;
    min-height: 0;
  }
  .left-tree, .right-inspector {
    background: var(--panel);
    overflow-y: auto;
    padding: 12px;
  }
  .left-tree { border-right: 1px solid var(--border); }
  .right-inspector { border-left: 1px solid var(--border); }
  .section-title {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--muted);
    margin: 10px 0 6px;
  }
  .tree-item {
    padding: 6px 8px;
    border-radius: 6px;
    cursor: pointer;
    font-size: 12px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 6px;
    margin-bottom: 2px;
  }
  .tree-item:hover { background: var(--card); }
  .tree-item.active { background: rgba(88, 166, 255, 0.18); border: 1px solid var(--accent); }
  .tree-path { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .layer-tag {
    font-size: 10px;
    padding: 1px 6px;
    border-radius: 4px;
    background: var(--bg);
    color: var(--cyan);
    flex-shrink: 0;
  }
  .canvas-wrap {
    position: relative;
    overflow: hidden;
    background: radial-gradient(circle at 50% 35%, #161d29 0%, #0d1117 75%);
  }
  svg { width: 100%; height: 100%; cursor: grab; }
  svg:active { cursor: grabbing; }
  .summary-box {
    background: linear-gradient(135deg, rgba(57,208,216,0.1), rgba(163,113,247,0.1));
    border: 1px solid rgba(88,166,255,0.35);
    border-radius: 10px;
    padding: 12px;
    font-size: 13px;
    line-height: 1.55;
    margin-bottom: 12px;
  }
  .rel-list { display: flex; flex-direction: column; gap: 4px; margin-bottom: 10px; }
  .rel-btn {
    text-align: left;
    background: var(--card);
    border: 1px solid var(--border);
    color: var(--text);
    border-radius: 6px;
    padding: 6px 9px;
    font-size: 12px;
    cursor: pointer;
  }
  .rel-btn:hover { border-color: var(--accent); }
  .sym-wrap { display: flex; flex-wrap: wrap; gap: 5px; }
  .sym-pill {
    font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
    font-size: 11px;
    padding: 3px 7px;
    border-radius: 5px;
    background: var(--card);
    border: 1px solid var(--border);
    color: var(--purple);
  }
  .hint { color: var(--muted); font-size: 12px; }
</style>
</head>
<body>
<header>
  <span class="brand">VeloMap (vmap)</span>
  <span class="repo" id="repoName"></span>
  <span class="pill" id="statsPill"></span>
  <input id="searchBox" type="text" placeholder="Search files or symbols..." />
  <select id="layerFilter">
    <option value="all">All Layers</option>
    <option value="entrypoint">Entrypoints</option>
    <option value="ui">UI</option>
    <option value="core">Core</option>
    <option value="platform">Platform</option>
    <option value="storage">Storage</option>
    <option value="test">Tests</option>
    <option value="config">Config</option>
    <option value="docs">Docs</option>
  </select>
</header>
<div class="main">
  <aside class="left-tree">
    <div class="section-title">Files</div>
    <div id="fileTree"></div>
  </aside>
  <section class="canvas-wrap">
    <svg id="graphSvg">
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="18" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#58a6ff" />
        </marker>
      </defs>
      <g id="viewport"></g>
    </svg>
  </section>
  <aside class="right-inspector" id="inspector">
    <div class="section-title">Plain-English Summary</div>
    <p class="hint">Click any file on the left or in the graph to see all its connections and a plain-English 1-paragraph explanation.</p>
  </aside>
</div>
<script>
const GRAPH = ${payload};
document.getElementById("repoName").textContent = GRAPH.rootName;
document.getElementById("statsPill").textContent = GRAPH.stats.totalFiles + " files • " + GRAPH.stats.totalEdges + " edges";

const LAYER_ORDER = ["entrypoint","ui","core","platform","api","storage","test","config","docs"];
const LAYER_COLORS = {
  entrypoint: "#39d0d8", ui: "#58a6ff", core: "#a371f7", platform: "#d29922",
  api: "#3fb950", storage: "#f778ba", test: "#7ee787", config: "#8b949e", docs: "#6e7681"
};

let selectedId = GRAPH.nodes[0]?.id || null;
let pan = { x: 40, y: 30, scale: 1 };

const incomingMap = new Map();
const outgoingMap = new Map();
for (const e of GRAPH.edges) {
  if (!outgoingMap.has(e.from)) outgoingMap.set(e.from, []);
  outgoingMap.get(e.from).push(e.to);
  if (!incomingMap.has(e.to)) incomingMap.set(e.to, []);
  incomingMap.get(e.to).push(e.from);
}

// Compute clean layered positions
const buckets = new Map();
for (const l of LAYER_ORDER) buckets.set(l, []);
for (const n of GRAPH.nodes) {
  (buckets.get(n.layer) || buckets.get("core")).push(n);
}
const posMap = new Map();
let colIdx = 0;
for (const l of LAYER_ORDER) {
  const list = buckets.get(l);
  if (!list.length) continue;
  list.forEach((n, i) => {
    const colOffset = Math.floor(i / 14) * 150;
    const row = i % 14;
    posMap.set(n.id, { x: colIdx * 210 + colOffset + 70, y: row * 52 + 45 });
  });
  colIdx += Math.max(1, Math.ceil(list.length / 14));
}

function getFilteredNodes() {
  const q = document.getElementById("searchBox").value.trim().toLowerCase();
  const lf = document.getElementById("layerFilter").value;
  return GRAPH.nodes.filter(n => {
    if (lf !== "all" && n.layer !== lf) return false;
    if (!q) return true;
    return n.id.toLowerCase().includes(q) || n.symbols.some(s => s.toLowerCase().includes(q));
  });
}

function selectFile(id) {
  selectedId = id;
  renderAll();
}

function renderTree(filtered) {
  const el = document.getElementById("fileTree");
  el.innerHTML = "";
  for (const n of filtered.slice(0, 250)) {
    const div = document.createElement("div");
    div.className = "tree-item" + (n.id === selectedId ? " active" : "");
    div.title = n.id;
    div.innerHTML = '<span class="tree-path">' + n.id + '</span><span class="layer-tag">' + n.layer + '</span>';
    div.onclick = () => selectFile(n.id);
    el.appendChild(div);
  }
}

function renderGraph(filtered) {
  const vp = document.getElementById("viewport");
  vp.setAttribute("transform", "translate(" + pan.x + "," + pan.y + ") scale(" + pan.scale + ")");
  vp.innerHTML = "";

  const visibleSet = new Set(filtered.map(n => n.id));
  const connected = new Set([selectedId]);
  for (const x of (incomingMap.get(selectedId) || [])) connected.add(x);
  for (const x of (outgoingMap.get(selectedId) || [])) connected.add(x);

  for (const e of GRAPH.edges) {
    if (!visibleSet.has(e.from) || !visibleSet.has(e.to)) continue;
    const p1 = posMap.get(e.from);
    const p2 = posMap.get(e.to);
    if (!p1 || !p2) continue;
    const isHot = e.from === selectedId || e.to === selectedId;
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", p1.x); line.setAttribute("y1", p1.y);
    line.setAttribute("x2", p2.x); line.setAttribute("y2", p2.y);
    line.setAttribute("stroke", isHot ? "#58a6ff" : "#30363d");
    line.setAttribute("stroke-width", isHot ? "2" : "1");
    line.setAttribute("stroke-opacity", isHot ? "0.95" : "0.28");
    if (isHot) line.setAttribute("marker-end", "url(#arrow)");
    vp.appendChild(line);
  }

  for (const n of filtered) {
    const p = posMap.get(n.id);
    if (!p) continue;
    const isSel = n.id === selectedId;
    const isConn = connected.has(n.id);
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.style.cursor = "pointer";
    g.setAttribute("opacity", selectedId && !isConn ? "0.25" : "1");
    g.onclick = () => selectFile(n.id);

    const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    c.setAttribute("cx", p.x); c.setAttribute("cy", p.y);
    c.setAttribute("r", isSel ? "11" : "7");
    c.setAttribute("fill", LAYER_COLORS[n.layer] || "#58a6ff");
    c.setAttribute("stroke", isSel ? "#ffffff" : "#0d1117");
    c.setAttribute("stroke-width", isSel ? "2.5" : "1.5");

    const t = document.createElementNS("http://www.w3.org/2000/svg", "text");
    t.setAttribute("x", p.x + 12); t.setAttribute("y", p.y + 4);
    t.setAttribute("fill", isSel ? "#ffffff" : "#c9d1d9");
    t.setAttribute("font-size", isSel ? "12" : "10.5");
    t.textContent = n.label;

    g.appendChild(c);
    g.appendChild(t);
    vp.appendChild(g);
  }
}

function renderInspector() {
  const el = document.getElementById("inspector");
  const node = GRAPH.nodes.find(n => n.id === selectedId);
  if (!node) return;
  const inc = incomingMap.get(node.id) || [];
  const out = outgoingMap.get(node.id) || [];

  el.innerHTML =
    '<div style="font-size:16px;font-weight:700;margin-bottom:4px;">' + node.label + '</div>' +
    '<div style="font-size:11px;color:var(--muted);margin-bottom:8px;word-break:break-all;">' + node.id + '</div>' +
    '<div style="display:flex;gap:6px;margin-bottom:12px;">' +
      '<span class="pill">' + node.language + '</span>' +
      '<span class="pill">' + node.layer + '</span>' +
      '<span class="pill">' + node.loc + ' lines</span>' +
    '</div>' +
    '<div class="section-title">What This File Does (Plain English)</div>' +
    '<div class="summary-box">' + node.summary_en + '</div>' +
    '<div class="section-title">Used By (' + inc.length + ')</div>' +
    '<div class="rel-list" id="incList"></div>' +
    '<div class="section-title">Depends On (' + out.length + ')</div>' +
    '<div class="rel-list" id="outList"></div>' +
    '<div class="section-title">Public Symbols (' + node.symbols.length + ')</div>' +
    '<div class="sym-wrap">' + (node.symbols.map(s => '<span class="sym-pill">' + s + '</span>').join("") || '<span class="hint">None</span>') + '</div>';

  const makeBtns = (containerId, ids) => {
    const box = document.getElementById(containerId);
    if (!ids.length) { box.innerHTML = '<span class="hint">None</span>'; return; }
    for (const id of ids) {
      const b = document.createElement("button");
      b.className = "rel-btn";
      b.textContent = id;
      b.onclick = () => selectFile(id);
      box.appendChild(b);
    }
  };
  makeBtns("incList", inc);
  makeBtns("outList", out);
}

function renderAll() {
  const filtered = getFilteredNodes();
  renderTree(filtered);
  renderGraph(filtered);
  renderInspector();
}

document.getElementById("searchBox").oninput = renderAll;
document.getElementById("layerFilter").onchange = renderAll;

// Pan & Zoom
const svg = document.getElementById("graphSvg");
let dragging = false, last = { x: 0, y: 0 };
svg.addEventListener("mousedown", e => { if (e.target === svg) { dragging = true; last = { x: e.clientX, y: e.clientY }; } });
window.addEventListener("mousemove", e => {
  if (!dragging) return;
  pan.x += e.clientX - last.x;
  pan.y += e.clientY - last.y;
  last = { x: e.clientX, y: e.clientY };
  document.getElementById("viewport").setAttribute("transform", "translate(" + pan.x + "," + pan.y + ") scale(" + pan.scale + ")");
});
window.addEventListener("mouseup", () => dragging = false);
svg.addEventListener("wheel", e => {
  e.preventDefault();
  pan.scale = Math.min(2.5, Math.max(0.35, pan.scale * (e.deltaY < 0 ? 1.1 : 0.9)));
  document.getElementById("viewport").setAttribute("transform", "translate(" + pan.x + "," + pan.y + ") scale(" + pan.scale + ")");
}, { passive: false });

renderAll();
</script>
</body>
</html>`;
}
