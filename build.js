"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { classify, collect } = require("./pipeline");

function build(sample) {
  if (!Array.isArray(sample)) throw new TypeError("Expected an array");
  const nodes = [];
  const connections = {};
  function node(name, x, y, code, note) {
    const id = "f7e8b641-6879-49c3-bdb2-a9cfa76033b" + nodes.length;
    const parameters = code ? { mode: "runOnceForAllItems", jsCode: code } : {};
    nodes.push({
      id, name, parameters, position: [x, y],
      type: code ? "n8n-nodes-base.code" : "n8n-nodes-base.manualTrigger",
      typeVersion: code ? 2 : 1,
      ...(note ? { notesInFlow: true, notes: note } : {}),
    });
    return name;
  }
  function connect(source, ...targets) {
    connections[source] = { main: [targets.map(node => ({ node, type: "main", index: 0 }))] };
  }
  const start = node("Run sample", 0, 200);
  const input = node("Load findings", 240, 200,
    "const batch = " + JSON.stringify(sample, null, 2) + ";\nreturn [{json: {batch}}];",
    "Replace only this node to use a different data source.");
  const router = node("Validate and group", 500, 200,
    classify.toString() + "\nconst data = $input.first().json.batch;\n" +
    'if (!Array.isArray(data)) throw new Error("Expected batch array");\n' +
    "return [{json: {groups: classify(data)}}];");
  const lanes = ["review", "digest", "quarantine"].map((lane, i) =>
    node(["Human review", "Daily digest", "Quarantine"][i], 800, i * 200,
      collect.toString() + "\nreturn [{json: collect($input.first().json.groups, " +
      JSON.stringify(lane) + ")}];"));
  connect(start, input);
  connect(input, router);
  connect(router, ...lanes);
  return { name: "Switchyard | Local findings triage", active: false, nodes, connections,
    settings: { executionOrder: "v1" }, pinData: {}, tags: [] };
}

if (require.main === module) {
  const workflow = build(require("./sample.json"));
  fs.writeFileSync(path.join(__dirname, "switchyard.json"), JSON.stringify(workflow, null, 2) + "\n");
}
module.exports = { build };
