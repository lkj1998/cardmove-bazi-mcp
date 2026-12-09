import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Solar } from "lunar-typescript";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
export const BAZI_FIRST_YEAR = 1901;
export const BAZI_LAST_YEAR = 2100;

export const CITY_PRESETS = Object.freeze({
  tokyo: { city: "Tokyo, Japan", timeZone: "Asia/Tokyo", longitude: 139.692 },
  seoul: { city: "Seoul, South Korea", timeZone: "Asia/Seoul", longitude: 126.978 },
  "hong kong": { city: "Hong Kong", timeZone: "Asia/Hong_Kong", longitude: 114.169 },
  shanghai: { city: "Shanghai, China", timeZone: "Asia/Shanghai", longitude: 121.4737 },
  beijing: { city: "Beijing, China", timeZone: "Asia/Shanghai", longitude: 116.4074 },
  taipei: { city: "Taipei, Taiwan", timeZone: "Asia/Taipei", longitude: 121.5654 },
  singapore: { city: "Singapore", timeZone: "Asia/Singapore", longitude: 103.852 },
  "new york": { city: "New York, USA", timeZone: "America/New_York", longitude: -74.006 },
  "los angeles": { city: "Los Angeles, USA", timeZone: "America/Los_Angeles", longitude: -118.2437 },
  "san francisco": { city: "San Francisco, USA", timeZone: "America/Los_Angeles", longitude: -122.4194 },
  chicago: { city: "Chicago, USA", timeZone: "America/Chicago", longitude: -87.6298 },
  london: { city: "London, UK", timeZone: "Europe/London", longitude: -0.128 },
  paris: { city: "Paris, France", timeZone: "Europe/Paris", longitude: 2.3522 },
  sydney: { city: "Sydney, Australia", timeZone: "Australia/Sydney", longitude: 151.2093 },
  toronto: { city: "Toronto, Canada", timeZone: "America/Toronto", longitude: -79.3832 },
  vancouver: { city: "Vancouver, Canada", timeZone: "America/Vancouver", longitude: -123.1207 },
  bangkok: { city: "Bangkok, Thailand", timeZone: "Asia/Bangkok", longitude: 100.5018 },
  "ho chi minh city": { city: "Ho Chi Minh City, Vietnam", timeZone: "Asia/Ho_Chi_Minh", longitude: 106.6297 },
  jakarta: { city: "Jakarta, Indonesia", timeZone: "Asia/Jakarta", longitude: 106.8456 },
  "sao paulo": { city: "Sao Paulo, Brazil", timeZone: "America/Sao_Paulo", longitude: -46.6333 },
});

const STEM_META = Object.freeze({
  甲: { pinyin: "Jia", element: "Wood", polarity: "Yang" },
  乙: { pinyin: "Yi", element: "Wood", polarity: "Yin" },
  丙: { pinyin: "Bing", element: "Fire", polarity: "Yang" },
  丁: { pinyin: "Ding", element: "Fire", polarity: "Yin" },
  戊: { pinyin: "Wu", element: "Earth", polarity: "Yang" },
  己: { pinyin: "Ji", element: "Earth", polarity: "Yin" },
  庚: { pinyin: "Geng", element: "Metal", polarity: "Yang" },
  辛: { pinyin: "Xin", element: "Metal", polarity: "Yin" },
  壬: { pinyin: "Ren", element: "Water", polarity: "Yang" },
  癸: { pinyin: "Gui", element: "Water", polarity: "Yin" },
});

