/**
 * Generates WORKFLOW.md with language stats, a Mermaid architecture diagram,
 * and a "Where to Edit" reference table.
 */
export function generateWorkflowMarkdown(graph) {
  const langLines = Object.entries(graph.stats.languages)
    .sort((a, b) => b[1] - a[1])
    .map(([lang, count]) => `| ${lang} | ${count} |`)
    .join("\n");

  const entrypoints = graph.nodes.filter((n) => n.layer === "entrypoint");
  const topEdges = graph.edges.slice(0, 24);

  const safeId = (s) => s.replace(/[^A-Za-z0-9_]/g, "_");
  const mermaidLines = topEdges
    .map((e) => `    ${safeId(e.from)}["${e.from}"] -->|${e.type}| ${safeId(e.to)}["${e.to}"]`)
    .join("\n");

  const keyFiles = graph.nodes
    .filter((n) => ["entrypoint", "ui", "core", "platform", "storage"].includes(n.layer))
    .slice(0, 25)
    .map((n) => `| \`${n.id}\` | ${n.language} | ${n.layer} | ${n.summary_en.replace(/\|/g, "\\|")} |`)
    .join("\n");

  return `# ${graph.rootName} — Project Knowledge Graph & Workflow

> Generated automatically by **VeloMap (\`vmap\`)** at ${graph.scannedAt} (Offline Zero-API Mode).

## Overview
- **Total Files Indexed**: ${graph.stats.totalFiles}
- **Dependency Edges**: ${graph.stats.totalEdges}
- **Entry Points**: ${entrypoints.map((e) => `\`${e.id}\``).join(", ") || "None detected"}

## Languages Detected
| Language | Files |
|---|---|
${langLines}

## Architecture Flow
\`\`\`mermaid
flowchart LR
${mermaidLines || '    root["Repository Root"]'}
\`\`\`

## Where to Edit (Plain-English Guide)
| File | Language | Layer | What It Does |
|---|---|---|---|
${keyFiles}
`;
}
