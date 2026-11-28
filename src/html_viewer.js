/**
 * Generates a self-contained, zero-CDN interactive knowledge_graph.html viewer
 * featuring a 3D Fibonacci Globe / Neural Brain layout + Radial Ring layout,
 * curved synaptic pathways, omnibox search (files, symbols, languages, summaries),
 * and a clear 1-paragraph plain-English side inspector.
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
    --panel: rgba(15, 22, 36, 0.92);
    --card: rgba(26, 36, 58, 0.78);
    --border: rgba(99, 132, 196, 0.22);
    --text: #eef3ff;
    --muted: #8fa3c7;
    --accent: #38bdf8;
    --cyan: #22d3ee;
    --purple: #a78bfa;
    --green: #34d399;
    --amber: #fbbf24;
    --pink: #f472b6;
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
    backdrop-filter: blur(12px);
    z-index: 10;
  }
  .brand {
    font-weight: 800;
    font-size: 15px;
    background: linear-gradient(90deg, var(--cyan), var(--purple));
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    letter-spacing: 0.02em;
  }
  .repo { font-weight: 600; font-size: 14px; color: var(--text); }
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
    background: rgba(7, 11, 20, 0.85);
    color: var(--text);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 7px 30px 7px 12px;
    font-size: 12.5px;
    outline: none;
    transition: border-color 0.15s;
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
    transition: all 0.15s;
  }
  .btn:hover, select:hover { border-color: var(--cyan); }
  .btn.active {
    background: rgba(34, 211, 238, 0.18);
    border-color: var(--cyan);
    color: var(--cyan);
    font-weight: 600;
  }
  .main {
    flex: 1;
    display: grid;
    grid-template-columns: 270px 1fr 390px;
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
    padding: 7px 9px;
    border-radius: 8px;
    cursor: pointer;
    font-size: 12px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    margin-bottom: 3px;
    border: 1px solid transparent;
    transition: background 0.12s;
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
    background:
      radial-gradient(circle at 50% 50%, rgba(56, 189, 248, 0.12) 0%, rgba(167, 139, 250, 0.06) 35%, #070b14 75%);
  }
  svg { width: 100%; height: 100%; cursor: grab; display: block; }
  svg:active { cursor: grabbing; }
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
    max-width: 420px;
    backdrop-filter: blur(8px);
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
    transition: border-color 0.12s;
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
  .sym-pill:hover { border-color: var(--purple); }
  .hint { color: var(--muted); font-size: 12px; }
  ::-webkit-scrollbar { width: 7px; height: 7px; }
  ::-webkit-scrollbar-thumb { background: rgba(143, 163, 199, 0.25); border-radius: 99px; }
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
  <button id="modeGlobe" class="btn active">🌐 Globe / Brain</button>
  <button id="modeRings" class="btn">◎ Radial Rings</button>
  <button id="autoSpinBtn" class="btn active">⟳ Spin</button>
</header>
<div class="main">
  <aside class="left-tree">
    <div class="section-title" id="treeTitle">Files</div>
    <div id="fileTree"></div>
  </aside>
  <section class="canvas-wrap" id="canvasWrap">
    <svg id="graphSvg">
      <defs>
        <radialGradient id="globeGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.16" />
          <stop offset="65%" stop-color="#a78bfa" stop-opacity="0.06" />
          <stop offset="100%" stop-color="#070b14" stop-opacity="0" />
        </radialGradient>
        <marker id="arrowIn" viewBox="0 0 10 10" refX="14" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#a78bfa" />
        </marker>
        <marker id="arrowOut" viewBox="0 0 10 10" refX="14" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#22d3ee" />
        </marker>
      </defs>
      <g id="viewport"></g>
    </svg>
    <div class="hud-controls">
      <button class="btn" id="zoomInBtn">＋</button>
      <button class="btn" id="zoomOutBtn">－</button>
      <button class="btn" id="resetViewBtn">Reset View</button>
    </div>
    <div class="hud-legend">
      <span><i class="dot" style="background:#22d3ee"></i>Entry</span>
      <span><i class="dot" style="background:#38bdf8"></i>UI</span>
      <span><i class="dot" style="background:#a78bfa"></i>Core</span>
      <span><i class="dot" style="background:#fbbf24"></i>Platform</span>
      <span><i class="dot" style="background:#f472b6"></i>Storage</span>
      <span><i class="dot" style="background:#34d399"></i>Test</span>
      <span>Drag to rotate globe • Scroll to zoom</span>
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

// Populate language filter dynamically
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

// Compute connection degree (hub importance) so main/core files sit in the MIDDLE
// and high-quantity leaf/docs/config/test files radiate to the OUTER EDGES.
const degreeMap = new Map();
for (const n of GRAPH.nodes) {
  degreeMap.set(n.id, (incomingMap.get(n.id)?.length || 0) + (outgoingMap.get(n.id)?.length || 0));
}
const maxDeg = Math.max(1, ...degreeMap.values());

const spherePos = new Map();
const sortedForLayout = [...GRAPH.nodes].sort((a, b) => {
  const scoreA = (a.layer === "entrypoint" ? 50 : a.layer === "ui" || a.layer === "core" ? 10 : 0) + (degreeMap.get(a.id) || 0) * 3;
  const scoreB = (b.layer === "entrypoint" ? 50 : b.layer === "ui" || b.layer === "core" ? 10 : 0) + (degreeMap.get(b.id) || 0) * 3;
  return scoreB - scoreA;
});

const N = Math.max(1, sortedForLayout.length);
const goldenAngle = Math.PI * (3 - Math.sqrt(5));
sortedForLayout.forEach((n, rank) => {
  const deg = degreeMap.get(n.id) || 0;
  const isMain = n.layer === "entrypoint" || deg >= Math.max(3, maxDeg * 0.35);
  // Core/main files stay near center (0.08..0.38); high-quantity outer files go to 0.45..1.0
  const t = rank / Math.max(1, N - 1);
  const shellR = isMain ? 0.08 + t * 0.30 : 0.38 + Math.pow(t, 0.75) * 0.62;
  const y = 1 - ((rank + 0.5) / N) * 2;
  const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
  const theta = goldenAngle * rank;
  spherePos.set(n.id, {
    x: Math.cos(theta) * radiusAtY * shellR,
    y: y * 0.9 * shellR,
    z: Math.sin(theta) * radiusAtY * shellR,
    shellR
  });
});

// Start in Full-Connections Overview (null = show all connections clearly; click empty space to reset)
let selectedId = null;
let layoutMode = "globe"; // "globe" | "rings"
let autoSpin = true;
let rotYaw = 0.4;
let rotPitch = 0.22;
let zoom = 1.0;

function getFilteredNodes() {
  const q = document.getElementById("searchBox").value.trim().toLowerCase();
  const lf = document.getElementById("layerFilter").value;
  const lg = document.getElementById("langFilter").value;
  return GRAPH.nodes.filter(n => {
    if (lf !== "all" && n.layer !== lf) return false;
    if (lg !== "all" && n.language !== lg) return false;
    if (!q) return true;
    return n.id.toLowerCase().includes(q)
      || n.label.toLowerCase().includes(q)
      || n.language.toLowerCase().includes(q)
      || n.layer.toLowerCase().includes(q)
      || n.summary_en.toLowerCase().includes(q)
      || n.symbols.some(s => s.toLowerCase().includes(q));
  });
}

function projectNode(nodeId, idx, total, w, h) {
  const cx = w / 2, cy = h / 2;
  const R = Math.min(w, h) * 0.37 * zoom;
  if (layoutMode === "rings") {
    const ringOrder = { entrypoint: 0.14, ui: 0.35, core: 0.56, platform: 0.72, api: 0.72, storage: 0.82, test: 0.92, config: 0.98, docs: 1.04 };
    const node = GRAPH.nodes.find(n => n.id === nodeId);
    const r = R * (ringOrder[node?.layer] || 0.6);
    const angle = (idx / Math.max(1, total)) * Math.PI * 2 + rotYaw * 0.3;
    return { x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r, z: 0, scale: 1 };
  }

  const p = spherePos.get(nodeId) || { x: 0, y: 0, z: 0 };
  const cosY = Math.cos(rotYaw), sinY = Math.sin(rotYaw);
  const cosP = Math.cos(rotPitch), sinP = Math.sin(rotPitch);

  const x1 = p.x * cosY - p.z * sinY;
  const z1 = p.x * sinY + p.z * cosY;
  const y2 = p.y * cosP - z1 * sinP;
  const z2 = p.y * sinP + z1 * cosP;

  const persp = 2.4 / (2.4 - z2 * 0.65);
  return {
    x: cx + x1 * R * persp,
    y: cy + y2 * R * persp,
    z: z2,
    scale: 0.65 + (z2 + 1) * 0.3
  };
}

function selectFile(id) {
  selectedId = id;
  if (id) {
    autoSpin = false;
    document.getElementById("autoSpinBtn").classList.remove("active");
  }
  renderAll();
}

function renderTree(filtered) {
  document.getElementById("treeTitle").textContent = "Files (" + filtered.length + " / " + GRAPH.nodes.length + ")";
  const el = document.getElementById("fileTree");
  el.innerHTML = "";
  for (const n of filtered.slice(0, 300)) {
    const div = document.createElement("div");
    div.className = "tree-item" + (n.id === selectedId ? " active" : "");
    div.title = n.id;
    div.innerHTML = '<span class="tree-path">' + n.id + '</span><span class="layer-tag">' + n.layer + '</span>';
    div.onclick = () => selectFile(n.id);
    el.appendChild(div);
  }
}

function renderGraph(filtered) {
  const svg = document.getElementById("graphSvg");
  const vp = document.getElementById("viewport");
  const rect = svg.getBoundingClientRect();
  const w = rect.width || 800, h = rect.height || 600;
  vp.innerHTML = "";

  // Ambient globe / brain halo circle
  const halo = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  const R = Math.min(w, h) * 0.4 * zoom;
  halo.setAttribute("cx", w / 2);
  halo.setAttribute("cy", h / 2);
  halo.setAttribute("r", R);
  halo.setAttribute("fill", "url(#globeGlow)");
  halo.setAttribute("stroke", "rgba(56, 189, 248, 0.14)");
  halo.setAttribute("stroke-dasharray", "4 6");
  vp.appendChild(halo);

  const visibleSet = new Set(filtered.map(n => n.id));
  const projected = new Map();
  filtered.forEach((n, idx) => {
    projected.set(n.id, { node: n, ...projectNode(n.id, idx, filtered.length, w, h) });
  });

  const connected = new Set();
  if (selectedId) {
    connected.add(selectedId);
    for (const x of (incomingMap.get(selectedId) || [])) connected.add(x);
    for (const x of (outgoingMap.get(selectedId) || [])) connected.add(x);
  }

  // Curved neural / synaptic pathways
  for (const e of GRAPH.edges) {
    if (!visibleSet.has(e.from) || !visibleSet.has(e.to)) continue;
    const p1 = projected.get(e.from);
    const p2 = projected.get(e.to);
    if (!p1 || !p2) continue;
    const isOut = selectedId && e.from === selectedId;
    const isIn = selectedId && e.to === selectedId;
    const isHot = isOut || isIn;

    const mx = (p1.x + p2.x) * 0.5 + (w / 2 - (p1.x + p2.x) * 0.5) * 0.16;
    const my = (p1.y + p2.y) * 0.5 + (h / 2 - (p1.y + p2.y) * 0.5) * 0.16;

    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M " + p1.x.toFixed(1) + " " + p1.y.toFixed(1) + " Q " + mx.toFixed(1) + " " + my.toFixed(1) + " " + p2.x.toFixed(1) + " " + p2.y.toFixed(1));
    path.setAttribute("fill", "none");
    if (!selectedId) {
      // Full network overview: show ALL connections clearly
      path.setAttribute("stroke", e.type === "tests" ? "#34d399" : e.type === "configures" ? "#fbbf24" : "#38bdf8");
      path.setAttribute("stroke-width", zoom > 1.3 ? "1.4" : "1.1");
      path.setAttribute("stroke-opacity", "0.42");
    } else {
      path.setAttribute("stroke", isOut ? "#22d3ee" : isIn ? "#a78bfa" : "#334155");
      path.setAttribute("stroke-width", isHot ? "2.3" : "0.75");
      path.setAttribute("stroke-opacity", isHot ? "0.95" : "0.10");
      if (isOut) path.setAttribute("marker-end", "url(#arrowOut)");
      if (isIn) path.setAttribute("marker-end", "url(#arrowIn)");
    }
    vp.appendChild(path);
  }

  // Depth-sort nodes back-to-front for crisp 3D globe feel
  const sorted = [...projected.values()].sort((a, b) => a.z - b.z);
  for (const item of sorted) {
    const n = item.node;
    const deg = degreeMap.get(n.id) || 0;
    const isSel = n.id === selectedId;
    const isConn = connected.has(n.id);
    const isHub = n.layer === "entrypoint" || deg >= Math.max(3, maxDeg * 0.35);
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.style.cursor = "pointer";
    const baseOpacity = selectedId
      ? (isConn ? 1 : 0.16)
      : Math.min(1, 0.55 + item.scale * 0.45);
    g.setAttribute("opacity", baseOpacity.toFixed(2));
    g.onclick = (ev) => { ev.stopPropagation(); selectFile(n.id); };

    const baseR = isSel ? 12 : isConn ? 8.5 : isHub ? 8.5 : 4.8;
    const r = baseR * item.scale;
    const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    c.setAttribute("cx", item.x.toFixed(1));
    c.setAttribute("cy", item.y.toFixed(1));
    c.setAttribute("r", r.toFixed(1));
    c.setAttribute("fill", LAYER_COLORS[n.layer] || "#38bdf8");
    c.setAttribute("stroke", isSel ? "#ffffff" : isHub ? "#e2e8f0" : "#070b14");
    c.setAttribute("stroke-width", isSel ? "2.8" : isHub ? "1.6" : "1.1");
    g.appendChild(c);

    // Show labels for selected, connected, hubs, or when zoomed in
    const showLabel = isSel || isConn || isHub || zoom >= 1.35 || filtered.length <= 45;
    if (showLabel) {
      const t = document.createElementNS("http://www.w3.org/2000/svg", "text");
      t.setAttribute("x", (item.x + r + 4).toFixed(1));
      t.setAttribute("y", (item.y + 3.5).toFixed(1));
      t.setAttribute("fill", isSel ? "#ffffff" : isHub ? "#f8fafc" : "#cbd5e1");
      t.setAttribute("font-size", isSel ? "12.5" : isHub ? "11" : "9.8");
      t.setAttribute("font-weight", isSel || isHub ? "700" : "400");
      t.textContent = n.label;
      g.appendChild(t);
    }
    vp.appendChild(g);
  }
}

function renderInspector() {
  const el = document.getElementById("inspector");
  if (!selectedId) {
    const hubs = [...GRAPH.nodes]
      .sort((a, b) => (degreeMap.get(b.id) || 0) - (degreeMap.get(a.id) || 0))
      .slice(0, 8);
    el.innerHTML =
      '<div style="font-size:17px;font-weight:700;margin-bottom:4px;">' + GRAPH.rootName + ' — Full Network</div>' +
      '<div class="summary-box">You are viewing all <strong>' + GRAPH.stats.totalFiles + ' files</strong> and <strong>' + GRAPH.stats.totalEdges + ' connections</strong>. Main hub files sit in the middle, while leaf files radiate to the outer edge. Click any file to inspect it, or click empty space anytime to return here.</div>' +
      '<div class="section-title">Main Core Files (Most Connected)</div>' +
      '<div class="rel-list" id="hubList"></div>';
    const box = document.getElementById("hubList");
    for (const h of hubs) {
      const b = document.createElement("button");
      b.className = "rel-btn";
      b.textContent = h.id + " (" + (degreeMap.get(h.id) || 0) + " connections)";
      b.onclick = () => selectFile(h.id);
      box.appendChild(b);
    }
    return;
  }
  const node = GRAPH.nodes.find(n => n.id === selectedId);
  if (!node) {
    el.innerHTML = '<p class="hint">No matching file selected.</p>';
    return;
  }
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
    '<div class="section-title">Functions & Symbols (' + node.symbols.length + ') — click to search</div>' +
    '<div class="sym-wrap" id="symWrap"></div>';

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

  const symWrap = document.getElementById("symWrap");
  if (!node.symbols.length) {
    symWrap.innerHTML = '<span class="hint">None</span>';
  } else {
    for (const s of node.symbols) {
      const sp = document.createElement("span");
      sp.className = "sym-pill";
      sp.textContent = s;
      sp.onclick = () => {
        document.getElementById("searchBox").value = s;
        document.getElementById("clearSearch").style.display = "block";
        renderAll();
      };
      symWrap.appendChild(sp);
    }
  }
}

function renderAll() {
  const filtered = getFilteredNodes();
  renderTree(filtered);
  renderGraph(filtered);
  renderInspector();
}

const searchBox = document.getElementById("searchBox");
const clearBtn = document.getElementById("clearSearch");
searchBox.oninput = () => {
  clearBtn.style.display = searchBox.value ? "block" : "none";
  renderAll();
};
clearBtn.onclick = () => {
  searchBox.value = "";
  clearBtn.style.display = "none";
  renderAll();
};
document.getElementById("layerFilter").onchange = renderAll;
document.getElementById("langFilter").onchange = renderAll;

document.getElementById("modeGlobe").onclick = () => {
  layoutMode = "globe";
  document.getElementById("modeGlobe").classList.add("active");
  document.getElementById("modeRings").classList.remove("active");
  renderGraph(getFilteredNodes());
};
document.getElementById("modeRings").onclick = () => {
  layoutMode = "rings";
  document.getElementById("modeRings").classList.add("active");
  document.getElementById("modeGlobe").classList.remove("active");
  renderGraph(getFilteredNodes());
};
document.getElementById("autoSpinBtn").onclick = (e) => {
  autoSpin = !autoSpin;
  e.target.classList.toggle("active", autoSpin);
};
document.getElementById("zoomInBtn").onclick = () => { zoom = Math.min(2.4, zoom * 1.15); renderGraph(getFilteredNodes()); };
document.getElementById("zoomOutBtn").onclick = () => { zoom = Math.max(0.45, zoom * 0.85); renderGraph(getFilteredNodes()); };
document.getElementById("resetViewBtn").onclick = () => { rotYaw = 0.4; rotPitch = 0.22; zoom = 1.0; renderGraph(getFilteredNodes()); };

const svg = document.getElementById("graphSvg");
let dragging = false, moved = false, last = { x: 0, y: 0 };
svg.addEventListener("mousedown", e => {
  if (e.target === svg || (e.target.tagName === "circle" && e.target.getAttribute("fill") === "url(#globeGlow)")) {
    dragging = true;
    moved = false;
    last = { x: e.clientX, y: e.clientY };
  }
});
window.addEventListener("mousemove", e => {
  if (!dragging) return;
  const dx = e.clientX - last.x;
  const dy = e.clientY - last.y;
  if (Math.abs(dx) > 2 || Math.abs(dy) > 2) moved = true;
  rotYaw += dx * 0.007;
  rotPitch = Math.max(-1.4, Math.min(1.4, rotPitch + dy * 0.007));
  last = { x: e.clientX, y: e.clientY };
  renderGraph(getFilteredNodes());
});
window.addEventListener("mouseup", () => {
  if (dragging && !moved && selectedId !== null) {
    selectFile(null);
  }
  dragging = false;
});
svg.addEventListener("wheel", e => {
  e.preventDefault();
  zoom = Math.min(2.4, Math.max(0.45, zoom * (e.deltaY < 0 ? 1.08 : 0.92)));
  renderGraph(getFilteredNodes());
}, { passive: false });

window.addEventListener("resize", () => renderGraph(getFilteredNodes()));

setInterval(() => {
  if (autoSpin && !dragging && layoutMode === "globe") {
    rotYaw += 0.006;
    renderGraph(getFilteredNodes());
  }
}, 45);

renderAll();
</script>
</body>
</html>`;
}