const BRANCH_META = Object.freeze({
  子: { pinyin: "Zi", element: "Water", animal: "Rat" },
  丑: { pinyin: "Chou", element: "Earth", animal: "Ox" },
  寅: { pinyin: "Yin", element: "Wood", animal: "Tiger" },
  卯: { pinyin: "Mao", element: "Wood", animal: "Rabbit" },
  辰: { pinyin: "Chen", element: "Earth", animal: "Dragon" },
  巳: { pinyin: "Si", element: "Fire", animal: "Snake" },
  午: { pinyin: "Wu", element: "Fire", animal: "Horse" },
  未: { pinyin: "Wei", element: "Earth", animal: "Goat" },
  申: { pinyin: "Shen", element: "Metal", animal: "Monkey" },
  酉: { pinyin: "You", element: "Metal", animal: "Rooster" },
  戌: { pinyin: "Xu", element: "Earth", animal: "Dog" },
  亥: { pinyin: "Hai", element: "Water", animal: "Pig" },
});

const SHISHEN_EN = Object.freeze({
  比肩: "Friend",
  劫财: "Rob Wealth",
  食神: "Eating God",
  伤官: "Hurting Officer",
  偏财: "Indirect Wealth",
  正财: "Direct Wealth",
  七杀: "Seven Killings",
  正官: "Direct Officer",
  偏印: "Indirect Resource",
  正印: "Direct Resource",
});

const SHISHEN_TABLE = Object.freeze({
  甲: { 甲: "比肩", 乙: "劫财", 丙: "食神", 丁: "伤官", 戊: "偏财", 己: "正财", 庚: "七杀", 辛: "正官", 壬: "偏印", 癸: "正印" },
  乙: { 乙: "比肩", 甲: "劫财", 丁: "食神", 丙: "伤官", 己: "偏财", 戊: "正财", 辛: "七杀", 庚: "正官", 癸: "偏印", 壬: "正印" },
  丙: { 丙: "比肩", 丁: "劫财", 戊: "食神", 己: "伤官", 庚: "偏财", 辛: "正财", 壬: "七杀", 癸: "正官", 甲: "偏印", 乙: "正印" },
  丁: { 丁: "比肩", 丙: "劫财", 己: "食神", 戊: "伤官", 辛: "偏财", 庚: "正财", 癸: "七杀", 壬: "正官", 乙: "偏印", 甲: "正印" },
  戊: { 戊: "比肩", 己: "劫财", 庚: "食神", 辛: "伤官", 壬: "偏财", 癸: "正财", 甲: "七杀", 乙: "正官", 丙: "偏印", 丁: "正印" },
  己: { 己: "比肩", 戊: "劫财", 辛: "食神", 庚: "伤官", 癸: "偏财", 壬: "正财", 乙: "七杀", 甲: "正官", 丁: "偏印", 丙: "正印" },
  庚: { 庚: "比肩", 辛: "劫财", 壬: "食神", 癸: "伤官", 甲: "偏财", 乙: "正财", 丙: "七杀", 丁: "正官", 戊: "偏印", 己: "正印" },
  辛: { 辛: "比肩", 庚: "劫财", 癸: "食神", 壬: "伤官", 乙: "偏财", 甲: "正财", 丁: "七杀", 丙: "正官", 己: "偏印", 戊: "正印" },
  壬: { 壬: "比肩", 癸: "劫财", 甲: "食神", 乙: "伤官", 丙: "偏财", 丁: "正财", 戊: "七杀", 己: "正官", 庚: "偏印", 辛: "正印" },
  癸: { 癸: "比肩", 壬: "劫财", 乙: "食神", 甲: "伤官", 丁: "偏财", 丙: "正财", 己: "七杀", 戊: "正官", 辛: "偏印", 庚: "正印" },
});

export function getEquationOfTimeMinutes(year, month, day) {
  const dateObjUTC = Date.UTC(year, month - 1, day);
  const yearStartUTC = Date.UTC(year, 0, 0);
  const dayOfYear = Math.floor((dateObjUTC - yearStartUTC) / DAY_MS);
  const b = (2 * Math.PI * (dayOfYear - 81)) / 365;
  return 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
}

function utcParts(ms) {
  const d = new Date(ms);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
    second: d.getUTCSeconds(),
  };
}

