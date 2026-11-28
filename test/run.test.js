import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { scanRepository } from "../src/scanner.js";
import { enrichPlainEnglishSummaries } from "../src/summarizer.js";
import { generateWorkflowMarkdown } from "../src/workflow_md.js";
import { generateInteractiveHtml } from "../src/html_viewer.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test("scanRepository scans VeloMap repository and builds connected graph", () => {
  const repoRoot = path.resolve(__dirname, "..");
  const first = scanRepository(repoRoot);
  assert.ok(first.stats.totalFiles >= 8, `expected >= 8 files, got ${first.stats.totalFiles}`);
  assert.ok(first.stats.totalEdges >= 4, `expected >= 4 edges, got ${first.stats.totalEdges}`);
  assert.ok(first.stats.languages.javascript >= 5, "expected JavaScript files detected");

  const enriched = enrichPlainEnglishSummaries(first);
  const cliNode = enriched.nodes.find((n) => n.id.endsWith("bin/velomap.js"));
  assert.ok(cliNode, "expected bin/velomap.js in graph");
  assert.ok(
    cliNode.summary_en.length > 40,
    "expected plain-English 1-paragraph summary"
  );

  // Incremental cache hit test
  const second = scanRepository(repoRoot, { previousCache: first.cache });
  assert.equal(second.stats.cacheHits, first.stats.totalFiles);

  // Output generators
  const md = generateWorkflowMarkdown(enriched);
  assert.ok(md.includes("```mermaid"));
  const html = generateInteractiveHtml(enriched);
  assert.ok(html.includes("VeloMap (vmap)"));
  assert.ok(html.includes("What This File Does (Plain English)"));
});
