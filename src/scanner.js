import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const DEFAULT_IGNORED_DIRS = new Set([
  ".git",
  "node_modules",
  "target",
  "dist",
  "build",
  ".shorty5",
  ".velomap",
  "__pycache__",
  ".venv",
  "venv",
  ".next",
  ".cache",
  "research_repos",
]);

const EXT_LANG = {
  ".rs": "rust",
  ".ts": "typescript",
  ".tsx": "typescript",
  ".js": "javascript",
  ".jsx": "javascript",
  ".mjs": "javascript",
  ".cjs": "javascript",
  ".py": "python",
  ".go": "go",
  ".java": "java",
  ".kt": "kotlin",
  ".c": "c",
  ".h": "c",
  ".cpp": "cpp",
  ".hpp": "cpp",
  ".cs": "csharp",
  ".md": "markdown",
  ".json": "json",
  ".toml": "toml",
  ".yml": "yaml",
  ".yaml": "yaml",
  ".ps1": "powershell",
  ".sh": "shell",
  ".sql": "sql",
  ".html": "html",
  ".css": "css",
};

const BINARY_OR_SKIP_EXT = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".ico",
  ".glb",
  ".gltf",
  ".exe",
  ".dll",
  ".pdb",
  ".lock",
  ".zip",
  ".tar",
  ".gz",
  ".pdf",
  ".woff",
  ".woff2",
  ".ttf",
]);

function loadGitignorePatterns(rootDir) {
  const giPath = path.join(rootDir, ".gitignore");
  if (!fs.existsSync(giPath)) return [];
  return fs
    .readFileSync(giPath, "utf8")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#") && !l.startsWith("!"))
    .map((l) => l.replace(/^\/+/, "").replace(/\/+$/, ""));
}

function isIgnored(relPosix, patterns) {
  const parts = relPosix.split("/");
  for (const p of parts) {
    if (DEFAULT_IGNORED_DIRS.has(p)) return true;
  }
  for (const pat of patterns) {
    if (relPosix === pat || relPosix.startsWith(pat + "/") || parts.includes(pat)) {
      return true;
    }
  }
  return false;
}

export function walkRepoFiles(rootDir) {
  const patterns = loadGitignorePatterns(rootDir);
  const results = [];

  function walk(currDir) {
    let entries;
    try {
      entries = fs.readdirSync(currDir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const fullPath = path.join(currDir, entry.name);
      const relPosix = path.relative(rootDir, fullPath).split(path.sep).join("/");
      if (isIgnored(relPosix, patterns)) continue;
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (BINARY_OR_SKIP_EXT.has(ext)) continue;
        results.push({ fullPath, relPosix, ext, name: entry.name });
      }
    }
  }

  walk(rootDir);
  return results;
}

export function inferLayer(relPosix, ext) {
  const lower = relPosix.toLowerCase();
  if (lower.includes("/tests/") || lower.startsWith("tests/") || lower.includes("test.") || lower.includes(".test.") || lower.includes("_test.")) {
    return "test";
  }
  if (ext === ".md" || lower.startsWith("docs/")) return "docs";
  if (ext === ".toml" || ext === ".yaml" || ext === ".yml" || ext === ".json" || lower.includes(".github/")) {
    return "config";
  }
  if (lower.endsWith("main.rs") || lower.endsWith("index.ts") || lower.endsWith("index.js") || lower.endsWith("shorty5.js") || lower.endsWith("main.py") || lower.endsWith("main.go")) {
    return "entrypoint";
  }
  if (lower.includes("/ui/") || lower.includes("/pages/") || lower.includes("/components/") || lower.includes("/views/") || ext === ".tsx" || ext === ".jsx" || ext === ".html" || ext === ".css") {
    return "ui";
  }
  if (lower.includes("/platform/") || lower.includes("/windows/") || lower.includes("/hid/") || lower.includes("/hooks/")) {
    return "platform";
  }
  if (lower.includes("/storage/") || lower.includes("/db/") || lower.includes("profile") || ext === ".sql") {
    return "storage";
  }
  if (lower.includes("/api/") || lower.includes("/routes/") || lower.includes("/server/")) {
    return "api";
  }
  return "core";
}

