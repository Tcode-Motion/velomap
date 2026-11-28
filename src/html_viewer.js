/**
 * Generates a self-contained, zero-CDN interactive knowledge_graph.html viewer
 * using a real 2D Force-Directed Physics Simulation (ForceAtlas2 / Obsidian / Graphify style)
 * on a 60 FPS HiDPI HTML5 Canvas with community clusters, node dragging, zoom-to-cursor,
 * omnibox search, and a 1-paragraph plain-English side inspector.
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
    --bg: #080c16;
    --panel: rgba(15, 22, 36, 0.94);
    --card: rgba(25, 35, 56, 0.82);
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
    max-width: 380px;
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
    grid-template-columns: 260px 1fr 380px;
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
    background: radial-gradient(circle at 50% 50%, #10192d 0%, #080c16 78%);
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
    padding: 8px 12px;
    font-size: 11px;
    color: var(--muted);
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
    max-width: 460px;
  }
  .dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 4px; }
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
    <div class="hud-legend">
      <span><i class="dot" style="background:#22d3ee"></i>Entry</span>
      <span><i class="dot" style="background:#38bdf8"></i>UI</span>
      <span><i class="dot" style="background:#a78bfa"></i>Core</span>
      <span><i class="dot" style="background:#fbbf24"></i>Platform</span>
      <span><i class="dot" style="background:#f472b6"></i>Storage</span>
      <span><i class="dot" style="background:#34d399"></i>Test</span>
      <span>Drag nodes • Scroll to zoom • Click space to show all</span>
    </div>
  </section>
  <aside class="right-inspector" id="inspector"></aside>
</div>
<script>
const GRAPH = ${payload};
document.getElementById("repoName").textContent = GRAPH.rootName;
document.getElementById("statsPill").textContent = GRAPH.stats.totalFiles + " files • " + GRAPH.stats.totalEdges + " edges";

const LAYER_COLORS = {
  entrypoint: "#22d3ee", ui: "#38bdf8", core: "#a78bfa", platform: "#fbbf24",
  api: "#34d399", storage: "#f472b6", test: "#4ade80", config: "#94a3b8", docs: "#64748b"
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

// Group communities by top-level folder so related modules cluster organically
const communityList = [...new Set(GRAPH.nodes.map(n => n.id.includes("/") ? n.id.split("/")[0] : "root"))];
const communityCenter = new Map();
communityList.forEach((c, idx) => {
  const ang = (idx / Math.max(1, communityList.length)) * Math.PI * 2;
  const dist = c === "apps" || c === "core" ? 120 : 260;
  communityCenter.set(c, { x: Math.cos(ang) * dist, y: Math.sin(ang) * dist });
});

// Initialize physics nodes (God nodes near center, leaves on outer ring)
const simNodes = GRAPH.nodes.map((n, i) => {
  const deg = (incomingMap.get(n.id)?.length || 0) + (outgoingMap.get(n.id)?.length || 0);
  const comm = n.id.includes("/") ? n.id.split("/")[0] : "root";
  const cc = communityCenter.get(comm) || { x: 0, y: 0 };
  const ang = i * 2.39996;
  const jitter = deg >= 4 ? 40 : 120 + (i % 7) * 25;
  return {
    ...n,
    deg,
    comm,
    radius: Math.min(18, 4.5 + Math.sqrt(deg) * 2.6 + (n.layer === "entrypoint" ? 3 : 0)),
    x: (deg >= 4 ? cc.x * 0.4 : cc.x) + Math.cos(ang) * jitter,
    y: (deg >= 4 ? cc.y * 0.4 : cc.y) + Math.sin(ang) * jitter,
    vx: 0,
    vy: 0
  };
});
const simMap = new Map(simNodes.map(n => [n.id, n]));
const simEdges = GRAPH.edges
  .map(e => ({ a: simMap.get(e.from), b: simMap.get(e.to), type: e.type }))
  .filter(e => e.a && e.b);

let selectedId = null;
let hoveredId = null;
let physicsActive = true;
let cam = { x: 0, y: 0, zoom: 0.85 };
let draggedNode = null;
let panDrag = false;
let dragMoved = false;
let lastMouse = { x: 0, y: 0 };

// Pre-stabilize 140 physics ticks so the graph opens already cleanly clustered!
function stepPhysics(alpha = 0.85) {
  const kRepel = 2600;
  for (let i = 0; i < simNodes.length; i++) {
    const a = simNodes[i];
    // Central gravity pulls hubs stronger to center; leaves gently
    const grav = a.deg >= 4 ? 0.045 : 0.012;
    a.vx -= a.x * grav * alpha;
    a.vy -= a.y * grav * alpha;

    // Gentle community pull
    const cc = communityCenter.get(a.comm);
    if (cc && a.deg < 4) {
      a.vx += (cc.x - a.x) * 0.008 * alpha;
      a.vy += (cc.y - a.y) * 0.008 * alpha;
    }

    for (let j = i + 1; j < simNodes.length; j++) {
      const b = simNodes[j];
      let dx = a.x - b.x;
      let dy = a.y - b.y;
      let d2 = dx * dx + dy * dy + 16;
      if (d2 > 220000) continue;
      const f = (kRepel / d2) * alpha;
      const dist = Math.sqrt(d2);
      const fx = (dx / dist) * f;
      const fy = (dy / dist) * f;
      a.vx += fx; a.vy += fy;
      b.vx -= fx; b.vy -= fy;
    }
  }

  // Spring attraction along edges
  for (const e of simEdges) {
    const dx = e.b.x - e.a.x;
    const dy = e.b.y - e.a.y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    const target = 95;
    const f = (dist - target) * 0.032 * alpha;
    const fx = (dx / dist) * f;
    const fy = (dy / dist) * f;
    e.a.vx += fx; e.a.vy += fy;
    e.b.vx -= fx; e.b.vy -= fy;
  }

  for (const n of simNodes) {
    if (n === draggedNode) continue;
    n.vx *= 0.82;
    n.vy *= 0.82;
    n.x += Math.max(-18, Math.min(18, n.vx));
    n.y += Math.max(-18, Math.min(18, n.vy));
  }
}

for (let t = 0; t < 150; t++) stepPhysics(1 - t / 180);

function getFilteredSet() {
  const q = document.getElementById("searchBox").value.trim().toLowerCase();
  const lf = document.getElementById("layerFilter").value;
  const lg = document.getElementById("langFilter").value;
  const set = new Set();
  for (const n of simNodes) {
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

function selectFile(id) {
  selectedId = id;
  renderTree();
  renderInspector();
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
      '<div style="font-size:17px;font-weight:700;margin-bottom:4px;">' + GRAPH.rootName + ' — Full Network</div>' +
      '<div class="summary-box">Viewing all <strong>' + GRAPH.stats.totalFiles + ' files</strong> and <strong>' + GRAPH.stats.totalEdges + ' connections</strong>. Connected modules cluster organically, with core hub files near the center and leaf files around the edges. Click any node to isolate its connections, or click empty space to show all.</div>' +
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

  if (physicsActive) stepPhysics(0.18);

  const visible = getFilteredSet();
  const focusId = hoveredId || selectedId;
  const connected = new Set();
  if (focusId) {
    connected.add(focusId);
    for (const x of (incomingMap.get(focusId) || [])) connected.add(x);
    for (const x of (outgoingMap.get(focusId) || [])) connected.add(x);
  }

  // Draw edges
  for (const e of simEdges) {
    if (!visible.has(e.a.id) || !visible.has(e.b.id)) continue;
    const p1 = worldToScreen(e.a.x, e.a.y, w, h);
    const p2 = worldToScreen(e.b.x, e.b.y, w, h);
    const isOut = focusId && e.a.id === focusId;
    const isIn = focusId && e.b.id === focusId;
    const isHot = isOut || isIn;

    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    if (!focusId) {
      ctx.strokeStyle = e.type === "tests" ? "rgba(52,211,153,0.34)" : e.type === "configures" ? "rgba(251,191,36,0.34)" : "rgba(56,189,248,0.36)";
      ctx.lineWidth = Math.max(0.8, 1.1 * cam.zoom);
    } else if (isHot) {
      ctx.strokeStyle = isOut ? "rgba(34,211,238,0.92)" : "rgba(167,139,250,0.92)";
      ctx.lineWidth = 2.2;
    } else {
      ctx.strokeStyle = "rgba(148,163,184,0.08)";
      ctx.lineWidth = 0.7;
    }
    ctx.stroke();

    // Directional arrow on focused edges or zoomed-in overview
    if (isHot || (!focusId && cam.zoom >= 1.15)) {
      const ang = Math.atan2(p2.y - p1.y, p2.x - p1.x);
      const rOff = e.b.radius * cam.zoom + 3;
      const ax = p2.x - Math.cos(ang) * rOff;
      const ay = p2.y - Math.sin(ang) * rOff;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax - Math.cos(ang - 0.4) * 6, ay - Math.sin(ang - 0.4) * 6);
      ctx.lineTo(ax - Math.cos(ang + 0.4) * 6, ay - Math.sin(ang + 0.4) * 6);
      ctx.closePath();
      ctx.fillStyle = isOut ? "#22d3ee" : isIn ? "#a78bfa" : "rgba(56,189,248,0.55)";
      ctx.fill();
    }
  }

  // Draw nodes
  for (const n of simNodes) {
    if (!visible.has(n.id)) continue;
    const p = worldToScreen(n.x, n.y, w, h);
    const isSel = n.id === selectedId || n.id === hoveredId;
    const isConn = connected.has(n.id);
    const alpha = focusId ? (isConn ? 1 : 0.16) : 0.95;

    ctx.globalAlpha = alpha;
    const r = Math.max(3, n.radius * Math.min(1.4, cam.zoom));
    ctx.beginPath();
    ctx.arc(p.x, p.y, isSel ? r + 2.5 : r, 0, Math.PI * 2);
    ctx.fillStyle = LAYER_COLORS[n.layer] || "#38bdf8";
    ctx.fill();
    ctx.lineWidth = isSel ? 2.5 : 1;
    ctx.strokeStyle = isSel ? "#ffffff" : "#080c16";
    ctx.stroke();

    const showLabel = isSel || isConn || n.deg >= 4 || cam.zoom >= 1.25 || visible.size <= 45;
    if (showLabel) {
      ctx.font = (isSel || n.deg >= 4 ? "600 11.5px" : "10.5px") + " -apple-system, Segoe UI, sans-serif";
      ctx.fillStyle = isSel ? "#ffffff" : "#d8e3f8";
      ctx.fillText(n.label, p.x + r + 5, p.y + 3.5);
    }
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
    const r = Math.max(8, n.radius * cam.zoom + 4);
    if ((sx - p.x) ** 2 + (sy - p.y) ** 2 <= r * r) return n;
  }
  return null;
}

canvas.addEventListener("mousedown", e => {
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
    const w = rect.width, h = rect.height;
    const wp = screenToWorld(sx, sy, w, h);
    draggedNode.x = wp.x;
    draggedNode.y = wp.y;
    draggedNode.vx = 0;
    draggedNode.vy = 0;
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
  const factor = e.deltaY < 0 ? 1.12 : 0.89;
  cam.zoom = Math.min(3.2, Math.max(0.25, cam.zoom * factor));
}, { passive: false });

const searchBox = document.getElementById("searchBox");
const clearBtn = document.getElementById("clearSearch");
searchBox.oninput = () => { clearBtn.style.display = searchBox.value ? "block" : "none"; renderTree(); };
clearBtn.onclick = () => { searchBox.value = ""; clearBtn.style.display = "none"; renderTree(); };
document.getElementById("layerFilter").onchange = renderTree;
document.getElementById("langFilter").onchange = renderTree;
document.getElementById("physicsBtn").onclick = (e) => { physicsActive = !physicsActive; e.target.classList.toggle("active", physicsActive); };
document.getElementById("fitBtn").onclick = () => { cam = { x: 0, y: 0, zoom: 0.85 }; };
document.getElementById("overviewBtn").onclick = () => selectFile(null);
document.getElementById("zoomInBtn").onclick = () => { cam.zoom = Math.min(3.2, cam.zoom * 1.2); };
document.getElementById("zoomOutBtn").onclick = () => { cam.zoom = Math.max(0.25, cam.zoom * 0.82); };

renderTree();
renderInspector();
requestAnimationFrame(draw);
</script>
</body>
</html>`;
}