function formatClock(clock) {
  const p = (n) => String(n).padStart(2, "0");
  return `${clock.year}-${p(clock.month)}-${p(clock.day)} ${p(clock.hour)}:${p(clock.minute)}:${p(clock.second)}`;
}

function formatTimeOnly(clock) {
  const p = (n) => String(n).padStart(2, "0");
  return `${p(clock.hour)}:${p(clock.minute)}:${p(clock.second)}`;
}

function civilFormatter(zone) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    calendar: "gregory",
    numberingSystem: "latn",
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function readWallTime(formatter, instant) {
  const parts = Object.fromEntries(formatter.formatToParts(instant).map(({ type, value }) => [type, Number(value)]));
  return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
}

function offsetsNearDate(formatter, midnight) {
  const offsets = new Set();
  for (let probe = midnight - 30 * HOUR_MS; probe <= midnight + 54 * HOUR_MS; probe += 3 * HOUR_MS) {
    offsets.add(readWallTime(formatter, probe) - probe);
  }
  return Array.from(offsets);
}

function possibleInstants(formatter, offsets, wallMs) {
  return offsets
    .map((offset) => wallMs - offset)
    .filter((instant) => readWallTime(formatter, instant) === wallMs)
    .sort((a, b) => a - b);
}

function eightCharacters(clock) {
  const result = Solar.fromYmdHms(clock.year, clock.month, clock.day, clock.hour, clock.minute, clock.second)
    .getLunar()
    .getEightChar();
  result.setSect(2);
  return result;
}

function describePillar(pillar, dayMaster) {
  if (!pillar) return null;
  const stem = pillar[0];
  const branch = pillar[1];
  const sm = STEM_META[stem];
  const bm = BRANCH_META[branch];
  const shishenZh = dayMaster ? SHISHEN_TABLE[dayMaster]?.[stem] ?? null : null;
  return {
    chinese: pillar,
    pinyin: `${sm.pinyin}-${bm.pinyin}`,
    stem: { chinese: stem, ...sm },
    branch: { chinese: branch, ...bm },
    tenGod: shishenZh ? { chinese: shishenZh, english: SHISHEN_EN[shishenZh] } : null,
  };
}

export function resolvePlaceInput({ city, timeZone, longitude }) {
  if (city && (!timeZone || longitude === undefined || longitude === null)) {
    const preset = CITY_PRESETS[String(city).trim().toLowerCase()];
    if (!preset) {
      return {
        error: `Unknown city preset "${city}". Provide explicit IANA timeZone and decimal longitude, or choose one of: ${Object.keys(CITY_PRESETS).join(", ")}.`,
      };
    }
    return {
      city: preset.city,
      timeZone: timeZone ?? preset.timeZone,
      longitude: longitude ?? preset.longitude,
    };
  }
  return { city: city ?? null, timeZone, longitude };
}

export function computeBaziReadingAtInstant(instant, wallMs, longitude) {
  const utc = utcParts(instant);
  const utcOffsetMinutes = (wallMs - instant) / MINUTE_MS;
  const midnight = Date.UTC(utc.year, utc.month - 1, utc.day);
  const tomorrow = utcParts(midnight + DAY_MS);
  const startEq = getEquationOfTimeMinutes(utc.year, utc.month, utc.day);
  const endEq = getEquationOfTimeMinutes(tomorrow.year, tomorrow.month, tomorrow.day);
  const equationOfTimeMinutes = startEq + (endEq - startEq) * ((instant - midnight) / DAY_MS);
  const longitudeOffsetMinutes = 4 * longitude - utcOffsetMinutes;
  const totalSolarCorrectionMinutes = longitudeOffsetMinutes + equationOfTimeMinutes;
  const solar = utcParts(instant + Math.round((4 * longitude + equationOfTimeMinutes) * MINUTE_MS));
  const beijing = utcParts(instant + 8 * HOUR_MS);

  const seasonal = eightCharacters(beijing);
  const daily = eightCharacters(solar);
  const year = seasonal.getYear();
  const month = seasonal.getMonth();
  const day = daily.getDay();
  const hour = daily.getTime();
  const dayMaster = day[0];

  return {
    utcInstant: new Date(instant).toISOString(),
    utcOffsetMinutes,
    longitudeDeg: longitude,
    longitudeOffsetMinutes: Number(longitudeOffsetMinutes.toFixed(3)),
    equationOfTimeMinutes: Number(equationOfTimeMinutes.toFixed(3)),
    totalSolarCorrectionMinutes: Number(totalSolarCorrectionMinutes.toFixed(3)),
    apparentSolarDateTime: formatClock(solar),
    apparentSolarClock: formatTimeOnly(solar),
    pillars: { year, month, day, hour },
    dayMaster: {
      chinese: dayMaster,
      ...STEM_META[dayMaster],
      guideUrl: `https://nextmove.im/bazi/day-master/${STEM_META[dayMaster].pinyin.toLowerCase()}`,
    },
    details: {
      year: describePillar(year, dayMaster),
      month: describePillar(month, dayMaster),
      day: describePillar(day, null),
      hour: describePillar(hour, dayMaster),
    },
  };
}

