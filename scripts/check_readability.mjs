#!/usr/bin/env node
/**
 * check_readability.mjs — Reading-time QA gate adapted from lemo-opuscar/core/render/readcheck.mjs.
 * Verifies every on-screen title, callout, speech bubble, or caption stays legible long enough:
 *   need = max(minHold, cjkChars / 4.5 + latinChars / 15 + pad)
 * Supports JSON manifests (`--manifest cues.json` with [{id, text, t0, t1, pass?}])
 * or storyboard JSON (`--storyboard storyboard.json` checking shots' title/caption durations).
 */
import fs from 'node:fs';

const isCJK = (ch) => /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(ch);

function neededHold(text, { latinCps = 15, cjkCps = 4.5, pad = 1.5, minHold = 1.8 } = {}) {
  let cjk = 0, other = 0;
  for (const ch of String(text || '')) {
    if (/\s/.test(ch)) continue;
    if (isCJK(ch)) cjk++; else other++;
  }
  return Math.max(minHold, cjk / cjkCps + other / latinCps + pad);
}

function parseArgs(argv) {
  const opt = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) opt[argv[i].slice(2)] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
  }
  return opt;
}

const opt = parseArgs(process.argv.slice(2));
const cfg = {
  latinCps: Number(opt['latin-cps'] || 15),
  cjkCps: Number(opt['cjk-cps'] || 4.5),
  pad: Number(opt.pad || 1.5),
  minHold: Number(opt.min || 1.8),
};

let items = [];
if (opt.manifest) {
  items = JSON.parse(fs.readFileSync(opt.manifest, 'utf8'));
} else if (opt.storyboard) {
  const sb = JSON.parse(fs.readFileSync(opt.storyboard, 'utf8'));
  const shots = sb.shots || sb.scenes || [];
  for (const [idx, s] of shots.entries()) {
    const t0 = Number(s.t0 ?? s.start ?? 0);
    const t1 = Number(s.t1 ?? s.end ?? 0);
    for (const key of ['title', 'card', 'label', 'bubble', 'caption', 'text']) {
      if (typeof s[key] === 'string' && s[key].trim()) {
        items.push({ id: `${s.id || `shot_${idx}`}:${key}`, text: s[key].trim(), t0, t1, pass: Boolean(s.pass) });
      }
    }
  }
} else {
  console.error('Usage: node check_readability.mjs --manifest cues.json | --storyboard storyboard.json');
  process.exit(2);
}

if (!items.length) {
  console.error('check_readability: zero text items found to check.');
  process.exit(2);
}

let failures = 0;
for (const item of items) {
  if (item.pass) {
    console.log(`--  ${String(item.id).padEnd(20)} pass=true  ${JSON.stringify(item.text.slice(0, 32))}`);
    continue;
  }
  const got = Number(item.t1) - Number(item.t0);
  const need = neededHold(item.text, cfg);
  const ok = got >= need - 1e-6;
  if (!ok) failures++;
  console.log(
    `${ok ? 'OK ' : 'BAD'} ${String(item.id).padEnd(20)} need=${need.toFixed(2)}s  got=${got.toFixed(2)}s  ${JSON.stringify(item.text.slice(0, 32))}`
  );
}
process.exit(failures ? 1 : 0);
