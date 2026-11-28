import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { scanRepository } from "../src/scanner.js";
import { enrichPlainEnglishSummaries } from "../src/summarizer.js";
import { generateWorkflowMarkdown } from "../src/workflow_md.js";
import { generateInteractiveHtml } from "../src/html_viewer.js";

test("scanRepository scans NOTY Mouse polyglot repo and builds connected graph", () => {
  const repoRoot = path.resolve(import.meta.dirname, "..", "..");
  const first = scanRepository(repoRoot);
  assert.ok(first.stats.totalFiles > 20, "expected >20 files in NOTY Mouse");
  assert.ok(first.stats.totalEdges > 10, "expected >10 edges in NOTY Mouse");
  assert.ok(first.stats.languages.rust > 5, "expected Rust files detected");

  const enriched = enrichPlainEnglishSummaries(first);
  const appNode = enriched.nodes.find((n) => n.id.endsWith("apps/desktop/src/app.rs"));
  assert.ok(appNode, "expected apps/desktop/src/app.rs in graph");
  assert.ok(
    appNode.summary_en.length > 40,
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
