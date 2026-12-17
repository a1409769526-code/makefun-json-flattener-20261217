import fs from 'node:fs';
import path from 'node:path';

const SPECIAL = /[",\r\n]/;

function csvEscape(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') {
    return SPECIAL.test(value) ? '"' + value.replaceAll('"', '""') + '"' : value;
  }
  if (typeof value === 'object') {
    const s = JSON.stringify(value);
    return SPECIAL.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
  }
  return String(value);
}

function flattenInto(obj, prefix, rowVals, colIndex, cols) {
  for (const k in obj) {
    const v = obj[k];
    const key = prefix === '' ? k : prefix + '.' + k;
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      flattenInto(v, key, rowVals, colIndex, cols);
    } else {
      let id = colIndex.get(key);
      if (id === undefined) {
        id = cols.length;
        colIndex.set(key, id);
        cols.push(key);
      }
      rowVals[id] = csvEscape(v);
    }
  }
}

function flattenRows(data) {
  const cols = [];
  const colIndex = new Map();
  const rows = [];
  for (let r = 0; r < data.length; r++) {
    const obj = data[r];
    const rowVals = [];
    if (obj !== null && typeof obj === 'object' && !Array.isArray(obj)) {
      flattenInto(obj, '', rowVals, colIndex, cols);
    }
    rows.push(rowVals);
  }
  const sortedNames = cols.slice().sort();
  const sortedIds = sortedNames.map((name) => colIndex.get(name));
  const out = [sortedNames.map(csvEscape).join(',')];
  const ncols = sortedIds.length;
  for (let r = 0; r < rows.length; r++) {
    const vals = rows[r];
    if (ncols === 0) {
      out.push('');
      continue;
    }
    const fields = new Array(ncols);
    for (let j = 0; j < ncols; j++) {
      const v = vals[sortedIds[j]];
      fields[j] = v === undefined ? '' : v;
    }
    out.push(fields.join(','));
  }
  return out.join('\n') + '\n';
}

function resolvePaths(argv) {
  const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
  if (argv.length >= 2) {
    return [argv[0], argv[1]];
  }
  if (argv.length === 1) {
    const arg = argv[0];
    const candidate = path.join(inDir, arg + '.in');
    if (fs.existsSync(candidate)) {
      return [candidate, path.join(outDir, arg + '.out')];
    }
    if (fs.existsSync(arg)) {
      const base = path.basename(arg).replace(/\.in$/, '');
      return [arg, path.join(outDir, base + '.out')];
    }
    return [candidate, path.join(outDir, arg + '.out')];
  }
  return [null, null];
}

function readStdin() {
  return fs.readFileSync(0, 'utf8');
}

function main() {
  const [inPath, outPath] = resolvePaths(process.argv.slice(2));
  if (inPath === null) {
    const input = readStdin();
    const data = JSON.parse(input);
    process.stdout.write(flattenRows(data));
    return;
  }
  const input = fs.readFileSync(inPath, 'utf8');
  const data = JSON.parse(input);
  const result = flattenRows(data);
  const parent = path.dirname(outPath);
  if (parent) fs.mkdirSync(parent, { recursive: true });
  fs.writeFileSync(outPath, result, 'utf8');
}

main();