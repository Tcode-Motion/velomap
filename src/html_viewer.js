/**
 * Generates a self-contained, zero-CDN interactive knowledge_graph.html viewer
 * inspired by Neo4j, Graphify, and Obsidian Graph View:
 * - Force-directed layout with collision avoidance & layer cluster centroids
 * - Soft translucent cluster halos with layer titles
 * - Curved Bezier edges with directional arrows & relationship pills on focus
 * - 2D label collision culling with dark pill backdrops
 * - Smooth camera auto-fit on node selection & interactive filter legend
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
    --bg: #070b14;
    --panel: rgba(13, 19, 33, 0.94);
    --card: rgba(24, 34, 54, 0.84);
    --border: rgba(100, 134, 198, 0.22);
    --text: #eef3ff;
    --muted: #8fa3c7;
    --cyan: #22d3ee;
    --purple: #a78bfa;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif;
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
    flex-wrap: wrap;
    gap: 10px;
    padding: 10px 16px;
    background: var(--panel);
    border-bottom: 1px solid var(--border);
    z-index: 10;
  }
  .brand {
    font-weight: 800;
    font-size: 15px;
    background: linear-gradient(90deg, var(--cyan), var(--purple));
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }
  .repo { font-weight: 600; font-size: 14px; }
  .pill {
    font-size: 11px;
    padding: 3px 9px;
    border-radius: 999px;
    background: var(--card);
    border: 1px solid var(--border);
    color: var(--muted);
  }
  .search-wrap {
    position: relative;
    display: flex;
    align-items: center;
    flex: 1;
    min-width: 220px;
    max-width: 360px;
  }
  .search-wrap input {
    width: 100%;
    background: rgba(7, 11, 20, 0.88);
    color: var(--text);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 7px 30px 7px 12px;
    font-size: 12.5px;
    outline: none;
  }
  .search-wrap input:focus { border-color: var(--cyan); }
  .clear-search {
    position: absolute;
    right: 8px;
    background: none;
    border: none;
    color: var(--muted);
    cursor: pointer;
    font-size: 13px;
    display: none;
  }
  select, .btn {
    background: var(--card);
    color: var(--text);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 6px 10px;
    font-size: 12px;
    cursor: pointer;
  }
  .btn:hover, select:hover { border-color: var(--cyan); }
  .btn.active {
    background: rgba(34, 211, 238, 0.16);
    border-color: var(--cyan);
    color: var(--cyan);
    font-weight: 600;
  }
  .main {
    flex: 1;
    display: grid;
    grid-template-columns: 255px 1fr 380px;
    min-height: 0;
  }
  .left-tree, .right-inspector {
    background: var(--panel);
    overflow-y: auto;
    padding: 14px;
  }
  .left-tree { border-right: 1px solid var(--border); }
  .right-inspector { border-left: 1px solid var(--border); }
  .section-title {
    font-size: 10.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--muted);
    margin: 12px 0 6px;
  }
  .tree-item {
    padding: 6px 8px;
    border-radius: 7px;
    cursor: pointer;
    font-size: 12px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    margin-bottom: 2px;
    border: 1px solid transparent;
  }
  .tree-item:hover { background: var(--card); }
  .tree-item.active {
    background: rgba(56, 189, 248, 0.16);
    border-color: rgba(56, 189, 248, 0.55);
  }
  .tree-path { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .layer-tag {
    font-size: 10px;
    padding: 2px 6px;
    border-radius: 5px;
    background: rgba(7, 11, 20, 0.7);
    color: var(--cyan);
    flex-shrink: 0;
  }
  .canvas-wrap {
    position: relative;
    overflow: hidden;
    background: radial-gradient(circle at 50% 50%, #0f172a 0%, #070b14 80%);
  }
  canvas { width: 100%; height: 100%; display: block; cursor: grab; }
  canvas:active { cursor: grabbing; }
  .hud-controls {
    position: absolute;
    bottom: 14px;
    left: 14px;
    display: flex;
    gap: 6px;
    z-index: 5;
  }
  .hud-legend {
    position: absolute;
    bottom: 14px;
    right: 14px;
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 6px 8px;
    font-size: 11px;
    display: flex;
    gap: 5px;
    flex-wrap: wrap;
    max-width: 520px;
    z-index: 5;
  }
  .legend-pill {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 3px 8px;
    border-radius: 999px;
    background: rgba(25, 35, 56, 0.7);
    border: 1px solid transparent;
    color: var(--text);
    cursor: pointer;
    font-size: 11px;
  }
  .legend-pill:hover { border-color: var(--cyan); }
  .legend-pill.muted { opacity: 0.35; }
  .dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; }
  .summary-box {
    background: linear-gradient(135deg, rgba(34, 211, 238, 0.12), rgba(167, 139, 250, 0.12));
    border: 1px solid rgba(56, 189, 248, 0.4);
    border-radius: 12px;
    padding: 14px;
    font-size: 13.5px;
    line-height: 1.65;
    color: #f3f7ff;
    margin-bottom: 14px;
  }
  .rel-list { display: flex; flex-direction: column; gap: 5px; margin-bottom: 12px; }
  .rel-btn {
    text-align: left;
    background: var(--card);
    border: 1px solid var(--border);
    color: var(--text);
    border-radius: 8px;
    padding: 7px 10px;
    font-size: 12px;
    cursor: pointer;
  }
  .rel-btn:hover { border-color: var(--cyan); }
  .sym-wrap { display: flex; flex-wrap: wrap; gap: 6px; }
  .sym-pill {
    font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
    font-size: 11px;
    padding: 4px 8px;
    border-radius: 6px;
    background: var(--card);
    border: 1px solid var(--border);
    color: var(--purple);
    cursor: pointer;
  }
  .hint { color: var(--muted); font-size: 12px; }
</style>
</head>
<body>
<header>
  <span class="brand">VeloMap (vmap)</span>
  <span class="repo" id="repoName"></span>
  <span class="pill" id="statsPill"></span>
  <div class="search-wrap">
    <input id="searchBox" type="text" placeholder="Search file, function, symbol, or topic..." />
    <button id="clearSearch" class="clear-search" title="Clear search">✕</button>
  </div>
  <select id="langFilter"><option value="all">All Languages</option></select>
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
  <button id="codeOnlyBtn" class="btn active" title="Hide unconnected Docs/Config for a clean code architecture view">Code Focus</button>
  <button id="physicsBtn" class="btn active">⚡ Physics</button>
  <button id="fitBtn" class="btn">⌖ Fit Graph</button>
</header>
<div class="main">
  <aside class="left-tree">
    <div class="section-title" id="treeTitle">Files</div>
    <div id="fileTree"></div>
  </aside>
  <section class="canvas-wrap" id="canvasWrap">
    <canvas id="graphCanvas"></canvas>
    <div class="hud-controls">
      <button class="btn" id="zoomInBtn">＋</button>
      <button class="btn" id="zoomOutBtn">－</button>
      <button class="btn" id="overviewBtn">Show All</button>
    </div>
    <div class="hud-legend" id="legendBar"></div>
  </section>
  <aside class="right-inspector" id="inspector"></aside>
</div>
<script>
const GRAPH = ${payload};
document.getElementById("repoName").textContent = GRAPH.rootName;
document.getElementById("statsPill").textContent = GRAPH.stats.totalFiles + " files • " + GRAPH.stats.totalEdges + " edges";

const LAYER_META = {
  entrypoint: { label: "Entry", color: "#22d3ee", cx: 0, cy: 0 },
  ui:         { label: "UI", color: "#38bdf8", cx: -260, cy: -180 },
  core:       { label: "Core", color: "#a78bfa", cx: 240, cy: -80 },
  platform:   { label: "Platform", color: "#fbbf24", cx: -240, cy: 200 },
  api:        { label: "API", color: "#34d399", cx: 260, cy: 160 },
  storage:    { label: "Storage", color: "#f472b6", cx: 40, cy: 260 },
  test:       { label: "Test", color: "#4ade80", cx: 280, cy: 210 },
  config:     { label: "Config", color: "#94a3b8", cx: -420, cy: 20 },
  docs:       { label: "Docs", color: "#64748b", cx: 440, cy: -220 }
};

const langSelect = document.getElementById("langFilter");
Object.keys(GRAPH.stats.languages || {}).sort().forEach(l => {
  const opt = document.createElement("option");
  opt.value = l;
  opt.textContent = l + " (" + GRAPH.stats.languages[l] + ")";
  langSelect.appendChild(opt);
});

const incomingMap = new Map();
const outgoingMap = new Map();
for (const e of GRAPH.edges) {
  if (!outgoingMap.has(e.from)) outgoingMap.set(e.from, []);
  outgoingMap.get(e.from).push(e.to);
  if (!incomingMap.has(e.to)) incomingMap.set(e.to, []);
  incomingMap.get(e.to).push(e.from);
}

const simNodes = GRAPH.nodes.map((n, i) => {
  const deg = (incomingMap.get(n.id)?.length || 0) + (outgoingMap.get(n.id)?.length || 0);
  const meta = LAYER_META[n.layer] || LAYER_META.core;
  const ang = i * 2.39996;
  const spread = 55 + (i % 8) * 24;
  return {
    ...n,
    deg,
    radius: Math.min(20, 5 + Math.sqrt(deg) * 3.1 + (n.layer === "entrypoint" ? 4 : 0)),
    x: meta.cx + Math.cos(ang) * spread,
    y: meta.cy + Math.sin(ang) * spread,
    vx: 0,
    vy: 0
  };
});
const simMap = new Map(simNodes.map(n => [n.id, n]));
const simEdges = GRAPH.edges
  .map((e, idx) => ({ a: simMap.get(e.from), b: simMap.get(e.to), type: e.type, curve: (idx % 2 === 0 ? 1 : -1) * 0.16 }))
  .filter(e => e.a && e.b);

let selectedId = null;
let hoveredId = null;
let physicsActive = true;
let codeFocus = true;
const hiddenLayers = new Set();
let cam = { x: 0, y: 0, zoom: 0.72 };
let targetCam = null;
let draggedNode = null;
let panDrag = false;
let dragMoved = false;
let lastMouse = { x: 0, y: 0 };

function stepPhysics(alpha = 0.85) {
  const kRepel = 5600;
  for (let i = 0; i < simNodes.length; i++) {
    const a = simNodes[i];
    const meta = LAYER_META[a.layer] || LAYER_META.core;
    // Pull toward layer cluster centroid + gentle center gravity for hubs
    const cPull = a.deg >= 5 ? 0.028 : 0.022;
    a.vx += (meta.cx - a.x) * cPull * alpha;
    a.vy += (meta.cy - a.y) * cPull * alpha;

    for (let j = i + 1; j < simNodes.length; j++) {
      const b = simNodes[j];
      let dx = a.x - b.x;
      let dy = a.y - b.y;
      let d2 = dx * dx + dy * dy + 9;
      if (d2 > 260000) continue;
      const dist = Math.sqrt(d2);

      // Repulsion + hard collision push so nodes never overlap
      let f = (kRepel / d2) * alpha;
      const minDist = a.radius + b.radius + 26;
      if (dist < minDist) {
        f += (minDist - dist) * 0.45 * alpha;
      }
      const fx = (dx / dist) * f;
      const fy = (dy / dist) * f;
      a.vx += fx; a.vy += fy;
      b.vx -= fx; b.vy -= fy;
    }
  }

  for (const e of simEdges) {
    const dx = e.b.x - e.a.x;
    const dy = e.b.y - e.a.y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    const ideal = 115 + (e.a.deg + e.b.deg) * 3.5;
    const f = (dist - ideal) * 0.025 * alpha;
    const fx = (dx / dist) * f;
    const fy = (dy / dist) * f;
    e.a.vx += fx; e.a.vy += fy;
    e.b.vx -= fx; e.b.vy -= fy;
  }

  for (const n of simNodes) {
    if (n === draggedNode) continue;
    n.vx *= 0.80;
    n.vy *= 0.80;
    n.x += Math.max(-16, Math.min(16, n.vx));
    n.y += Math.max(-16, Math.min(16, n.vy));
  }
}

for (let t = 0; t < 180; t++) stepPhysics(1 - t / 210);

function getFilteredSet() {
  const q = document.getElementById("searchBox").value.trim().toLowerCase();
  const lf = document.getElementById("layerFilter").value;
  const lg = document.getElementById("langFilter").value;
  const set = new Set();
  for (const n of simNodes) {
    if (hiddenLayers.has(n.layer)) continue;
    if (codeFocus && !q && lf === "all" && (n.layer === "docs" || n.layer === "config") && n.deg === 0) continue;
    if (lf !== "all" && n.layer !== lf) continue;
    if (lg !== "all" && n.language !== lg) continue;
    if (q) {
      const hit = n.id.toLowerCase().includes(q)
        || n.label.toLowerCase().includes(q)
        || n.language.toLowerCase().includes(q)
        || n.layer.toLowerCase().includes(q)
        || n.summary_en.toLowerCase().includes(q)
        || n.symbols.some(s => s.toLowerCase().includes(q));
      if (!hit) continue;
    }
    set.add(n.id);
  }
  return set;
}

function fitToNodes(nodeIds) {
  const wrap = document.getElementById("canvasWrap");
  const w = wrap.clientWidth || 800, h = wrap.clientHeight || 600;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const id of nodeIds) {
    const n = simMap.get(id);
    if (!n) continue;
    minX = Math.min(minX, n.x); maxX = Math.max(maxX, n.x);
    minY = Math.min(minY, n.y); maxY = Math.max(maxY, n.y);
  }
  if (!isFinite(minX)) return;
  const bw = Math.max(180, maxX - minX + 160);
  const bh = Math.max(180, maxY - minY + 160);
  targetCam = {
    x: (minX + maxX) / 2,
    y: (minY + maxY) / 2,
    zoom: Math.min(1.65, Math.max(0.32, Math.min(w / bw, h / bh) * 0.88))
  };
}

function selectFile(id) {
  selectedId = id;
  if (id) {
    const ego = new Set([id, ...(incomingMap.get(id) || []), ...(outgoingMap.get(id) || [])]);
    fitToNodes(ego);
  } else {
    fitToNodes(getFilteredSet());
  }
  renderTree();
  renderInspector();
}

function renderLegend() {
  const bar = document.getElementById("legendBar");
  bar.innerHTML = "";
  for (const [key, meta] of Object.entries(LAYER_META)) {
    if (key === "api" && !simNodes.some(n => n.layer === "api")) continue;
    const pill = document.createElement("button");
    pill.className = "legend-pill" + (hiddenLayers.has(key) ? " muted" : "");
    pill.innerHTML = '<i class="dot" style="background:' + meta.color + '"></i>' + meta.label;
    pill.onclick = () => {
      if (hiddenLayers.has(key)) hiddenLayers.delete(key);
      else hiddenLayers.add(key);
      renderLegend();
      renderTree();
    };
    bar.appendChild(pill);
  }
}

function renderTree() {
  const visible = getFilteredSet();
  document.getElementById("treeTitle").textContent = "Files (" + visible.size + " / " + simNodes.length + ")";
  const el = document.getElementById("fileTree");
  el.innerHTML = "";
  let count = 0;
  for (const n of simNodes) {
    if (!visible.has(n.id)) continue;
    if (++count > 300) break;
    const div = document.createElement("div");
    div.className = "tree-item" + (n.id === selectedId ? " active" : "");
    div.title = n.id;
    div.innerHTML = '<span class="tree-path">' + n.id + '</span><span class="layer-tag">' + n.layer + '</span>';
    div.onclick = () => selectFile(n.id);
    el.appendChild(div);
  }
}

function renderInspector() {
  const el = document.getElementById("inspector");
  if (!selectedId) {
    const hubs = [...simNodes].sort((a, b) => b.deg - a.deg).slice(0, 8);
    el.innerHTML =
      '<div style="font-size:17px;font-weight:700;margin-bottom:4px;">' + GRAPH.rootName + ' — Network</div>' +
      '<div class="summary-box">Showing clustered modules for <strong>' + GRAPH.rootName + '</strong>. Each colored cluster groups files by architectural layer (Entry, UI, Core, Platform, Storage, Tests). Click any node to focus its connections, or click empty space to reset.</div>' +
      '<div class="section-title">Core Hub Files ("God Nodes")</div>' +
      '<div class="rel-list" id="hubList"></div>';
    const box = document.getElementById("hubList");
    for (const h of hubs) {
      const b = document.createElement("button");
      b.className = "rel-btn";
      b.textContent = h.id + " (" + h.deg + " connections)";
      b.onclick = () => selectFile(h.id);
      box.appendChild(b);
    }
    return;
  }
  const node = simMap.get(selectedId);
  if (!node) return;
  const inc = incomingMap.get(node.id) || [];
  const out = outgoingMap.get(node.id) || [];
  el.innerHTML =
    '<div style="font-size:17px;font-weight:700;margin-bottom:3px;">' + node.label + '</div>' +
    '<div style="font-size:11.5px;color:var(--muted);margin-bottom:10px;word-break:break-all;">' + node.id + '</div>' +
    '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px;">' +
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
    '<div class="section-title">Functions & Symbols (' + node.symbols.length + ')</div>' +
    '<div class="sym-wrap" id="symWrap"></div>';

  const makeBtns = (cid, ids) => {
    const box = document.getElementById(cid);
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

  const symWrap = document.getElementById("symWrap");
  if (!node.symbols.length) symWrap.innerHTML = '<span class="hint">None</span>';
  else {
    for (const s of node.symbols) {
      const sp = document.createElement("span");
      sp.className = "sym-pill";
      sp.textContent = s;
      sp.onclick = () => {
        document.getElementById("searchBox").value = s;
        document.getElementById("clearSearch").style.display = "block";
        renderTree();
      };
      symWrap.appendChild(sp);
    }
  }
}

const canvas = document.getElementById("graphCanvas");
const ctx = canvas.getContext("2d");

function worldToScreen(wx, wy, w, h) {
  return { x: w / 2 + (wx - cam.x) * cam.zoom, y: h / 2 + (wy - cam.y) * cam.zoom };
}
function screenToWorld(sx, sy, w, h) {
  return { x: (sx - w / 2) / cam.zoom + cam.x, y: (sy - h / 2) / cam.zoom + cam.y };
}

function draw() {
  const wrap = document.getElementById("canvasWrap");
  const w = wrap.clientWidth, h = wrap.clientHeight;
  const dpr = window.devicePixelRatio || 1;
  if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  if (targetCam) {
    cam.x += (targetCam.x - cam.x) * 0.14;
    cam.y += (targetCam.y - cam.y) * 0.14;
    cam.zoom += (targetCam.zoom - cam.zoom) * 0.14;
    if (Math.abs(targetCam.x - cam.x) < 0.5 && Math.abs(targetCam.zoom - cam.zoom) < 0.005) {
      targetCam = null;
    }
  }

  if (physicsActive) stepPhysics(0.14);

  const visible = getFilteredSet();
  const focusId = hoveredId || selectedId;
  const connected = new Set();
  if (focusId) {
    connected.add(focusId);
    for (const x of (incomingMap.get(focusId) || [])) connected.add(x);
    for (const x of (outgoingMap.get(focusId) || [])) connected.add(x);
  }

  // 1. Draw translucent community cluster halos
  const clusterStats = new Map();
  for (const n of simNodes) {
    if (!visible.has(n.id)) continue;
    if (!clusterStats.has(n.layer)) clusterStats.set(n.layer, { sx: 0, sy: 0, count: 0, nodes: [] });
    const st = clusterStats.get(n.layer);
    st.sx += n.x; st.sy += n.y; st.count++; st.nodes.push(n);
  }
  for (const [layer, st] of clusterStats.entries()) {
    if (st.count < 2) continue;
    const cx = st.sx / st.count, cy = st.sy / st.count;
    let maxR = 55;
    for (const n of st.nodes) maxR = Math.max(maxR, Math.hypot(n.x - cx, n.y - cy) + 34);
    const sp = worldToScreen(cx, cy, w, h);
    const sr = maxR * cam.zoom;
    const meta = LAYER_META[layer] || LAYER_META.core;
    const grad = ctx.createRadialGradient(sp.x, sp.y, sr * 0.1, sp.x, sp.y, sr);
    grad.addColorStop(0, meta.color + "18");
    grad.addColorStop(1, meta.color + "03");
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, sr, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = meta.color + "24";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
    if (!focusId) {
      ctx.font = "700 10.5px -apple-system, sans-serif";
      ctx.fillStyle = meta.color + "99";
      ctx.fillText(meta.label.toUpperCase(), sp.x - 16, sp.y - sr + 14);
    }
  }

  // 2. Draw curved quadratic Bezier edges
  const placedEdgeBoxes = [];
  for (const e of simEdges) {
    if (!visible.has(e.a.id) || !visible.has(e.b.id)) continue;
    const p1 = worldToScreen(e.a.x, e.a.y, w, h);
    const p2 = worldToScreen(e.b.x, e.b.y, w, h);
    const isOut = focusId && e.a.id === focusId;
    const isIn = focusId && e.b.id === focusId;
    const isHot = isOut || isIn;

    const dx = p2.x - p1.x, dy = p2.y - p1.y;
    const cpx = (p1.x + p2.x) * 0.5 - dy * e.curve;
    const cpy = (p1.y + p2.y) * 0.5 + dx * e.curve;

    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.quadraticCurveTo(cpx, cpy, p2.x, p2.y);
    if (!focusId) {
      ctx.strokeStyle = e.type === "tests" ? "rgba(74,222,128,0.34)" : e.type === "configures" ? "rgba(251,191,36,0.34)" : "rgba(56,189,248,0.32)";
      ctx.lineWidth = Math.max(0.9, 1.15 * cam.zoom);
    } else if (isHot) {
      ctx.strokeStyle = isOut ? "rgba(34,211,238,0.92)" : "rgba(167,139,250,0.92)";
      ctx.lineWidth = 2.2;
    } else {
      ctx.strokeStyle = "rgba(148,163,184,0.06)";
      ctx.lineWidth = 0.65;
    }
    ctx.stroke();

    if (isHot || (!focusId && cam.zoom >= 1.15)) {
      const ang = Math.atan2(p2.y - cpy, p2.x - cpx);
      const rOff = e.b.radius * cam.zoom + 3;
      const ax = p2.x - Math.cos(ang) * rOff;
      const ay = p2.y - Math.sin(ang) * rOff;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax - Math.cos(ang - 0.42) * 6.5, ay - Math.sin(ang - 0.42) * 6.5);
      ctx.lineTo(ax - Math.cos(ang + 0.42) * 6.5, ay - Math.sin(ang + 0.42) * 6.5);
      ctx.closePath();
      ctx.fillStyle = isOut ? "#22d3ee" : isIn ? "#a78bfa" : "rgba(56,189,248,0.6)";
      ctx.fill();
    }

    if (isHot && connected.size <= 24) {
      const mx = 0.25 * p1.x + 0.5 * cpx + 0.25 * p2.x;
      const my = 0.25 * p1.y + 0.5 * cpy + 0.25 * p2.y;
      ctx.font = "600 9.5px -apple-system, sans-serif";
      const tw = ctx.measureText(e.type).width + 10;
      const th = 14;
      const ex = mx - tw / 2, ey = my - th / 2;
      const eCollides = placedEdgeBoxes.some(b =>
        ex < b.x + b.w + 4 && ex + tw + 4 > b.x && ey < b.y + b.h + 4 && ey + th + 4 > b.y
      );
      if (!eCollides) {
        placedEdgeBoxes.push({ x: ex, y: ey, w: tw, h: th });
        ctx.fillStyle = "rgba(7,11,20,0.88)";
        ctx.beginPath();
        ctx.roundRect(ex, ey, tw, th, 4);
        ctx.fill();
        ctx.fillStyle = isOut ? "#22d3ee" : "#a78bfa";
        ctx.fillText(e.type, ex + 5, my + 3);
      }
    }
  }

  // 3. Draw nodes + collision-culled pill labels
  const placedBoxes = [];
  const labelNodes = [];
  for (const n of simNodes) {
    if (!visible.has(n.id)) continue;
    const p = worldToScreen(n.x, n.y, w, h);
    const isSel = n.id === selectedId || n.id === hoveredId;
    const isConn = connected.has(n.id);
    const isHub = n.deg >= 5 || n.layer === "entrypoint";
    const alpha = focusId ? (isConn ? 1 : 0.14) : 0.96;

    ctx.globalAlpha = alpha;
    const r = Math.max(3.5, n.radius * Math.min(1.45, cam.zoom));
    const col = (LAYER_META[n.layer] || LAYER_META.core).color;

    if (isSel || (isHub && !focusId)) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 5, 0, Math.PI * 2);
      ctx.fillStyle = col + "33";
      ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(p.x, p.y, isSel ? r + 2 : r, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.lineWidth = isSel ? 2.5 : isHub ? 1.6 : 1;
    ctx.strokeStyle = isSel ? "#ffffff" : "#070b14";
    ctx.stroke();

    if (isSel || isConn || isHub || cam.zoom >= 1.25 || visible.size <= 35) {
      labelNodes.push({ n, p, r, isSel, isConn, prio: isSel ? 3 : isConn ? 2 : isHub ? 1 : 0 });
    }
  }

  // Sort labels by priority so selected & hub labels never get occluded
  labelNodes.sort((a, b) => b.prio - a.prio || b.n.deg - a.n.deg);
  for (const item of labelNodes) {
    const { n, p, r, isSel } = item;
    ctx.font = (isSel || n.deg >= 5 ? "600 11.5px" : "10.5px") + " -apple-system, Segoe UI, sans-serif";
    const tw = ctx.measureText(n.label).width + 10;
    const th = 17;
    const lx = p.x + r + 5;
    const ly = p.y - th / 2;
    const collides = !isSel && placedBoxes.some(b =>
      lx < b.x + b.w + 3 && lx + tw + 3 > b.x && ly < b.y + b.h + 2 && ly + th + 2 > b.y
    );
    if (collides) continue;
    placedBoxes.push({ x: lx, y: ly, w: tw, h: th });

    ctx.globalAlpha = 0.92;
    ctx.fillStyle = isSel ? "rgba(34, 211, 238, 0.22)" : "rgba(7, 11, 20, 0.82)";
    ctx.beginPath();
    ctx.roundRect(lx, ly, tw, th, 4);
    ctx.fill();
    ctx.fillStyle = isSel ? "#ffffff" : "#e2e8f0";
    ctx.fillText(n.label, lx + 5, p.y + 3.5);
  }
  ctx.globalAlpha = 1;
  requestAnimationFrame(draw);
}

function hitTest(sx, sy) {
  const wrap = document.getElementById("canvasWrap");
  const w = wrap.clientWidth, h = wrap.clientHeight;
  const visible = getFilteredSet();
  for (let i = simNodes.length - 1; i >= 0; i--) {
    const n = simNodes[i];
    if (!visible.has(n.id)) continue;
    const p = worldToScreen(n.x, n.y, w, h);
    const r = Math.max(9, n.radius * cam.zoom + 4);
    if ((sx - p.x) ** 2 + (sy - p.y) ** 2 <= r * r) return n;
  }
  return null;
}

canvas.addEventListener("mousedown", e => {
  targetCam = null;
  const rect = canvas.getBoundingClientRect();
  const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
  lastMouse = { x: e.clientX, y: e.clientY };
  dragMoved = false;
  draggedNode = hitTest(sx, sy);
  if (!draggedNode) panDrag = true;
});

window.addEventListener("mousemove", e => {
  const rect = canvas.getBoundingClientRect();
  const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
  if (draggedNode) {
    dragMoved = true;
    const wp = screenToWorld(sx, sy, rect.width, rect.height);
    draggedNode.x = wp.x; draggedNode.y = wp.y;
    draggedNode.vx = 0; draggedNode.vy = 0;
  } else if (panDrag) {
    const dx = e.clientX - lastMouse.x, dy = e.clientY - lastMouse.y;
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) dragMoved = true;
    cam.x -= dx / cam.zoom;
    cam.y -= dy / cam.zoom;
    lastMouse = { x: e.clientX, y: e.clientY };
  } else {
    const hit = hitTest(sx, sy);
    hoveredId = hit ? hit.id : null;
    canvas.style.cursor = hit ? "pointer" : "grab";
  }
});

window.addEventListener("mouseup", () => {
  if (!dragMoved) {
    if (draggedNode) selectFile(draggedNode.id);
    else if (panDrag && selectedId !== null) selectFile(null);
  }
  draggedNode = null;
  panDrag = false;
});

canvas.addEventListener("wheel", e => {
  e.preventDefault();
  targetCam = null;
  const factor = e.deltaY < 0 ? 1.12 : 0.89;
  cam.zoom = Math.min(3.4, Math.max(0.22, cam.zoom * factor));
}, { passive: false });

const searchBox = document.getElementById("searchBox");
const clearBtn = document.getElementById("clearSearch");
searchBox.oninput = () => { clearBtn.style.display = searchBox.value ? "block" : "none"; renderTree(); };
clearBtn.onclick = () => { searchBox.value = ""; clearBtn.style.display = "none"; renderTree(); };
document.getElementById("layerFilter").onchange = renderTree;
document.getElementById("langFilter").onchange = renderTree;
document.getElementById("codeOnlyBtn").onclick = (e) => {
  codeFocus = !codeFocus;
  e.target.classList.toggle("active", codeFocus);
  renderTree();
  fitToNodes(getFilteredSet());
};
document.getElementById("physicsBtn").onclick = (e) => { physicsActive = !physicsActive; e.target.classList.toggle("active", physicsActive); };
document.getElementById("fitBtn").onclick = () => fitToNodes(getFilteredSet());
document.getElementById("overviewBtn").onclick = () => selectFile(null);
document.getElementById("zoomInBtn").onclick = () => { cam.zoom = Math.min(3.4, cam.zoom * 1.2); };
document.getElementById("zoomOutBtn").onclick = () => { cam.zoom = Math.max(0.22, cam.zoom * 0.82); };

renderLegend();
renderTree();
renderInspector();
fitToNodes(getFilteredSet());
requestAnimationFrame(draw);
</script>
</body>
</html>`;
}
