#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { exec } from "node:child_process";
import { fileURLToPath } from "node:url";
import { scanRepository } from "../src/scanner.js";
import { enrichPlainEnglishSummaries } from "../src/summarizer.js";
import { generateWorkflowMarkdown } from "../src/workflow_md.js";
import { generateInteractiveHtml } from "../src/html_viewer.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PKG_ROOT = path.resolve(__dirname, "..");

function writeOutputs(targetDir, { incremental = false, quiet = false } = {}) {
  const absDir = path.resolve(targetDir || ".");
  const outDir = path.join(absDir, ".velomap");
  const cachePath = path.join(outDir, "cache.json");

  let previousCache = {};
  if (incremental && fs.existsSync(cachePath)) {
    try {
      previousCache = JSON.parse(fs.readFileSync(cachePath, "utf8"));
    } catch {
      previousCache = {};
    }
  }

  const rawGraph = scanRepository(absDir, { previousCache });
  const graph = enrichPlainEnglishSummaries(rawGraph);

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(cachePath, JSON.stringify(graph.cache, null, 2));

  const publicGraph = {
    rootName: graph.rootName,
    scannedAt: graph.scannedAt,
    stats: graph.stats,
    nodes: graph.nodes,
    edges: graph.edges,
  };

  fs.writeFileSync(
    path.join(outDir, "knowledge_graph.json"),
    JSON.stringify(publicGraph, null, 2)
  );
  fs.writeFileSync(path.join(outDir, "WORKFLOW.md"), generateWorkflowMarkdown(publicGraph));
  fs.writeFileSync(path.join(outDir, "knowledge_graph.html"), generateInteractiveHtml(publicGraph));

  if (!quiet) {
    console.log(
      `[velomap] ${incremental ? "Updated" : "Scanned"} ${graph.rootName}: ${graph.stats.totalFiles} files, ${graph.stats.totalEdges} edges (cache hits: ${graph.stats.cacheHits}).`
    );
    console.log(`[velomap] Outputs written to ${outDir}`);
  }
  return { outDir, publicGraph };
}

function installSkill(targetDir, { globalInstall = false, agent = "all" } = {}) {
  const srcSkill = path.join(PKG_ROOT, "skills", "velomap", "SKILL.md");
  const content = fs.readFileSync(srcSkill, "utf8");
  const home = os.homedir();
  const absTarget = path.resolve(targetDir || ".");

  const destinations = [];
  if (globalInstall) {
    if (agent === "all" || agent === "antigravity") {
      destinations.push(path.join(home, ".gemini", "config", "skills", "velomap", "SKILL.md"));
    }
    if (agent === "all" || agent === "claude") {
      destinations.push(path.join(home, ".claude", "skills", "velomap", "SKILL.md"));
    }
    if (agent === "all" || agent === "codex") {
      destinations.push(path.join(home, ".codex", "skills", "velomap", "SKILL.md"));
    }
    if (agent === "all" || agent === "cursor") {
      destinations.push(path.join(home, ".cursor", "skills", "velomap", "SKILL.md"));
    }
  } else {
    if (agent === "all" || agent === "antigravity" || agent === "cursor" || agent === "codex") {
      destinations.push(path.join(absTarget, ".agents", "skills", "velomap", "SKILL.md"));
    }
    if (agent === "all" || agent === "claude") {
      destinations.push(path.join(absTarget, ".claude", "skills", "velomap", "SKILL.md"));
    }
  }

  for (const dest of destinations) {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, content);
    console.log(`[velomap] Installed SKILL.md -> ${dest}`);
  }
}

function openBrowser(filePath) {
  const cmd =
    process.platform === "win32"
      ? `start "" "${filePath}"`
      : process.platform === "darwin"
        ? `open "${filePath}"`
        : `xdg-open "${filePath}"`;
  exec(cmd);
}

const args = process.argv.slice(2);
if (args.includes("--version") || args.includes("-v")) {
  const pkg = JSON.parse(fs.readFileSync(path.join(PKG_ROOT, "package.json"), "utf8"));
  console.log(`velomap v${pkg.version}`);
  process.exit(0);
}

const cmd = args[0] || "scan";
const target = args[1] && !args[1].startsWith("-") ? args[1] : ".";
const quiet = args.includes("--quiet");
const asJson = args.includes("--json");
const globalInstall = args.includes("--global") || args.includes("-g");
const agentIdx = args.indexOf("--agent");
const agent = agentIdx !== -1 && args[agentIdx + 1] ? args[agentIdx + 1] : "all";

switch (cmd) {
  case "scan":
    writeOutputs(target, { incremental: false, quiet });
    break;
  case "update":
    writeOutputs(target, { incremental: true, quiet });
    break;
  case "open": {
    const htmlPath = path.join(path.resolve(target), ".velomap", "knowledge_graph.html");
    if (!fs.existsSync(htmlPath)) {
      writeOutputs(target, { incremental: false, quiet });
    }
    openBrowser(htmlPath);
    break;
  }
  case "install-skill":
    installSkill(target, { globalInstall, agent });
    break;
  case "summary": {
    const jsonPath = path.join(path.resolve(target), ".velomap", "knowledge_graph.json");
    const data = fs.existsSync(jsonPath)
      ? JSON.parse(fs.readFileSync(jsonPath, "utf8"))
      : writeOutputs(target, { incremental: true, quiet: true }).publicGraph;
    if (asJson) {
      console.log(JSON.stringify(data.stats, null, 2));
    } else {
      console.log(`${data.rootName}: ${data.stats.totalFiles} files, ${data.stats.totalEdges} edges`);
      console.log("Languages:", data.stats.languages);
    }
    break;
  }
  case "init-hook": {
    const gitHooks = path.join(path.resolve(target), ".git", "hooks");
    if (!fs.existsSync(gitHooks)) {
      console.error("[velomap] No .git/hooks directory found here.");
      process.exit(1);
    }
    const hookFile = path.join(gitHooks, "post-commit");
    fs.writeFileSync(hookFile, "#!/bin/sh\nnpx velomap update --quiet || vmap update --quiet\n", { mode: 0o755 });
    console.log(`[velomap] Installed post-commit auto-update hook at ${hookFile}`);
    break;
  }
  case "watch": {
    const absDir = path.resolve(target);
    writeOutputs(absDir, { incremental: true, quiet });
    console.log(`[velomap] Watching ${absDir} for changes (Ctrl+C to stop)...`);
    let timer = null;
    fs.watch(absDir, { recursive: true }, (_ev, filename) => {
      if (!filename || filename.includes(".velomap") || filename.includes("node_modules") || filename.includes("target") || filename.includes(".git")) {
        return;
      }
      clearTimeout(timer);
      timer = setTimeout(() => writeOutputs(absDir, { incremental: true, quiet: false }), 250);
    });
    break;
  }
  default:
    console.log(`VeloMap (vmap) — Zero-API Project Knowledge Graph

Usage:
  velomap scan [path]                          Scan repo and generate .velomap/ artifacts
  velomap update [path]                        Fast incremental re-scan (changed files only)
  velomap open [path]                          Open interactive knowledge_graph.html
  velomap watch [path]                         Watch files and auto-update graph
  velomap summary [path] [--json]              Print file/edge/language summary
  velomap init-hook [path]                     Install git post-commit auto-update hook
  velomap install-skill [path] [--global]      Install SKILL.md for AI coding agents`);
}
