#!/usr/bin/env node
// Hash every file in a probe bundle and check that ledger anchors exist.
// Usage: node hash-bundle.mjs <bundle-dir>            write hashes.txt, check ledger anchors
//        node hash-bundle.mjs <bundle-dir> --verify   compare files with an existing hashes.txt
// Exit 1 if a ledger anchor under captures/ or replay/ is missing, a pass row has no anchor,
// or (with --verify) a file differs from hashes.txt.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const dir = process.argv[2];
if (!dir || !existsSync(dir)) {
  console.error('usage: hash-bundle.mjs <bundle-dir>');
  process.exit(2);
}

const verify = process.argv.includes('--verify');
const files = [];
(function walk(d) {
  for (const name of readdirSync(d).sort()) {
    const p = join(d, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (name !== 'hashes.txt') files.push(p);
  }
})(dir);

const lines = files.map((p) => {
  const sum = createHash('sha256').update(readFileSync(p)).digest('hex');
  return `${sum}  ${relative(dir, p)}`;
});
if (verify) {
  if (!existsSync(join(dir, 'hashes.txt'))) { console.error('no hashes.txt to verify against'); process.exit(2); }
  const old = new Map(readFileSync(join(dir, 'hashes.txt'), 'utf8').trim().split('\n').map((l) => [l.slice(66), l.slice(0, 64)]));
  const now = new Map(lines.map((l) => [l.slice(66), l.slice(0, 64)]));
  const bad = [...old].filter(([f, h]) => now.get(f) !== h).map(([f]) => f);
  console.log(`verified ${old.size - bad.length}/${old.size} files`);
  if (bad.length) { console.error(`changed or missing since hashing:\n  ${bad.join('\n  ')}`); process.exit(1); }
  process.exit(0);
}
writeFileSync(join(dir, 'hashes.txt'), lines.join('\n') + '\n');
console.log(`hashed ${files.length} files -> hashes.txt`);

const ledgerPath = join(dir, 'ledger.md');
if (!existsSync(ledgerPath)) {
  console.error('missing ledger.md');
  process.exit(1);
}
const ledger = readFileSync(ledgerPath, 'utf8');
const refs = new Set(ledger.match(/(?:captures|replay)\/[\w.\-\/]+[\w]/g) ?? []);
const missing = [...refs].filter((r) => !existsSync(join(dir, r)));
let passNoAnchor = 0;
for (const row of ledger.split('\n')) {
  const cells = row.split('|').map((c) => c.trim());
  if (cells.includes('pass') && !/(captures|replay)\//.test(row)) passNoAnchor++;
}
if (missing.length) console.error(`ledger points to missing files:\n  ${missing.join('\n  ')}`);
if (passNoAnchor) console.error(`${passNoAnchor} pass row(s) have no captures/ or replay/ anchor`);
process.exit(missing.length || passNoAnchor ? 1 : 0);
