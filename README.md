# VeloMap (`vmap`) — Zero-API Project Knowledge Graph

Scan **any** repository in one command to generate an interactive **Knowledge Graph**, **Workflow Map**, and **Plain-English File Explorer** — **100% offline with zero AI/LLM API keys**.

## Quickstart

```bash
# 1. Scan any project root
npx velomap scan .
# or using the short alias:
vmap scan .

# 2. Open the interactive Knowledge Graph in your browser
vmap open .

# 3. Incremental 1-command update (re-parses only changed files)
vmap update .

# 4. Watch mode (auto-updates whenever files change)
vmap watch .

# 5. Install git post-commit auto-update hook
vmap init-hook .
```

### Windows Fallback (No `npx` needed)
```powershell
.\scripts\velomap.ps1 scan .
.\scripts\velomap.ps1 open .
```

## What It Generates (`.velomap/`)
- `knowledge_graph.json` — Normalized graph of files, languages, architectural layers, symbols, plain-English summaries, and typed edges (`imports`, `tests`, `configures`).
- `WORKFLOW.md` — Auto-generated architecture overview, Mermaid dependency diagram, and "Where to Edit" reference table.
- `knowledge_graph.html` — Self-contained interactive visual graph. Click any file node to highlight all incoming/outgoing connections and read a **1-paragraph plain-English explanation** in the side panel.
