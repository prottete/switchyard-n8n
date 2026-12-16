const test = require("node:test");
const assert = require("node:assert/strict");
const { build } = require("./build");
const { replay } = require("./replay");
const sample = require("./sample.json");
const workflow = require("./switchyard.json");

test("the checked-in export matches the builder", () => {
  assert.deepEqual(workflow, build(sample));
});
test("high priority, digest, quarantine and duplicate counts", () => {
  assert.deepEqual(replay(sample).map(x => [x.unique, x.received]), [[3, 4], [2, 2], [0, 0]]);
});
test("an ID conflict removes both records from routing", () => {
  const [review, digest, bad] = replay([sample[0], { ...sample[0], severity: "low" }]);
  assert.equal(review.unique + digest.unique, 0);
  assert.equal(bad.received, 2);
});
test("malformed input is quarantined without copying its contents", () => {
  const result = replay([{ private: "never copy" }, null, 17, { ...sample[0], id: "" }]);
  assert.equal(result[2].received, 4);
  assert.ok(!JSON.stringify(result).includes("never copy"));
});
test("empty input still produces all three summaries", () => {
  assert.deepEqual(replay([]).map(x => x.unique), [0, 0, 0]);
});
test("same id from another source is independent", () => {
  const items = [sample[0], { ...sample[0], source: "kernelscope" }];
  assert.equal(replay(items)[0].unique, 2);
});
test("execute local builder output with the n8n input contract", () => {
  // Only run this repository's own generated code. Never evaluate third-party exports.
  const { nodes, connections } = build(sample);
  const outputs = new Map();
  const ends = [];
  for (const node of nodes) {
    if (node.type.endsWith("manualTrigger")) {
      outputs.set(node.name, [{ json: {} }]);
      continue;
    }
    const parent = Object.keys(connections).find(k =>
      connections[k].main[0].some(target => target.node === node.name));
    const result = new Function("$input", node.parameters.jsCode)({
      first: () => outputs.get(parent)[0],
    });
    outputs.set(node.name, result);
    if (!connections[node.name]) ends.push(result[0].json);
  }
  assert.deepEqual(ends, replay(sample));
});
