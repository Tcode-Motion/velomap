---
name: velomap
description: >-
  Scan any local repository into an offline Knowledge Graph (.velomap/knowledge_graph.json),
  architecture map (WORKFLOW.md), and interactive force-directed HTML viewer (knowledge_graph.html)
  with plain-English 1-paragraph file explanations — zero AI API keys required. Use whenever exploring
  an unfamiliar codebase, mapping dependencies, finding where a feature lives, or updating repo graphs.
---

# VeloMap (`vmap`) — Zero-API Project Knowledge Graph Skill

## Purpose
Instead of reading dozens of source files to understand how a repository fits together, use **VeloMap** to build a factual, deterministic dependency graph and plain-English file index in under a second.

## Workflow
1. **Check for an existing graph**:
   - Look for `.velomap/knowledge_graph.json` at the repository root.
2. **Generate or update the graph in 1 command**:
   - First-time scan:
     ```bash
     npx velomap scan .
     ```
   - Incremental update after editing files (uses SHA-256 cache):
     ```bash
     npx velomap update .
     ```
   - If `npx` is unavailable or blocked:
     - Global/local CLI: `vmap update .` or `velomap update .`
     - Windows PowerShell: `.\scripts\velomap.ps1 update .`
     - macOS/Linux Bash: `./scripts/velomap.sh update .`
3. **Inspect dependencies & plain-English summaries**:
   - Query `.velomap/knowledge_graph.json` for `nodes` (`id`, `language`, `layer`, `symbols`, `summary_en`) and `edges` (`from`, `to`, `type`).
   - Read `.velomap/WORKFLOW.md` for the Mermaid architecture diagram and "Where to Edit" table.
4. **Open visual explorer (for the user)**:
   ```bash
   npx velomap open .
   ```
5. **Keep synced automatically**:
   - After completing multi-file refactors, run `npx velomap update . --quiet` (or install the git hook once via `npx velomap init-hook .`).
