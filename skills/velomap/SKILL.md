---
name: velomap
description: Scan any project root into an offline Knowledge Graph, Workflow map, and interactive HTML explorer with 1-paragraph plain-English file explanations — zero AI API keys required.
---

# VeloMap (`vmap`) — Project Knowledge Graph Skill

## When to Use
- Before exploring a multi-file or multi-language codebase, check `.velomap/knowledge_graph.json`.
- After editing files, keep the graph synced in one command.

## Commands
```bash
# Scan a repository (creates .velomap/knowledge_graph.json, WORKFLOW.md, knowledge_graph.html)
npx velomap scan .

# Fast incremental update (only re-parses changed files)
npx velomap update .

# Open interactive graph in browser
npx velomap open .

# Print compact JSON or CLI summary
npx velomap summary . --json
```

## Windows / Offline Fallback
If `npx` is unavailable or blocked:
```powershell
.\scripts\velomap.ps1 scan .
.\scripts\velomap.ps1 update .
```
