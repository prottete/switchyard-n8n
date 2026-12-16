"use strict";
const fs = require("node:fs");
const { classify, collect } = require("./pipeline");

function replay(batch) {
  const groups = classify(batch);
  return ["review", "digest", "quarantine"].map(lane => collect(groups, lane));
}

if (require.main === module) {
  const batch = process.argv[2] ? JSON.parse(fs.readFileSync(process.argv[2], "utf8")) : require("./sample.json");
  if (!Array.isArray(batch)) throw new TypeError("Expected an array");
  console.log(JSON.stringify(replay(batch), null, 2));
}
module.exports = { replay };
