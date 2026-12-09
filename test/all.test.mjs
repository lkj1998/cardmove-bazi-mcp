import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { calculateBazi, runBaziTestVectors } from "../src/bazi.mjs";
import { calculateQimenDunjia } from "../src/qimen.mjs";
import { getChineseAlmanac } from "../src/almanac.mjs";
import { getAllHexagrams, lookupIChingHexagram } from "../src/iching.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVER_PATH = path.join(__dirname, "..", "src", "server.mjs");

test("verifies all 22 MIT BaZi True Solar Time & 2025/2027 solar-term vectors to the exact second and all 4 pillars", () => {
  const report = runBaziTestVectors();
  assert.equal(report.total, 22);
  assert.equal(report.passed, 22, JSON.stringify(report.results.filter((r) => !r.passed), null, 2));
  assert.equal(report.failed, 0);
  assert.equal(report.allPassed, true);
});

test("computes Tokyo vs. Seoul 51-minute solar difference and differing Hour pillars via city presets", () => {
  const tokyo = calculateBazi({ date: "2024-03-20", time: "11:15", city: "Tokyo" });
  const seoul = calculateBazi({ date: "2024-03-20", time: "11:15", city: "Seoul" });
  assert.equal(tokyo.status, "ready");
  assert.equal(seoul.status, "ready");
  assert.equal(tokyo.readings[0].apparentSolarClock, "11:25:57");
  assert.equal(seoul.readings[0].apparentSolarClock, "10:35:05");
  assert.equal(tokyo.readings[0].pillars.hour, "戊午");
  assert.equal(seoul.readings[0].pillars.hour, "丁巳");
});

test("exposes both readings on New York DST fallback repeated 01:30 and rejects bare CST", () => {
  const dst = calculateBazi({ date: "2025-11-02", time: "01:30", city: "New York" });
  assert.equal(dst.status, "ready");
  assert.equal(dst.ambiguousDstFallback, true);
  assert.equal(dst.readings.length, 2);
  assert.equal(dst.readings[0].pillars.hour, "丙子");
  assert.equal(dst.readings[1].pillars.hour, "丁丑");

  const cst = calculateBazi({ date: "2025-01-15", time: "12:00", timeZone: "CST", longitude: 121.47 });
  assert.equal(cst.status, "error");
  assert.equal(cst.code, "invalid-zone");
});

test("unknown birth time confirms only invariant pillars and never assumes noon", () => {
  const ny = calculateBazi({ date: "2025-07-10", time: null, city: "New York" });
  assert.equal(ny.status, "unknown-time");
  assert.deepEqual(ny.confirmedPillars, { year: "乙巳", month: "癸未", day: null, hour: null });

  const hkLichun = calculateBazi({ date: "2025-02-03", time: null, city: "Hong Kong" });
  assert.equal(hkLichun.status, "unknown-time");
  assert.deepEqual(hkLichun.confirmedPillars, { year: null, month: null, day: null, hour: null });
});

test("computes Hourly Qi Men Dun Jia solstice & Li Chun Nine Palaces charts deterministically", () => {
  const yang = calculateQimenDunjia({ date: "2024-12-26", time: "04:00", utcOffset: "+08:00" });
  assert.equal(yang.status, "ready");
  assert.equal(yang.label, "Yang Dun 1");
  assert.equal(yang.southUpNinePalaces.length, 9);

  const yin = calculateQimenDunjia({ date: "2025-06-24", time: "04:00", utcOffset: "+08:00" });
  assert.equal(yin.status, "ready");
  assert.equal(yin.label, "Yin Dun 9");

  const before = calculateQimenDunjia({ date: "2025-02-03", time: "22:00", utcOffset: "+08:00" });
  const after = calculateQimenDunjia({ date: "2025-02-03", time: "22:30", utcOffset: "+08:00" });
  assert.equal(before.solarTerm.chinese, "大寒");
  assert.equal(after.solarTerm.chinese, "立春");
});

test("looks up all 64 I Ching hexagrams by number, bottom-up lines, trigrams, and query", () => {
  assert.equal(getAllHexagrams().length, 64);
  const byLines = lookupIChingHexagram({ lines: "111000" });
  assert.equal(byLines.status, "ready");
  assert.equal(byLines.hexagram.number, 11);
  assert.equal(byLines.hexagram.chinese, "泰");
  assert.equal(byLines.hexagram.cardmoveUrl, "https://nextmove.im/home/en/cards/tai");

  const byTrigrams = lookupIChingHexagram({ upperTrigram: "Lake", lowerTrigram: "Mountain" });
  assert.equal(byTrigrams.status, "ready");
  assert.equal(byTrigrams.hexagram.number, 31);
  assert.equal(byTrigrams.hexagram.chinese, "咸");

  const byQuery = lookupIChingHexagram({ query: "Wei Ji" });
  assert.equal(byQuery.status, "ready");
  assert.equal(byQuery.hexagram.number, 64);
});

test("computes Chinese Lunar Calendar & Almanac with solar term and Gan-Zhi day pillar", () => {
  const alm = getChineseAlmanac({ date: "2025-02-03" });
  assert.equal(alm.status, "ready");
  assert.equal(alm.lunar.dayGanZhi, "癸卯");
  assert.equal(alm.solarTermOfDay?.chinese, "立春");
  assert.equal(alm.references.almanacToday, "https://nextmove.im/almanac/today");
});

test("end-to-end MCP stdio JSON-RPC 2.0 handshake, tools/list, tools/call & resources/read", async () => {
  const child = spawn(process.execPath, [SERVER_PATH], { stdio: ["pipe", "pipe", "pipe"] });
  const responses = [];
  let buffer = "";

  const waitForCount = (count) =>
    new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error(`Timed out waiting for ${count} responses, got ${responses.length}`)), 5000);
      const check = () => {
        if (responses.length >= count) {
          clearTimeout(timeout);
          resolve();
        }
      };
      child.stdout.on("data", (chunk) => {
        buffer += chunk.toString("utf8");
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (line.trim()) responses.push(JSON.parse(line));
        }
        check();
      });
      check();
    });

  const send = (obj) => child.stdin.write(`${JSON.stringify(obj)}\n`);

  send({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "test", version: "1.0.0" } } });
  send({ jsonrpc: "2.0", method: "notifications/initialized" });
  send({ jsonrpc: "2.0", id: 2, method: "tools/list" });
  send({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "calculate_bazi_pillars", arguments: { date: "2024-03-20", time: "11:15", city: "Seoul" } } });
  send({ jsonrpc: "2.0", id: 4, method: "resources/read", params: { uri: "cardmove://methodology" } });

  await waitForCount(4);
  child.kill();

  assert.equal(responses[0].result.serverInfo.name, "cardmove-bazi-mcp");
  assert.equal(responses[1].result.tools.length, 5);
  const baziPayload = JSON.parse(responses[2].result.content[0].text);
  assert.equal(baziPayload.readings[0].pillars.hour, "丁巳");
  assert.match(responses[3].result.contents[0].text, /https:\/\/nextmove\.im\/methodology/);
});
