/**
 * Deterministic Zero-API Plain-English 1-Paragraph Summarizer.
 * Produces an easy-to-read, everyday-English 1-paragraph explanation for every file
 * without requiring any LLM API key.
 */

const FRIENDLY_LAYER = {
  entrypoint: "is one of the starting points of the project, responsible for launching the app and wiring everything together",
  ui: "is part of the visual interface, responsible for what the user sees and clicks on screen",
  core: "handles the core logic behind the scenes, processing data and coordinating features",
  platform: "connects the software to the operating system and hardware devices",
  api: "handles incoming requests, routing, and communication between services",
  storage: "saves and loads user settings, profiles, or application data on disk",
  test: "runs automated checks to make sure the rest of the codebase works without bugs",
  config: "stores project settings, dependencies, or build instructions",
  docs: "contains written guides and documentation to help people understand the project",
};

const EDIT_HINTS = {
  entrypoint: "You would open this file when changing how the program starts up or shuts down.",
  ui: "You would edit this file to change how this screen looks, feels, or responds to clicks.",
  core: "You would edit this file to change the underlying rules, calculations, or feature behavior.",
  platform: "You would edit this file when fixing OS-specific behavior, keyboard/mouse hooks, or hardware support.",
  api: "You would edit this file when adding or updating endpoints and request handling.",
  storage: "You would edit this file when changing what gets saved to disk or how files are loaded.",
  test: "You would edit this file when adding new test cases or verifying bug fixes.",
  config: "You would edit this file when adding new libraries, scripts, or build options.",
  docs: "You would edit this file when updating instructions or explanations for users and contributors.",
};

function cleanDocSnippet(raw) {
  if (!raw) return "";
  return raw
    .replace(/\/\/[!/]?\s*/g, "")
    .replace(/\/\*+|\*+\//g, "")
    .replace(/^\s*[-*#]+\s*/gm, "")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\.$/, "");
}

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
    const roleText = FRIENDLY_LAYER[node.layer] || FRIENDLY_LAYER.core;
    const editHint = EDIT_HINTS[node.layer] || EDIT_HINTS.core;

    const sentences = [];

    // Sentence 1: Friendly plain-English intro
    const doc = cleanDocSnippet(node.doc);
    if (doc.length >= 16 && doc.length <= 160 && !doc.includes("http")) {
      sentences.push(
        `${node.label} ${roleText} — specifically: ${doc.charAt(0).toLowerCase() + doc.slice(1)}.`
      );
    } else {
      sentences.push(`${node.label} ${roleText}.`);
    }

    // Sentence 2: Key pieces inside
    if (node.symbols && node.symbols.length > 0) {
      const shown = node.symbols.slice(0, 4).join(", ");
      const extra = node.symbols.length > 4 ? `, and ${node.symbols.length - 4} more` : "";
      sentences.push(`Inside, it provides building blocks such as ${shown}${extra}.`);
    }

    // Sentence 3: How it connects
    if (outgoing.length > 0 && incoming.length > 0) {
      const outNames = outgoing.slice(0, 2).map((id) => nodeMap.get(id)?.label || id).join(" and ");
      const inNames = incoming.slice(0, 2).map((id) => nodeMap.get(id)?.label || id).join(" and ");
      sentences.push(
        `It relies on ${outgoing.length} file(s) (like ${outNames}) and is used by ${incoming.length} file(s) (like ${inNames}).`
      );
    } else if (outgoing.length > 0) {
      const outNames = outgoing.slice(0, 3).map((id) => nodeMap.get(id)?.label || id).join(", ");
      sentences.push(`To do its job, it pulls in ${outgoing.length} file(s) including ${outNames}.`);
    } else if (incoming.length > 0) {
      const inNames = incoming.slice(0, 3).map((id) => nodeMap.get(id)?.label || id).join(", ");
      sentences.push(`Other parts of the project (${inNames}) depend on this file.`);
    } else {
      sentences.push(`It works on its own without directly importing other project files (${node.loc} lines).`);
    }

    // Sentence 4: Practical edit hint
    sentences.push(editHint);

    node.summary_en = sentences.join(" ");
  }

  return graph;
}
