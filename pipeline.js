"use strict";

// These functions are self-contained so the same logic runs inside n8n and Node.
function classify(rows) {
  const groups = new Map();
  const invalid = [];
  const token = /^[a-zA-Z0-9._-]{1,96}$/;
  for (const [index, row] of rows.entries()) {
    const valid = row && typeof row === "object" && !Array.isArray(row)
      && Object.keys(row).sort().join(",") === "id,severity,source,summary"
      && typeof row.id === "string" && token.test(row.id)
      && ["eventloom", "kernelscope"].includes(row.source)
      && ["high", "medium", "low"].includes(row.severity)
      && typeof row.summary === "string" && row.summary.trim() && row.summary.length <= 500;
    if (!valid) {
      invalid.push({ lane: "quarantine", index, reason: "Invalid fields" });
      continue;
    }
    const key = row.source + ":" + row.id;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  const result = [];
  for (const [key, members] of groups) {
    const first = members[0];
    const count = members.length;
    if (members.some(r => r.severity !== first.severity || r.summary !== first.summary)) {
      result.push({ lane: "quarantine", key, count, reason: "Conflicting evidence" });
    } else {
      const lane = first.severity === "high" ? "review" : "digest";
      result.push({ lane, key, count, severity: first.severity, summary: first.summary });
    }
  }
  return result.concat(invalid);
}

function collect(rows, lane) {
  const entries = rows.filter(row => row.lane === lane);
  return { lane, unique: entries.length, received: entries.reduce((n, x) => n + (x.count || 1), 0), entries };
}

module.exports = { classify, collect };
