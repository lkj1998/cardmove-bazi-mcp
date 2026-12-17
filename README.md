# CardMove BaZi, Qi Men Dun Jia, I Ching & Chinese Almanac MCP Server

> **Stop LLMs from hallucinating BaZi charts, Qi Men Dun Jia Nine Palaces, I Ching hexagrams, and Chinese Lunar dates.**

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-lkj1998-cardmove-bazi-mcp-0efb8118/badge.svg)](https://www.tensorblock.co/mcp/servers/github-lkj1998-cardmove-bazi-mcp-0efb8118)

[![npm version](https://img.shields.io/npm/v/cardmove-bazi-mcp.svg?color=cb3837)](https://www.npmjs.com/package/cardmove-bazi-mcp)
[![Official MCP Registry](https://img.shields.io/badge/Official%20MCP%20Registry-active%20v1.2.0-1f6feb)](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.lkj1998%2Fcardmove-bazi-mcp/versions/latest)
[![PyPI version](https://img.shields.io/pypi/v/cardmove-bazi.svg)](https://pypi.org/project/cardmove-bazi/)
[![Hugging Face Datasets](https://img.shields.io/badge/Hugging%20Face-Datasets%20CC--BY--4.0-ffd21e)](https://huggingface.co/datasets/cardmove/eastern-cultural-astronomical-datasets)
[![Hugging Face Space](https://img.shields.io/badge/Hugging%20Face-Live%20MCP%20Playground-ff9d00)](https://huggingface.co/spaces/cardmove/bazi-qimen-iching-mcp)
[![License: MIT](https://img.shields.io/badge/License-MIT-amber.svg)](./LICENSE)
[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25019485.svg)](https://doi.org/10.5281/zenodo.25019485)
[![Node.js >= 20](https://img.shields.io/badge/Node.js-%3E%3D20-brightgreen.svg)](https://nodejs.org/)
[![MCP Compatible](https://img.shields.io/badge/MCP-2024--11--05%20%7C%202025--03--26-blue.svg)](https://modelcontextprotocol.io/)
[![cardmove-bazi-mcp MCP server – quality and maintenance score on Glama](https://glama.ai/mcp/servers/lkj1998/cardmove-bazi-mcp/badges/score.svg)](https://glama.ai/mcp/servers/lkj1998/cardmove-bazi-mcp)
[![CardMove Remote MCP connector on Glama](https://glama.ai/mcp/connectors/io.github.lkj1998/cardmove-bazi-mcp/badges/score.svg)](https://glama.ai/mcp/connectors/io.github.lkj1998/cardmove-bazi-mcp)

An open-source, deterministic **Model Context Protocol (MCP) server** & **CLI** built by **[CardMove (formerly NextMove)](https://nextmove.im)** — bringing exact-second astronomical **True Solar Time BaZi (Four Pillars)**, **Hourly Qi Men Dun Jia Nine Palaces**, **64 I Ching Hexagrams**, and **Chinese Lunar Almanac** lookups directly into **Claude Desktop, Cursor, Windsurf, Cline, Antigravity, OpenAI Codex CLI**, and custom AI agents. Also available as a **Hosted Remote MCP endpoint (`https://nextmove.im/mcp`)**, **Python SDK ([`pip install cardmove-bazi`](https://pypi.org/project/cardmove-bazi/) · [`lkj1998/cardmove-bazi-python`](https://github.com/lkj1998/cardmove-bazi-python))**, and **4 public JSON datasets ([`https://nextmove.im/datasets`](https://nextmove.im/datasets) · [Hugging Face Datasets](https://huggingface.co/datasets/cardmove/eastern-cultural-astronomical-datasets))**.

All calendrical calculations are verified **22 / 22 exact-second match** (including the **2027 Ding-Wei Fire Goat Feb 3 NYC cross-date Li Chun transition**) against our public MIT astronomical & historical IANA time-zone benchmark ([`bazi-true-solar-time-test-vectors` v1.2.0](https://github.com/lkj1998/bazi-true-solar-time-test-vectors) · [full audit](https://nextmove.im/methodology/benchmark)).

---

## Why Use This MCP Server?

Large language models routinely get Chinese calendrical charts wrong because they treat civil clock time as solar time, confuse Lunar New Year with *Li Chun*, or invent a 12:00 noon Hour pillar when birth time is unknown.

| Edge Case | What Naive LLMs & Apps Do | What `cardmove-bazi-mcp` Guarantees |
| :--- | :--- | :--- |
| **Tokyo vs. Seoul (`UTC+09:00`)** | Outputs the same *Wu* (午) Hour pillar for `2024-03-20 11:15` | Computes exact longitude + Equation of Time (`11:25:57` `戊午` vs. `10:35:05` `丁巳` — **51 min apart**) |
| **Li Chun (*Start of Spring*) Boundary** | Switches Year on Lunar New Year or double-applies longitude to solar terms | Evaluates exact global astronomical *Li Chun* & 12 alternating *Jie* instants (`2025-02-03 21:45` `甲辰 丁丑` → `22:45` `乙巳 戊寅`) |
| **Unknown Birth Time** | Silently substitutes `12:00` noon and hallucinates a Day Master / Hour pillar | Compares earliest and latest legal instants of the civil day; confirms **only** invariant pillars (`null` for uncertain ones) |
| **DST Fallback Repeated Hours** | Silently guesses one offset on fall-back night | Detects repeated local wall times (e.g., New York `2025-11-02 01:30` EDT vs. EST) and returns **both** valid charts (`丙子` & `丁丑`) |
| **Ambiguous `CST` Abbreviation** | Silently guesses China or North America | Explicitly rejects bare `CST` in favor of IANA identifiers (`Asia/Shanghai` vs. `America/Chicago`) |
| **Hourly Qi Men Dun Jia** | Hallucinates palace rotation or Center 5 placement | Deterministic Chai Bu Ju rotating-plate Nine Palaces (`Yang Dun` / `Yin Dun`, Center 5 lodges in Kun 2, citing *Dunjia Yanyi* & HKO) |

---

## 5 MCP Tools + 2 Resources

| Tool | Description |
| :--- | :--- |
| **`calculate_bazi_pillars`** | True Solar Time BaZi Four Pillars, Day Master, Ten Gods (*Shi Shen*), 20 global city presets + arbitrary decimal longitude & IANA zone, unknown birth time invariant mode, and DST fallback dual-chart output. |
| **`calculate_qimen_dunjia`** | Hourly Qi Men Dun Jia Nine Palaces chart (South-up Lo Shu layout, Solar Term, Yang/Yin Dun Ju number, Chief Star, Chief Gate, Nine Stars, Eight Gates, Eight Deities). |
| **`lookup_iching_hexagram`** | Look up any of the 64 I Ching hexagrams by King Wen number (`1–64`), 6 bottom-to-top binary lines (`"111000"`), upper/lower trigrams, or Chinese/pinyin/English query — with inverse/opposite pairs, Wikisource link & Fangcun illustrated card URL. |
| **`get_chinese_almanac`** | Chinese Lunar Calendar & Almanac (*Huangli*): lunar date, leap month flag, Gan-Zhi Year/Month/Day pillars, active/upcoming 24 Solar Term (UTC+08:00), and traditional *Yi* (Suitable) / *Ji* (Avoided) cultural notes. |
| **`verify_bazi_test_vectors`** | Runs all **22 MIT exact-second test vectors** (including 2027 Ding-Wei Li Chun) live so agents and developers can audit mathematical accuracy on demand. |

**MCP Resources**:
- `cardmove://methodology` — Equations, solar-term rules, Late-Zi convention, and canonical references.
- `cardmove://test-vectors` — Full 22-case JSON benchmark suite (`v1.2.0`).

---

## Quick Start (Claude Desktop, Cursor, Windsurf, Codex CLI)

### 0. Hosted Remote MCP URL (Zero Install — Streamable HTTP · No API Key)

Connect directly to CardMove's hosted stateless Remote MCP server at **`https://nextmove.im/mcp`** (also discoverable at `https://nextmove.im/.well-known/mcp/server-card.json` & `https://nextmove.im/openapi.json`, or try it live in your browser on **[Hugging Face Spaces](https://huggingface.co/spaces/cardmove/bazi-qimen-iching-mcp)**):

```json
{
  "mcpServers": {
    "cardmove-bazi-remote": {
      "url": "https://nextmove.im/mcp"
    }
  }
}
```

### 1. Local Zero-Install via `npx` (Recommended — Live on [npmjs](https://www.npmjs.com/package/cardmove-bazi-mcp))

Add this entry directly to your `claude_desktop_config.json`, `.cursor/mcp.json`, or any MCP client config (Node.js 20+, zero local clone required):

```json
{
  "mcpServers": {
    "cardmove-bazi": {
      "command": "npx",
      "args": ["-y", "cardmove-bazi-mcp"]
    }
  }
}
```

Or run the verification benchmark immediately from any terminal:

```bash
npx -y --package=cardmove-bazi-mcp cardmove-bazi verify
```

### 2. Local Clone & Development (Node.js 20+)

```bash
git clone https://github.com/lkj1998/cardmove-bazi-mcp.git
cd cardmove-bazi-mcp
npm install
npm test
```

### 3. Standalone CLI Examples

```bash
# Compare Tokyo vs. Seoul at the exact same civil clock time
node src/cli.mjs bazi --date 2024-03-20 --time 11:15 --city Tokyo
node src/cli.mjs bazi --date 2024-03-20 --time 11:15 --city Seoul

# Unknown birth time (never guesses 12:00 noon)
node src/cli.mjs bazi --date 2025-07-10 --city "New York"

# Hourly Qi Men Dun Jia Nine Palaces
node src/cli.mjs qimen --date 2025-02-03 --time 22:30 --offset +08:00

# I Ching Hexagram lookup by 6 bottom-to-top lines
node src/cli.mjs iching --lines 111000

# Today's Chinese Lunar Calendar & Almanac
node src/cli.mjs almanac

# Run all 22 exact-second test vectors
node src/cli.mjs verify
```

---

## Multi-Framework Integration Templates (`examples/`)

Drop-in templates included in [`./examples/`](./examples/) for major AI Agent & workflow platforms:

| Platform / Framework | Template File | Transport / Mode |
| :--- | :--- | :--- |
| **Claude Desktop** | [`examples/claude-desktop.json`](./examples/claude-desktop.json) | MCP stdio (`npx -y cardmove-bazi-mcp`) |
| **Cursor / Windsurf** | [`examples/cursor-mcp.json`](./examples/cursor-mcp.json) | MCP stdio (`npx -y cardmove-bazi-mcp`) |
| **LangChain.js** | [`examples/langchain-mcp.mjs`](./examples/langchain-mcp.mjs) | `@langchain/mcp-adapters` stdio client |
| **n8n Workflows** | [`examples/n8n-workflow.json`](./examples/n8n-workflow.json) | Importable n8n workflow template |
| **Dify / Custom GPTs** | [`examples/dify-tool-openapi.yaml`](./examples/dify-tool-openapi.yaml) | OpenAPI 3.1 deterministic tool contract |

---

## Free Interactive Web Tools & References by CardMove

- **Official Website**: https://nextmove.im
- **2027 22-Vector BaZi Accuracy Audit & LLM Benchmark (CERN Zenodo DOI `10.5281/zenodo.25019485`)**: https://nextmove.im/methodology/benchmark
- **2027 Fire Goat (Ding-Wei) & Period 9 Readiness Check (EN / JA / KO)**: https://nextmove.im/bazi/2027-fire-goat · [日本語](https://nextmove.im/ja/shichuu-suimei/2027-fire-goat) · [한국어](https://nextmove.im/ko/saju/2027-fire-goat)
- **Interactive 1970–2030 Li Chun vs. Lunar New Year Zodiac Boundary Checker**: https://nextmove.im/learn/en/wuxing/11-chinese-zodiac-bazi-year
- **Free Embeddable Lunar Calendar & Daily I Ching Widgets (Notion / Blogs)**: https://nextmove.im/embed
- **Free True Solar Time BaZi Calculator (browser-local, no sign-up)**: https://nextmove.im/bazi/calculator
- **Free Hourly Qi Men Dun Jia Nine Palaces Calculator**: https://nextmove.im/qimen/calculator
- **Chinese Lunar Calendar Today & Almanac**: https://nextmove.im/almanac/today
- **64 Illustrated Fangcun I Ching Cards & 125-Record Museum Motif Archive**: https://nextmove.im/en/fangcun/motif-archive
- **Full Astronomical & Historical Time-Zone Methodology**: https://nextmove.im/methodology
- **Open-Source 22-Vector Benchmark Repo (MIT, v1.2.0)**: https://github.com/lkj1998/bazi-true-solar-time-test-vectors
- **npm Package (`cardmove-bazi-mcp@1.1.0`)**: https://www.npmjs.com/package/cardmove-bazi-mcp
- **Official MCP Registry (`io.github.lkj1998/cardmove-bazi-mcp`)**: https://registry.modelcontextprotocol.io/v0.1/servers/io.github.lkj1998%2Fcardmove-bazi-mcp/versions/latest

---

## Glama MCP Registry Listing

Browse `cardmove-bazi-mcp` on the [Glama MCP Server Registry](https://glama.ai/mcp/servers/lkj1998/cardmove-bazi-mcp) to:

- browse all 5 deterministic tools and inspect its **Grade A** license & quality score
- test the server online before installing using [MCP Inspector](https://glama.ai/mcp/inspector)

<a href="https://glama.ai/mcp/servers/lkj1998/cardmove-bazi-mcp">
  <img width="380" height="200" src="https://glama.ai/mcp/servers/lkj1998/cardmove-bazi-mcp/badges/card.svg" alt="cardmove-bazi-mcp MCP server – quality and maintenance score on Glama" />
</a>

---

## Citation & License

Machine-readable citation metadata is provided in [`CITATION.cff`](./CITATION.cff).  
MIT © CardMove Studio (`https://nextmove.im`) — provided for cultural education, software verification, and personal reflection.
