import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";

function flatten(row, prefix, out, cols) {
  for (const k in row) {
    const v = row[k];
    const key = prefix ? prefix + "." + k : k;
    if (v !== null && typeof v === "object" && !Array.isArray(v)) {
      flatten(v, key, out, cols);
    } else {
      out.set(key, v);
      cols.add(key);
    }
  }
}

function cell(v) {
  if (v === undefined || v === null) return "";
  let s;
  if (typeof v === "string") s = v;
  else if (typeof v === "number" || typeof v === "boolean") return String(v);
  else s = JSON.stringify(v);
  if (s.includes(",") || s.includes('"') || s.includes("\n") || s.includes("\r")) {
    return '"' + s.replaceAll('"', '""') + '"';
  }
  return s;
}

function solve(text) {
  const rows = JSON.parse(text);
  const cols = new Set();
  const flat = new Array(rows.length);
  for (let i = 0; i < rows.length; i++) {
    const out = new Map();
    flatten(rows[i], "", out, cols);
    flat[i] = out;
  }
  const names = [...cols].sort();
  const lines = new Array(rows.length + 1);
  lines[0] = names.map(cell).join(",");
  for (let i = 0; i < rows.length; i++) {
    const out = flat[i];
    const parts = new Array(names.length);
    for (let j = 0; j < names.length; j++) parts[j] = cell(out.get(names[j]));
    lines[i + 1] = parts.join(",");
  }
  return lines.join("\n") + "\n";
}

let input = null;
let output = null;
if (existsSync("/input")) {
  for (const f of readdirSync("/input")) {
    if (f.endsWith(".in")) {
      input = "/input/" + f;
      output = "/output/" + f.slice(0, -3) + ".out";
      break;
    }
  }
}
if (input) {
  writeFileSync(output, solve(readFileSync(input, "utf8")));
} else {
  process.stdout.write(solve(readFileSync(0, "utf8")));
}
