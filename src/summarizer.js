/**
 * Deterministic Zero-API Plain-English 1-Paragraph Summarizer.
 * Generates a natural, jargon-free 3-4 sentence explanation for every file
 * using its architectural layer, leading doc comment, public symbols, and graph edges.
 */

const LAYER_DESCRIPTIONS = {
  entrypoint: "serves as an application entry point that initializes core services and starts execution",
  ui: "renders interactive user interface screens, controls, and visual state",
  core: "implements core business logic, data structures, and domain processing",
  platform: "bridges the application with OS-level hardware, input hooks, or native system APIs",
  api: "handles external requests, routing, and service endpoints",
  storage: "manages persistent configuration, profiles, or saved state on disk",
  test: "verifies expected behavior and edge cases through automated tests",
  config: "defines build settings, dependencies, or automation workflows for the project",
  docs: "documents architecture, usage instructions, or design decisions for contributors",
};

export function enrichPlainEnglishSummaries(graph) {
  const nodeMap = new Map(graph.nodes.map((n) => [n.id, n]));
  const incomingMap = new Map();
  const outgoingMap = new Map();

  for (const edge of graph.edges) {
    if (!outgoingMap.has(edge.from)) outgoingMap.set(edge.from, []);
    outgoingMap.get(edge.from).push(edge.to);

    if (!incomingMap.has(edge.to)) incomingMap.set(edge.to, []);
    incomingMap.get(edge.to).push(edge.from);
  }

  for (const node of graph.nodes) {
    const incoming = incomingMap.get(node.id) || [];
    const outgoing = outgoingMap.get(node.id) || [];
    const roleDesc = LAYER_DESCRIPTIONS[node.layer] || LAYER_DESCRIPTIONS.core;

    const sentences = [];

    // Sentence 1: Purpose & Docstring
    if (node.doc && node.doc.length > 12) {
      const cleanDoc = node.doc.replace(/\s+/g, " ").replace(/\.$/, "");
      sentences.push(`${node.label} (${node.language}) ${roleDesc}: ${cleanDoc}.`);
    } else {
      sentences.push(`${node.label} is a ${node.language} file in the ${node.layer} layer that ${roleDesc}.`);
    }

    // Sentence 2: Public symbols
    if (node.symbols && node.symbols.length > 0) {
      const shown = node.symbols.slice(0, 5).join(", ");
      const extra = node.symbols.length > 5 ? ` (and ${node.symbols.length - 5} more)` : "";
      sentences.push(`It exposes key symbols including ${shown}${extra}.`);
    }

    // Sentence 3: Connections
    if (incoming.length > 0 || outgoing.length > 0) {
      const parts = [];
      if (outgoing.length > 0) {
        const names = outgoing.slice(0, 3).map((id) => nodeMap.get(id)?.label || id).join(", ");
        parts.push(`depends on ${outgoing.length} file(s) (${names})`);
      }
      if (incoming.length > 0) {
        const names = incoming.slice(0, 3).map((id) => nodeMap.get(id)?.label || id).join(", ");
        parts.push(`is used by ${incoming.length} file(s) (${names})`);
      }
      sentences.push(`In the dependency graph, it ${parts.join(" and ")}.`);
    } else {
      sentences.push(`It currently stands as an independent ${node.layer} file with ${node.loc} lines.`);
    }

    node.summary_en = sentences.join(" ");
  }

  return graph;
}
