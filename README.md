# VeloMap (`vmap`)

[![Node.js >= 18](https://img.shields.io/badge/node-%3E%3D18.0.0-3fb950?style=flat-square&logo=node.js)](https://nodejs.org/)
[![License: MIT](https://img.shields.io/badge/license-MIT-38bdf8?style=flat-square)](./LICENSE)
[![Zero AI API](https://img.shields.io/badge/AI%20API-Not%20Required-a78bfa?style=flat-square)](#)
[![CI](https://github.com/Tcode-Motion/velomap/actions/workflows/ci.yml/badge.svg)](https://github.com/Tcode-Motion/velomap/actions/workflows/ci.yml)

**Turn any repository into an interactive Knowledge Graph, Architecture Workflow, and Plain-English File Explorer in 1 command — 100% offline with zero AI API keys.**

---

## Features
- **Zero-API, 100% Offline**: No OpenAI, Gemini, or Anthropic keys needed. Zero external npm runtime dependencies.
- **Force-Directed Physics Graph (`knowledge_graph.html`)**: Interactive 60 FPS canvas with architectural layer halos (`Entry`, `UI`, `Core`, `Platform`, `Storage`, `Test`, `Config`, `Docs`), curved directional edges, collision-free labels, and auto-fit ego-networks.
- **Plain-English 1-Paragraph Explainer**: Click any file node to see all incoming/outgoing connections and read a clear 1-paragraph explanation of what it does and when to edit it.
- **Omnibox Search**: Instantly filter by file name, folder path, function/symbol, language, layer, or topic.
- **Incremental Auto-Update**: SHA-256 caching updates `.velomap/` in milliseconds (`vmap update .` or automatic `post-commit` git hook).
- **Multi-Language Support**: Rust, TypeScript, JavaScript, Python, Go, Java, Kotlin, C/C++, C#, SQL, Markdown, TOML, YAML, JSON, PowerShell, Shell.

---

## One-Liner Quickstart (All OSes)

### Run Anywhere via `npx` (Zero Install)
```bash
npx github:Tcode-Motion/velomap scan . && npx github:Tcode-Motion/velomap open .
```
*(Or once published to npm: `npx velomap scan . && npx velomap open .`)*

### Install Globally (Windows / macOS / Linux)
```bash
npm install -g github:Tcode-Motion/velomap
```
Then run from any project root using **`velomap`** or the short alias **`vmap`**:
```bash
vmap scan .        # Build .velomap/knowledge_graph.json, WORKFLOW.md, knowledge_graph.html
vmap open .        # Open interactive graph in your browser
vmap update .      # Fast incremental update (only re-parses changed files)
vmap watch .       # Auto-update on every file save
vmap init-hook .   # Auto-update on every git commit
```

### Offline / No-`npx` Wrapper Scripts
**Windows (PowerShell):**
```powershell
irm https://raw.githubusercontent.com/Tcode-Motion/velomap/main/scripts/velomap.ps1 -OutFile velomap.ps1; .\velomap.ps1 scan .
```
**macOS / Linux (Bash):**
```bash
git clone https://github.com/Tcode-Motion/velomap.git && ./velomap/scripts/velomap.sh scan .
```

---

## Copy-Paste Prompt for Any AI Agent
Paste this single message into **Antigravity, Claude Code, Cursor, Windsurf, or Codex** in any project:

> Install the `velomap` skill from `https://github.com/Tcode-Motion/velomap` (run `npx github:Tcode-Motion/velomap install-skill .` and `npx github:Tcode-Motion/velomap scan .`), then open `.velomap/knowledge_graph.html` or summarize the project architecture from `.velomap/knowledge_graph.json`.

---

## Install as a Skill or Plugin (All Coding Agents & IDEs)

### 1-Command `npx` Skill Installer
```bash
# Install into the current project (.agents/skills/velomap & .claude/skills/velomap)
npx github:Tcode-Motion/velomap install-skill .

# Install globally for all projects (Antigravity, Claude Code, Cursor, Codex)
npx github:Tcode-Motion/velomap install-skill --global
```

| Agent / IDE | Install Location | How It Loads |
|---|---|---|
| **Antigravity** | `.agents/skills/velomap/SKILL.md` or `~/.gemini/config/skills/velomap/SKILL.md` | Auto-discovered as a Skill; or add `velomap/` via `plugin.json` |
| **Claude Code** | `.claude/skills/velomap/SKILL.md` or `~/.claude/skills/velomap/SKILL.md` | Auto-discovered Skill & Plugin (`plugin.json`) |
| **Cursor / Windsurf** | `.agents/skills/velomap/SKILL.md` or `~/.cursor/skills/velomap/SKILL.md` | Auto-discovered agent skill |
| **OpenAI Codex CLI** | `.agents/skills/velomap/SKILL.md` or `~/.codex/skills/velomap/SKILL.md` | Auto-discovered skill |
| **VS Code / GitHub Actions** | `.github/workflows/ci.yml` | Run `vmap update .` in CI or via `vmap init-hook .` |

---

## Generated Artifacts (`.velomap/`)
| File | Purpose |
|---|---|
| `knowledge_graph.json` | Machine-readable nodes (`symbols`, `layer`, `summary_en`) and typed edges (`imports`, `tests`, `configures`) |
| `WORKFLOW.md` | Auto-generated Markdown overview, Mermaid architecture flowchart, and "Where to Edit" table |
| `knowledge_graph.html` | Self-contained offline interactive graph viewer |
| `cache.json` | SHA-256 file cache for sub-second incremental updates |

## License
MIT © [Tcode-Motion](https://github.com/Tcode-Motion/velomap)