function extractLeadingDoc(content, lang) {
  const lines = content.split(/\r?\n/).slice(0, 20);
  const docs = [];
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      if (docs.length > 0) break;
      continue;
    }
    if (lang === "rust" && (line.startsWith("//!") || line.startsWith("///"))) {
      docs.push(line.replace(/^\/\/[!/]\s*/, ""));
    } else if ((lang === "typescript" || lang === "javascript" || lang === "java" || lang === "go" || lang === "c" || lang === "cpp" || lang === "csharp") && line.startsWith("//")) {
      docs.push(line.replace(/^\/\/\s*/, ""));
    } else if (lang === "python" && line.startsWith("#") && !line.startsWith("#!")) {
      docs.push(line.replace(/^#\s*/, ""));
    } else if (lang === "markdown" && line.startsWith("#")) {
      docs.push(line.replace(/^#+\s*/, ""));
      break;
    } else {
      break;
    }
  }
  return docs.join(" ").trim();
}

function extractSymbolsAndImports(content, lang) {
  const symbols = new Set();
  const rawImports = new Set();

  if (lang === "rust") {
    for (const m of content.matchAll(/^\s*pub(?:\(crate\))?\s+(?:async\s+)?(?:fn|struct|enum|trait|type|const)\s+([A-Za-z0-9_]+)/gm)) {
      symbols.add(m[1]);
    }
    for (const m of content.matchAll(/^\s*(?:pub\s+)?mod\s+([A-Za-z0-9_]+)\s*;/gm)) {
      rawImports.add(`mod:${m[1]}`);
    }
    for (const m of content.matchAll(/^\s*use\s+(?:crate|super|self)::([A-Za-z0-9_:]+)/gm)) {
      rawImports.add(`rust:${m[1]}`);
    }
    for (const m of content.matchAll(/^\s*use\s+([a-z0-9_]+)::/gm)) {
      if (!["std", "core", "alloc", "crate", "super", "self"].includes(m[1])) {
        rawImports.add(`crate:${m[1]}`);
      }
    }
  } else if (lang === "typescript" || lang === "javascript") {
    for (const m of content.matchAll(/^\s*export\s+(?:default\s+)?(?:async\s+)?(?:function|class|const|let|interface|type|enum)\s+([A-Za-z0-9_]+)/gm)) {
      symbols.add(m[1]);
    }
    for (const m of content.matchAll(/import\s+(?:[^'"]*from\s+)?['"]([^'"]+)['"]/g)) {
      rawImports.add(`js:${m[1]}`);
    }
    for (const m of content.matchAll(/require\(\s*['"]([^'"]+)['"]\s*\)/g)) {
      rawImports.add(`js:${m[1]}`);
    }
  } else if (lang === "python") {
    for (const m of content.matchAll(/^(?:def|class|async\s+def)\s+([A-Za-z0-9_]+)/gm)) {
      if (!m[1].startsWith("_")) symbols.add(m[1]);
    }
    for (const m of content.matchAll(/^\s*from\s+([A-Za-z0-9_.]+)\s+import/gm)) {
      rawImports.add(`py:${m[1]}`);
    }
    for (const m of content.matchAll(/^\s*import\s+([A-Za-z0-9_.]+)/gm)) {
      rawImports.add(`py:${m[1]}`);
    }
  } else if (lang === "go") {
    for (const m of content.matchAll(/^(?:func|type)\s+([A-Z][A-Za-z0-9_]*)/gm)) {
      symbols.add(m[1]);
    }
    for (const m of content.matchAll(/^\s*"([^"]+)"/gm)) {
      rawImports.add(`go:${m[1]}`);
    }
  }

  return {
    symbols: [...symbols].slice(0, 18),
    rawImports: [...rawImports],
  };
}

function resolveImportToFileId(sourceId, rawImp, allFileSet, crateToEntry) {
  const sourceDir = path.posix.dirname(sourceId);

  if (rawImp.startsWith("mod:")) {
    const modName = rawImp.slice(4);
    const cand1 = path.posix.join(sourceDir, `${modName}.rs`);
    const cand2 = path.posix.join(sourceDir, modName, "mod.rs");
    if (allFileSet.has(cand1)) return cand1;
    if (allFileSet.has(cand2)) return cand2;
  }

  if (rawImp.startsWith("rust:")) {
    const segs = rawImp.slice(5).split("::");
    const baseSrc = sourceId.includes("/src/") ? sourceId.slice(0, sourceId.indexOf("/src/") + 4) : sourceDir;
    for (let len = segs.length; len >= 1; len--) {
      const sub = segs.slice(0, len).join("/");
      const c1 = path.posix.join(baseSrc, `${sub}.rs`);
      const c2 = path.posix.join(baseSrc, sub, "mod.rs");
      if (allFileSet.has(c1) && c1 !== sourceId) return c1;
      if (allFileSet.has(c2) && c2 !== sourceId) return c2;
    }
  }

  if (rawImp.startsWith("crate:")) {
    const crateName = rawImp.slice(6);
    if (crateToEntry[crateName] && crateToEntry[crateName] !== sourceId) {
      return crateToEntry[crateName];
    }
  }

  if (rawImp.startsWith("js:") && rawImp.slice(3).startsWith(".")) {
    const rel = rawImp.slice(3);
    const joined = path.posix.normalize(path.posix.join(sourceDir, rel));
    const candidates = [joined, `${joined}.js`, `${joined}.ts`, `${joined}.tsx`, `${joined}.jsx`, path.posix.join(joined, "index.js"), path.posix.join(joined, "index.ts")];
    for (const c of candidates) {
      if (allFileSet.has(c) && c !== sourceId) return c;
    }
  }

  if (rawImp.startsWith("py:")) {
    const modPath = rawImp.slice(3).replace(/^\.+/, "").replace(/\./g, "/");
    if (modPath) {
      for (const f of allFileSet) {
        if ((f.endsWith(`${modPath}.py`) || f.endsWith(`${modPath}/__init__.py`)) && f !== sourceId) {
          return f;
        }
      }
    }
  }

  return null;
}

export function scanRepository(rootDir, { previousCache = {} } = {}) {
  const absRoot = path.resolve(rootDir);
  const files = walkRepoFiles(absRoot);
  const nextCache = {};
  const nodes = [];
  const rawImportMap = new Map();
  const crateToEntry = {};
  const languages = {};

  let cacheHits = 0;

  for (const file of files) {
    const lang = EXT_LANG[file.ext] || "other";
    languages[lang] = (languages[lang] || 0) + 1;

    let buf;
    try {
      buf = fs.readFileSync(file.fullPath);
    } catch {
      continue;
    }
    const hash = crypto.createHash("sha256").update(buf).digest("hex").slice(0, 16);
    const cached = previousCache[file.relPosix];

    let parsed;
    if (cached && cached.hash === hash) {
      cacheHits++;
      parsed = cached;
    } else {
      const content = buf.toString("utf8");
      const loc = content.split(/\r?\n/).length;
      const doc = extractLeadingDoc(content, lang);
      const { symbols, rawImports } = extractSymbolsAndImports(content, lang);
      const layer = inferLayer(file.relPosix, file.ext);

      // Detect Cargo crate name if Cargo.toml
      let crateName = null;
      if (file.name === "Cargo.toml") {
        const m = content.match(/^\s*name\s*=\s*"([^"]+)"/m);
        if (m) crateName = m[1].replace(/-/g, "_");
      }

      parsed = {
        id: file.relPosix,
        label: file.name,
        language: lang,
        layer,
        symbols,
        rawImports,
        doc,
        loc,
        hash,
        crateName,
      };
    }

    nextCache[file.relPosix] = parsed;
    rawImportMap.set(file.relPosix, parsed.rawImports || []);
    nodes.push({
      id: parsed.id,
      label: parsed.label,
      language: parsed.language,
      layer: parsed.layer,
      symbols: parsed.symbols,
      doc: parsed.doc,
      loc: parsed.loc,
      hash: parsed.hash,
      summary_en: "",
    });
  }

  // Map Rust Cargo.toml crate names to their src/lib.rs or src/main.rs
  const allFileSet = new Set(nodes.map((n) => n.id));
  for (const [id, item] of Object.entries(nextCache)) {
    if (item.crateName) {
      const dir = path.posix.dirname(id);
      const lib = path.posix.join(dir, "src/lib.rs");
      const main = path.posix.join(dir, "src/main.rs");
      if (allFileSet.has(lib)) crateToEntry[item.crateName] = lib;
      else if (allFileSet.has(main)) crateToEntry[item.crateName] = main;
    }
  }

  // Build typed edges
  const edges = [];
  const edgeKeys = new Set();
  const addEdge = (from, to, type) => {
    if (!from || !to || from === to) return;
    const key = `${from}|${to}|${type}`;
    if (edgeKeys.has(key)) return;
    edgeKeys.add(key);
    edges.push({ from, to, type });
  };

  for (const node of nodes) {
    const rawImps = rawImportMap.get(node.id) || [];
    for (const imp of rawImps) {
      const target = resolveImportToFileId(node.id, imp, allFileSet, crateToEntry);
      if (target) {
        const type = node.layer === "test" ? "tests" : "imports";
        addEdge(node.id, target, type);
      }
    }

    // Config -> entrypoint/lib link
    if (node.label === "Cargo.toml" || node.label === "package.json") {
      const dir = path.posix.dirname(node.id);
      for (const candidate of ["src/lib.rs", "src/main.rs", "bin/velomap.js", "src/index.ts", "src/index.js"]) {
        const target = dir === "." ? candidate : path.posix.join(dir, candidate);
        if (allFileSet.has(target)) addEdge(node.id, target, "configures");
      }
    }
  }

  return {
    rootName: path.basename(absRoot),
    scannedAt: new Date().toISOString(),
    stats: {
      totalFiles: nodes.length,
      totalEdges: edges.length,
      cacheHits,
      languages,
    },
    nodes,
    edges,
    cache: nextCache,
  };
}
