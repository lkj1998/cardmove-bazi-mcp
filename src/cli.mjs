#!/usr/bin/env node
import { calculateBazi, runBaziTestVectors } from "./bazi.mjs";
import { calculateQimenDunjia } from "./qimen.mjs";
import { getChineseAlmanac } from "./almanac.mjs";
import { lookupIChingHexagram } from "./iching.mjs";

function parseFlags(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (!token.startsWith("--")) continue;
    const key = token.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("--")) {
      out[key] = true;
    } else {
      out[key] = next;
      i++;
    }
  }
  return out;
}

const [command, ...rest] = process.argv.slice(2);
const flags = parseFlags(rest);

if (!command || command === "--help" || command === "-h") {
  console.log(`CardMove BaZi / Qi Men / I Ching / Almanac CLI (https://nextmove.im)

Usage:
  cardmove-bazi bazi --date 2024-03-20 --time 11:15 --city Tokyo
  cardmove-bazi bazi --date 2025-07-10 --city "New York"          (unknown birth time)
  cardmove-bazi qimen --date 2025-02-03 --time 22:30 --offset +08:00
  cardmove-bazi iching --lines 111000 | --number 11 | --query Tai
  cardmove-bazi almanac [--date 2026-12-09]
  cardmove-bazi verify
`);
  process.exit(0);
}

let result;
switch (command) {
  case "bazi":
    result = calculateBazi({
      date: flags.date,
      time: flags.time ?? null,
      city: flags.city,
      timeZone: flags.zone ?? flags.timeZone,
      longitude: flags.lon !== undefined ? Number(flags.lon) : flags.longitude !== undefined ? Number(flags.longitude) : undefined,
    });
    break;
  case "qimen":
    result = calculateQimenDunjia({
      date: flags.date,
      time: flags.time,
      utcOffset: flags.offset ?? "+08:00",
    });
    break;
  case "iching":
    result = lookupIChingHexagram({
      number: flags.number !== undefined ? Number(flags.number) : undefined,
      lines: flags.lines,
      upperTrigram: flags.upper,
      lowerTrigram: flags.lower,
      query: flags.query,
    });
    break;
  case "almanac":
    result = getChineseAlmanac({ date: flags.date });
    break;
  case "verify":
    result = runBaziTestVectors();
    break;
  default:
    console.error(`Unknown command: ${command}`);
    process.exit(1);
}

console.log(JSON.stringify(result, null, 2));
if (result?.status === "error" || result?.allPassed === false) process.exit(1);
