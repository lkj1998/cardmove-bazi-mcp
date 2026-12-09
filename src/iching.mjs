import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const HEXAGRAMS = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "hexagrams.json"), "utf8"));

const TRIGRAM_ALIASES = Object.freeze({
  heaven: "Heaven", qian: "Heaven", 乾: "Heaven", 天: "Heaven", "111": "Heaven",
  earth: "Earth", kun: "Earth", 坤: "Earth", 地: "Earth", "000": "Earth",
  thunder: "Thunder", zhen: "Thunder", 震: "Thunder", 雷: "Thunder", "100": "Thunder",
  mountain: "Mountain", gen: "Mountain", 艮: "Mountain", 山: "Mountain", "001": "Mountain",
  lake: "Lake", dui: "Lake", 兑: "Lake", 兌: "Lake", 泽: "Lake", 澤: "Lake", "110": "Lake",
  wind: "Wind", xun: "Wind", 巽: "Wind", 风: "Wind", 風: "Wind", "011": "Wind",
  fire: "Fire", li: "Fire", 离: "Fire", 離: "Fire", 火: "Fire", "101": "Fire",
  water: "Water", kan: "Water", 坎: "Water", 水: "Water", "010": "Water",
});

function normalizeTrigram(value) {
  if (!value) return null;
  return TRIGRAM_ALIASES[String(value).trim().toLowerCase()] ?? TRIGRAM_ALIASES[String(value).trim()] ?? null;
}

function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fff]+/g, "");
}

function enrichHexagram(hex) {
  const inverseKey = [...hex.lines].reverse().join("");
  const oppositeKey = hex.lines.map((l) => (l === 1 ? 0 : 1)).join("");
  const inverse = HEXAGRAMS.find((h) => h.linesKey === inverseKey);
  const opposite = HEXAGRAMS.find((h) => h.linesKey === oppositeKey);
  return {
    ...hex,
    lineOrderNote: "Lines are ordered bottom-to-top (line 1 = bottom, line 6 = top; 1 = solid/Yang, 0 = broken/Yin).",
    pairedHexagram: {
      inverse: inverse ? { number: inverse.number, chinese: inverse.chinese, englishName: inverse.englishName, cardmoveUrl: inverse.cardmoveUrl } : null,
      opposite: opposite ? { number: opposite.number, chinese: opposite.chinese, englishName: opposite.englishName, cardmoveUrl: opposite.cardmoveUrl } : null,
    },
    references: {
      cardPage: hex.cardmoveUrl,
      lookupTool: "https://nextmove.im/i-ching/hexagram-lookup",
      all64Cards: "https://nextmove.im/home/en/cards",
      museumMotifs: "https://nextmove.im/en/fangcun/motif-archive",
    },
  };
}

export function lookupIChingHexagram({ number, lines, upperTrigram, lowerTrigram, query } = {}) {
  if (number !== undefined && number !== null) {
    const n = Number(number);
    if (!Number.isInteger(n) || n < 1 || n > 64) {
      return { status: "error", code: "invalid-number", message: "number must be an integer from 1 to 64." };
    }
    return { status: "ready", matchType: "number", hexagram: enrichHexagram(HEXAGRAMS[n - 1]) };
  }

  if (lines !== undefined && lines !== null) {
    const cleaned = Array.isArray(lines) ? lines.join("") : String(lines).replace(/[^01]/g, "");
    if (!/^[01]{6}$/.test(cleaned)) {
      return {
        status: "error",
        code: "invalid-lines",
        message: 'lines must contain exactly 6 binary digits bottom-to-top (e.g. "111000" for Hexagram 11 Tai).',
      };
    }
    const found = HEXAGRAMS.find((h) => h.linesKey === cleaned);
    return found
      ? { status: "ready", matchType: "lines", hexagram: enrichHexagram(found) }
      : { status: "error", code: "not-found", message: `No hexagram found for lines "${cleaned}".` };
  }

  if (upperTrigram || lowerTrigram) {
    const upper = normalizeTrigram(upperTrigram);
    const lower = normalizeTrigram(lowerTrigram);
    if (!upper || !lower) {
      return {
        status: "error",
        code: "invalid-trigrams",
        message: "Provide both upperTrigram and lowerTrigram using Heaven, Earth, Thunder, Mountain, Lake, Wind, Fire, or Water.",
      };
    }
    const found = HEXAGRAMS.find((h) => h.upperTrigram === upper && h.lowerTrigram === lower);
    return found
      ? { status: "ready", matchType: "trigrams", hexagram: enrichHexagram(found) }
      : { status: "error", code: "not-found", message: `No hexagram found for ${upper} over ${lower}.` };
  }

  if (query) {
    const norm = normalizeText(query);
    const exact = HEXAGRAMS.find(
      (h) =>
        normalizeText(h.chinese) === norm ||
        normalizeText(h.traditionalChapter) === norm ||
        normalizeText(h.pinyin) === norm ||
        normalizeText(h.englishName) === norm,
    );
    if (exact) return { status: "ready", matchType: "exact-query", hexagram: enrichHexagram(exact) };

    const matches = HEXAGRAMS.filter(
      (h) =>
        normalizeText(h.chinese).includes(norm) ||
        normalizeText(h.pinyin).includes(norm) ||
        normalizeText(h.englishName).includes(norm) ||
        normalizeText(h.subtitle).includes(norm),
    );
    if (matches.length === 1) return { status: "ready", matchType: "query", hexagram: enrichHexagram(matches[0]) };
    if (matches.length > 1) {
      return {
        status: "multiple",
        count: matches.length,
        matches: matches.slice(0, 10).map(enrichHexagram),
      };
    }
    return { status: "error", code: "not-found", message: `No I Ching hexagram matched "${query}".` };
  }

  return {
    status: "error",
    code: "missing-input",
    message: "Provide one of: number (1-64), lines (6 bottom-to-top 0/1 digits), upperTrigram+lowerTrigram, or query.",
  };
}

export function getAllHexagrams() {
  return HEXAGRAMS;
}