export function calculateBazi({ date, time = null, timeZone, longitude, city }) {
  const resolved = resolvePlaceInput({ city, timeZone, longitude });
  if (resolved.error) return { status: "error", code: "unknown-city", message: resolved.error };

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date ?? ""));
  if (!match) {
    return { status: "error", code: "invalid-date", message: "date must be YYYY-MM-DD between 1901-01-01 and 2100-12-31." };
  }
  const [year, month, day] = match.slice(1).map(Number);
  const midnight = Date.UTC(year, month - 1, day);
  const actual = utcParts(midnight);
  if (
    year < BAZI_FIRST_YEAR ||
    year > BAZI_LAST_YEAR ||
    actual.year !== year ||
    actual.month !== month ||
    actual.day !== day
  ) {
    return { status: "error", code: "invalid-date", message: "Calendar date out of range or invalid." };
  }

  const lon = Number(resolved.longitude);
  if (!Number.isFinite(lon) || Math.abs(lon) > 180) {
    return { status: "error", code: "invalid-longitude", message: "longitude must be decimal degrees in [-180, 180] (east positive, west negative)." };
  }

  const zone = String(resolved.timeZone ?? "").trim();
  if (zone !== "UTC" && !zone.includes("/")) {
    return {
      status: "error",
      code: "invalid-zone",
      message: `Ambiguous or unsupported timeZone "${zone}". Bare abbreviations like "CST" are rejected; provide "UTC" or an explicit IANA zone such as "Asia/Shanghai" or "America/Chicago".`,
    };
  }

  let formatter;
  try {
    formatter = civilFormatter(zone);
  } catch {
    return { status: "error", code: "invalid-zone", message: `Unrecognized IANA timeZone "${zone}".` };
  }

  const offsets = offsetsNearDate(formatter, midnight);

  if (time !== null && time !== undefined && time !== "") {
    const tm = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(time).trim());
    if (!tm) {
      return { status: "error", code: "invalid-time", message: "time must be 24-hour HH:mm (or null if birth time is unknown)." };
    }
    const wall = midnight + Number(tm[1]) * HOUR_MS + Number(tm[2]) * MINUTE_MS;
    const instants = possibleInstants(formatter, offsets, wall);
    if (!instants.length) {
      return {
        status: "gap",
        code: "nonexistent-local-time",
        message: `${date} ${time} does not exist in ${zone} due to a forward daylight-saving or civil clock jump.`,
      };
    }
    const readings = instants.map((instant) => computeBaziReadingAtInstant(instant, wall, lon));
    return {
      status: "ready",
      ambiguousDstFallback: readings.length > 1,
      input: { date, time, timeZone: zone, longitude: lon, city: resolved.city },
      readings,
      methodologyNote:
        "Year and Month follow astronomical solar-term instants (Li Chun & 12 Jie terms); Day and Hour follow local apparent solar time (NOAA Equation of Time + 4 min/deg longitude). Late Zi (23:00-23:59) keeps current solar Day and uses next day's stem for Hour.",
      references: {
        calculator: "https://nextmove.im/bazi/calculator",
        methodology: "https://nextmove.im/methodology",
        testVectors: "https://github.com/lkj1998/bazi-true-solar-time-test-vectors",
      },
    };
  }

  const bounds = [];
  for (const direction of [1, -1]) {
    const start = direction === 1 ? midnight : midnight + DAY_MS - MINUTE_MS;
    for (let i = 0; i < 1440; i++) {
      const wall = start + direction * i * MINUTE_MS;
      const instants = possibleInstants(formatter, offsets, wall);
      if (!instants.length) continue;
      bounds.push(direction === 1 ? instants[0] : instants[instants.length - 1]);
      break;
    }
  }
  if (bounds.length !== 2) {
    return {
      status: "skipped-day",
      message: `${date} was skipped on the civil calendar in ${zone}.`,
    };
  }
  const [first, last] = bounds.map((instant) =>
    computeBaziReadingAtInstant(instant, readWallTime(formatter, instant), lon).pillars,
  );
  const confirmed = {
    year: first.year === last.year ? first.year : null,
    month: first.month === last.month ? first.month : null,
    day: first.day === last.day ? first.day : null,
    hour: null,
  };
  return {
    status: "unknown-time",
    input: { date, time: null, timeZone: zone, longitude: lon, city: resolved.city },
    confirmedPillars: confirmed,
    dayMaster: confirmed.day
      ? {
          chinese: confirmed.day[0],
          ...STEM_META[confirmed.day[0]],
          guideUrl: `https://nextmove.im/bazi/day-master/${STEM_META[confirmed.day[0]].pinyin.toLowerCase()}`,
        }
      : null,
    methodologyNote:
      "When birth time is unknown, CardMove never assumes 12:00 noon. Only pillars invariant across the earliest and latest valid instants of the civil date are confirmed; uncertain pillars remain null.",
    references: {
      calculator: "https://nextmove.im/bazi/calculator",
      unknownTimeGuide: "https://nextmove.im/learn/en/wuxing/08-unknown-birth-time",
      methodology: "https://nextmove.im/methodology",
    },
  };
}

