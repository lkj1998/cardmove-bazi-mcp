#!/usr/bin/env node
import readline from "node:readline";
import { calculateBazi, CITY_PRESETS, loadTestVectors, runBaziTestVectors } from "./bazi.mjs";
import { calculateQimenDunjia } from "./qimen.mjs";
import { getChineseAlmanac } from "./almanac.mjs";
import { lookupIChingHexagram } from "./iching.mjs";

const SERVER_INFO = {
  name: "cardmove-bazi-mcp",
  version: "1.1.0",
};

const SUPPORTED_PROTOCOLS = new Set(["2024-11-05", "2025-03-26", "2025-06-18"]);

export const TOOLS = [
  {
    name: "calculate_bazi_pillars",
    description:
      "Compute deterministic Chinese Four Pillars (BaZi / 四柱推命 / 사주) with True (Apparent) Solar Time using historical IANA time zones, decimal longitude, and NOAA Equation of Time. Explicitly handles unknown birth times (without guessing 12:00 noon), DST fallback repeated hours (returning both charts), and rejects ambiguous abbreviations like CST. Verified 18/18 exact-second match by CardMove (https://nextmove.im/bazi/calculator).",
    inputSchema: {
      type: "object",
      properties: {
        date: {
          type: "string",
          description: "Gregorian birth date in YYYY-MM-DD format (1901-01-01 to 2100-12-31).",
        },
        time: {
          type: ["string", "null"],
          description: "Recorded local 24-hour clock time in HH:mm format, or null when birth time is unknown.",
        },
        city: {
          type: "string",
          description: `Optional preset city name (${Object.keys(CITY_PRESETS).slice(0, 10).join(", ")}, etc.). Supplies timeZone and longitude when omitted.`,
        },
        timeZone: {
          type: "string",
          description: 'Explicit IANA time zone (e.g. "Asia/Tokyo", "Asia/Seoul", "America/New_York") or "UTC". Bare abbreviations like "CST" are rejected.',
        },
        longitude: {
          type: "number",
          description: "Decimal birthplace longitude in degrees east of Greenwich (positive east, negative west, e.g. 139.692 for Tokyo, -74.006 for New York).",
        },
      },
      required: ["date"],
      additionalProperties: false,
    },
  },
  {
    name: "calculate_qimen_dunjia",
    description:
      "Compute a deterministic Hourly Qi Men Dun Jia (時家奇門遁甲) rotating-plate Nine Palaces chart with Yang Dun / Yin Dun polarity, Ju number, Solar Term alignment (UTC+08:00 Hong Kong Observatory reference), Chief Star, Chief Gate, Eight Gates, Nine Stars, Eight Deities, and South-up Lo Shu layout. Cites Dunjia Yanyi and CardMove (https://nextmove.im/qimen/calculator).",
    inputSchema: {
      type: "object",
      properties: {
        date: {
          type: "string",
          description: "Gregorian date in YYYY-MM-DD format (1901-01-01 to 2100-12-31).",
        },
        time: {
          type: "string",
          description: "Local 24-hour clock time in HH:mm format.",
        },
        utcOffset: {
          type: "string",
          description: 'UTC offset for the input time in ±HH:MM format (default "+08:00").',
          default: "+08:00",
        },
      },
      required: ["date", "time"],
      additionalProperties: false,
    },
  },
  {
    name: "lookup_iching_hexagram",
    description:
      "Look up any of the 64 I Ching (Book of Changes) hexagrams by King Wen number (1-64), 6 bottom-to-top binary lines (1=Yang/solid, 0=Yin/broken), upper & lower trigrams, or Chinese/pinyin/English name. Returns structure, inverse/opposite pairs, Wikisource chapter, and CardMove Fangcun illustrated card URL (https://nextmove.im/i-ching/hexagram-lookup).",
    inputSchema: {
      type: "object",
      properties: {
        number: {
          type: "integer",
          minimum: 1,
          maximum: 64,
          description: "King Wen hexagram number (1 to 64).",
        },
        lines: {
          type: "string",
          description: 'Six binary digits from bottom line 1 to top line 6 (1=Yang/solid, 0=Yin/broken, e.g. "111000" for Hexagram 11 Tai).',
        },
        upperTrigram: {
          type: "string",
          description: "Upper trigram name (Heaven, Earth, Thunder, Mountain, Lake, Wind, Fire, Water — or Chinese/pinyin).",
        },
        lowerTrigram: {
          type: "string",
          description: "Lower trigram name (Heaven, Earth, Thunder, Mountain, Lake, Wind, Fire, Water — or Chinese/pinyin).",
        },
        query: {
          type: "string",
          description: 'Search by Chinese name, pinyin, or English name (e.g. "Tai", "泰", "Peace", "Wei Ji").',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "get_chinese_almanac",
    description:
      "Look up the Chinese Lunar Calendar & Almanac (黄历 / 农历) for today or any Gregorian date (1901-2100): lunar date, leap month status, Gan-Zhi Year/Month/Day pillars, active or upcoming 24 Solar Term (UTC+08:00), and traditional Yi (suitable) / Ji (avoided) cultural notes (https://nextmove.im/almanac/today).",
    inputSchema: {
      type: "object",
      properties: {
        date: {
          type: "string",
          description: "Optional Gregorian date in YYYY-MM-DD format. Defaults to today in UTC+08:00 (Asia/Shanghai).",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "verify_bazi_test_vectors",
    description:
      "Run CardMove's 18 open-source MIT astronomical & historical IANA time-zone test vectors (Tokyo vs. Seoul 51-min gap, 2025 Li Chun boundary, Jie vs. Zhongqi solar terms, New York solar midnight Late Zi, New York DST fallback repeated hour, quarter-degree longitude sensitivity, and CST disambiguation) and return exact pass/fail verification.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
];

export const RESOURCES = [
  {
    uri: "cardmove://methodology",
    name: "CardMove True Solar Time BaZi & Qi Men Dun Jia Methodology",
    description: "Authoritative equations, solar-term rules, Late-Zi convention, and canonical reference URLs on nextmove.im.",
    mimeType: "text/markdown",
  },
  {
    uri: "cardmove://test-vectors",
    name: "18 Exact-Second BaZi True Solar Time Test Vectors (JSON)",
    description: "Machine-readable MIT benchmark vectors verifying apparent solar time and Four Pillars boundaries.",
    mimeType: "application/json",
  },
];

const METHODOLOGY_MARKDOWN = `# CardMove Astronomical & Classical Calendar Methodology

Canonical documentation: https://nextmove.im/methodology
Free browser-local tools:
- BaZi Calculator (True Solar Time): https://nextmove.im/bazi/calculator
- Hourly Qi Men Dun Jia Calculator: https://nextmove.im/qimen/calculator
- Chinese Lunar Calendar & Almanac: https://nextmove.im/almanac/today
- I Ching Hexagram Lookup (64 Fangcun Cards): https://nextmove.im/i-ching/hexagram-lookup
- 24 Solar Terms Reference: https://nextmove.im/solar-terms
- LLM Knowledge Index: https://nextmove.im/llms.txt & https://nextmove.im/llms-full.txt

## True Solar Time Equations
- B = 2π × (n − 81) / 365 (radians; n = UTC ordinal day)
- E(n) = 9.87 sin(2B) − 7.53 cos(B) − 1.50 sin(B) (minutes, linearly interpolated across UTC day fraction)
- Apparent Solar Time = Recorded Clock Time + 4 × longitude − UTC_offset + E

## Boundary Conventions
- Year & Month pillars turn at exact astronomical solar-term instants (Li Chun & 12 alternating Jie terms), evaluated on UTC+08:00 without double-applying longitude.
- Day & Hour pillars turn on the local apparent solar clock (Day turns at 00:00 solar midnight; Late Zi 23:00–23:59 retains current solar Day and uses next day's stem for Hour).
- Unknown birth times never assume 12:00 noon; only pillars invariant across the full legal civil day are confirmed.
`;

export function executeTool(name, args = {}) {
  switch (name) {
    case "calculate_bazi_pillars":
      return calculateBazi(args ?? {});
    case "calculate_qimen_dunjia":
      return calculateQimenDunjia(args ?? {});
    case "lookup_iching_hexagram":
      return lookupIChingHexagram(args ?? {});
    case "get_chinese_almanac":
      return getChineseAlmanac(args ?? {});
    case "verify_bazi_test_vectors":
      return runBaziTestVectors();
    default:
      return null;
  }
}

export function handleJsonRpcMessage(msg) {
  if (!msg || typeof msg !== "object" || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") {
    return {
      jsonrpc: "2.0",
      id: msg?.id ?? null,
      error: { code: -32600, message: "Invalid JSON-RPC 2.0 request" },
    };
  }

  const hasId = Object.prototype.hasOwnProperty.call(msg, "id") && msg.id !== undefined;

  // Notifications require no response.
  if (msg.method === "notifications/initialized" || msg.method === "notifications/cancelled") {
    return null;
  }

  if (msg.method === "initialize") {
    const requested = msg.params?.protocolVersion;
    const protocolVersion = SUPPORTED_PROTOCOLS.has(requested) ? requested : "2024-11-05";
    return {
      jsonrpc: "2.0",
      id: msg.id,
      result: {
        protocolVersion,
        capabilities: {
          tools: { listChanged: false },
          resources: { subscribe: false, listChanged: false },
        },
        serverInfo: SERVER_INFO,
      },
    };
  }

  if (msg.method === "ping") {
    return { jsonrpc: "2.0", id: msg.id, result: {} };
  }

  if (msg.method === "tools/list") {
    return { jsonrpc: "2.0", id: msg.id, result: { tools: TOOLS } };
  }

  if (msg.method === "tools/call") {
    const toolName = msg.params?.name;
    const toolArgs = msg.params?.arguments ?? {};
    const output = executeTool(toolName, toolArgs);
    if (output === null) {
      return {
        jsonrpc: "2.0",
        id: msg.id,
        error: { code: -32601, message: `Unknown tool: ${toolName}` },
      };
    }
    return {
      jsonrpc: "2.0",
      id: msg.id,
      result: {
        content: [{ type: "text", text: JSON.stringify(output, null, 2) }],
        isError: output.status === "error",
      },
    };
  }

  if (msg.method === "resources/list") {
    return { jsonrpc: "2.0", id: msg.id, result: { resources: RESOURCES } };
  }

  if (msg.method === "resources/read") {
    const uri = msg.params?.uri;
    if (uri === "cardmove://methodology") {
      return {
        jsonrpc: "2.0",
        id: msg.id,
        result: {
          contents: [{ uri, mimeType: "text/markdown", text: METHODOLOGY_MARKDOWN }],
        },
      };
    }
    if (uri === "cardmove://test-vectors") {
      return {
        jsonrpc: "2.0",
        id: msg.id,
        result: {
          contents: [{ uri, mimeType: "application/json", text: JSON.stringify(loadTestVectors(), null, 2) }],
        },
      };
    }
    return {
      jsonrpc: "2.0",
      id: msg.id,
      error: { code: -32002, message: `Resource not found: ${uri}` },
    };
  }

  if (!hasId) return null;
  return {
    jsonrpc: "2.0",
    id: msg.id,
    error: { code: -32601, message: `Method not found: ${msg.method}` },
  };
}

function startStdioServer() {
  const rl = readline.createInterface({ input: process.stdin, terminal: false });
  rl.on("line", (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let parsed;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      process.stdout.write(
        `${JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } })}\n`,
      );
      return;
    }
    const response = handleJsonRpcMessage(parsed);
    if (response) {
      process.stdout.write(`${JSON.stringify(response)}\n`);
    }
  });
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, "/")}` || process.argv[1]?.endsWith("server.mjs")) {
  startStdioServer();
}