export function loadTestVectors() {
  const filePath = path.join(__dirname, "..", "data", "test-vectors.json");
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

export function runBaziTestVectors() {
  const dataset = loadTestVectors();
  const results = dataset.vectors.map((v) => {
    const [datePart, timePart] = v.recordedLocal.split("T");
    const [y, m, d] = datePart.split("-").map(Number);
    const [hh, mm, ss] = timePart.split(":").map(Number);
    const wallMs = Date.UTC(y, m - 1, d, hh, mm, ss);
    const instant = wallMs - v.utcOffsetMinutes * MINUTE_MS;
    const actual = computeBaziReadingAtInstant(instant, wallMs, v.longitudeDeg);
    const clockMatch = actual.apparentSolarClock === v.expectedApparentSolarClock;
    const pillarsMatch =
      actual.pillars.year === v.expectedPillars.year &&
      actual.pillars.month === v.expectedPillars.month &&
      actual.pillars.day === v.expectedPillars.day &&
      actual.pillars.hour === v.expectedPillars.hour;
    return {
      id: v.id,
      category: v.category,
      passed: clockMatch && pillarsMatch,
      expectedSolarClock: v.expectedApparentSolarClock,
      actualSolarClock: actual.apparentSolarClock,
      expectedPillars: v.expectedPillars,
      actualPillars: actual.pillars,
    };
  });
  const passed = results.filter((r) => r.passed).length;
  return {
    schemaVersion: dataset.schemaVersion,
    total: results.length,
    passed,
    failed: results.length - passed,
    allPassed: passed === results.length,
    source: dataset.source,
    results,
  };
}
