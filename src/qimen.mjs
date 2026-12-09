import { Solar } from "lunar-typescript";
import { parseAlmanacDate, publicSolarTermName } from "./almanac.mjs";

const MINUTE_MS = 60_000;
const REFERENCE_MINUTES = 480;
const STEMS = "甲乙丙丁戊己庚辛壬癸";
const BRANCHES = "子丑寅卯辰巳午未申酉戌亥";
const EARTH_PLATE_STEMS = "戊己庚辛壬癸丁丙乙";
const OPENING_INSTRUMENTS = Object.freeze({
  子: "戊", 戌: "己", 申: "庚", 午: "辛", 辰: "壬", 寅: "癸",
});

export const QIMEN_PALACES = Object.freeze([
  { number: 4, name: "Xun", chinese: "巽", direction: "SE" },
  { number: 9, name: "Li", chinese: "離", direction: "S" },
  { number: 2, name: "Kun", chinese: "坤", direction: "SW" },
  { number: 3, name: "Zhen", chinese: "震", direction: "E" },
  { number: 5, name: "Center", chinese: "中", direction: "Center" },
  { number: 7, name: "Dui", chinese: "兌", direction: "W" },
  { number: 8, name: "Gen", chinese: "艮", direction: "NE" },
  { number: 1, name: "Kan", chinese: "坎", direction: "N" },
  { number: 6, name: "Qian", chinese: "乾", direction: "NW" },
]);

const PALACE_RING = [1, 8, 3, 4, 9, 2, 7, 6];
const CENTER_PALACE = 5;
const CENTER_LODGING_PALACE = 2;

const STARS = [
  ["", ""],
  ["Tianpeng", "天蓬"],
  ["Tianrui", "天芮"],
  ["Tianchong", "天衝"],
  ["Tianfu", "天輔"],
  ["Tianqin", "天禽"],
  ["Tianxin", "天心"],
  ["Tianzhu", "天柱"],
  ["Tianren", "天任"],
  ["Tianying", "天英"],
].map(([name, chinese]) => ({ name, chinese }));

const GATES = [
  ["Rest", "休門"],
  ["Death", "死門"],
  ["Harm", "傷門"],
  ["Obstruction", "杜門"],
  ["Death", "死門"],
  ["Open", "開門"],
  ["Surprise", "驚門"],
  ["Life", "生門"],
  ["View", "景門"],
].map(([name, chinese]) => ({ name, chinese }));

const DEITIES = [
  ["Chief Deity", "值符"],
  ["Soaring Serpent", "螣蛇"],
  ["Great Yin", "太陰"],
  ["Six Harmonies", "六合"],
  ["White Tiger", "白虎"],
  ["Dark Warrior", "玄武"],
  ["Nine Earths", "九地"],
  ["Nine Heavens", "九天"],
].map(([name, chinese]) => ({ name, chinese }));

const JU_DATA = Object.freeze({
  冬至: [1, 7, 4], 小寒: [2, 8, 5], 大寒: [3, 9, 6], 立春: [8, 5, 2], 雨水: [9, 6, 3], 惊蛰: [1, 7, 4],
  春分: [3, 9, 6], 清明: [4, 1, 7], 谷雨: [5, 2, 8], 立夏: [4, 1, 7], 小满: [5, 2, 8], 芒种: [6, 3, 9],
  夏至: [-9, -3, -6], 小暑: [-8, -2, -5], 大暑: [-7, -1, -4], 立秋: [-2, -5, -8], 处暑: [-1, -4, -7], 白露: [-9, -3, -6],
  秋分: [-7, -4, -1], 寒露: [-6, -9, -3], 霜降: [-5, -8, -2], 立冬: [-6, -9, -3], 小雪: [-5, -8, -2], 大雪: [-4, -7, -1],
});

function wrap(index, size) {
  return ((index % size) + size) % size;
}

function lodgeCenter(palace) {
  return palace === CENTER_PALACE ? CENTER_LODGING_PALACE : palace;
}

function getChaiBuJu(jieQiName, dayGanZhi) {
  const dGanIdx = STEMS.indexOf(dayGanZhi[0]);
  const dZhiIdx = BRANCHES.indexOf(dayGanZhi[1]);
  const futouZhiIdx = wrap(dZhiIdx - (dGanIdx % 5), 12);
  const yuanMap = [0, 2, 1, 0, 2, 1, 0, 2, 1, 0, 2, 1];
  const juList = JU_DATA[jieQiName] ?? [1, 7, 4];
  return juList[yuanMap[futouZhiIdx]];
}

function earthPlateStems(juNum) {
  const direction = Math.sign(juNum);
  const start = Math.abs(juNum) - 1;
  return Object.fromEntries(
    Array.from(EARTH_PLATE_STEMS, (stem, offset) => [wrap(start + direction * offset, 9) + 1, [stem]]),
  );
}

function parseOffsetMinutes(offset) {
  const match = /^([+−-])(\d{2}):([0-5]\d)$/.exec(String(offset ?? "+08:00").trim());
  if (!match) return null;
  const [, sign, hours, minutes] = match;
  const abs = Number(hours) * 60 + Number(minutes);
  const value = sign === "+" ? abs : -abs;
  return value >= -720 && value <= 840 ? value : null;
}

function formatOffset(minutes) {
  const abs = Math.abs(minutes);
  return `${minutes < 0 ? "-" : "+"}${String(Math.floor(abs / 60)).padStart(2, "0")}:${String(abs % 60).padStart(2, "0")}`;
}

export function calculateQimenDunjia({ date, time, utcOffset = "+08:00" }) {
  const parsed = parseAlmanacDate(date);
  const offsetMin = parseOffsetMinutes(utcOffset);
  if (!parsed) {
    return { status: "error", code: "invalid-date", message: "date must be YYYY-MM-DD between 1901-01-01 and 2100-12-31." };
  }
  if (offsetMin === null) {
    return { status: "error", code: "invalid-offset", message: 'utcOffset must be ±HH:MM (e.g. "+08:00", "-05:00").' };
  }
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(time ?? ""))) {
    return { status: "error", code: "invalid-time", message: "time must be 24-hour HH:mm." };
  }

  const [hh, mm] = time.split(":").map(Number);
  const instant = parsed.date.getTime() + (hh * 60 + mm - offsetMin) * MINUTE_MS;
  const ref = new Date(instant + REFERENCE_MINUTES * MINUTE_MS);
  const refIso = ref.toISOString();
  const referenceDate = refIso.slice(0, 10);
  const referenceTime = refIso.slice(11, 16);
  if (!parseAlmanacDate(referenceDate)) {
    return { status: "error", code: "out-of-range", message: "UTC+08:00 reference date is outside 1901-2100." };
  }

  const solar = Solar.fromYmdHms(
    ref.getUTCFullYear(),
    ref.getUTCMonth() + 1,
    ref.getUTCDate(),
    ref.getUTCHours(),
    ref.getUTCMinutes(),
    0,
  );
  const lunar = solar.getLunar();
  const term = lunar.getPrevJieQi(false);
  const termChinese = term.getName();
  const day = lunar.getDayInGanZhi();
  const hour = lunar.getTimeInGanZhi();
  const juNum = getChaiBuJu(termChinese, day);
  const groundStems = earthPlateStems(juNum);

  const stemIndex = STEMS.indexOf(hour[0]);
  const branchIndex = BRANCHES.indexOf(hour[1]);
  const openingBranch = BRANCHES[wrap(branchIndex - stemIndex, 12)];
  const instrument = OPENING_INSTRUMENTS[openingBranch];
  const palaceOf = (stem) => QIMEN_PALACES.find(({ number }) => groundStems[number][0] === stem).number;
  const openingPalace = palaceOf(instrument);
  const starFlight = palaceOf(stemIndex === 0 ? instrument : hour[0]);
  const direction = Math.sign(juNum);
  const gateFlight = wrap(openingPalace - 1 + direction * stemIndex, 9) + 1;
  const starPalace = lodgeCenter(starFlight);
  const gatePalace = lodgeCenter(gateFlight);
  const ringIndex = (palace) => PALACE_RING.indexOf(palace);
  const openingIndex = ringIndex(lodgeCenter(openingPalace));
  const chiefStarIndex = ringIndex(starPalace);
  const starRotation = chiefStarIndex - openingIndex;
  const gateRotation = ringIndex(gatePalace) - openingIndex;

  const centerStem = groundStems[CENTER_PALACE][0];
  const centerHeavenLodgesIn = PALACE_RING[wrap(ringIndex(CENTER_LODGING_PALACE) + starRotation, PALACE_RING.length)];

  const southUpGrid = QIMEN_PALACES.map((meta) => {
    if (meta.number === CENTER_PALACE) {
      return {
        ...meta,
        earthStems: [...groundStems[CENTER_PALACE]],
        lodgesInPalace: CENTER_LODGING_PALACE,
        heavenLodgesInPalace: centerHeavenLodgesIn,
        note: "Center 5 earth stem lodges with Kun 2; Tianqin travels with Tianrui.",
      };
    }
    const idx = ringIndex(meta.number);
    const starHome = PALACE_RING[wrap(idx - starRotation, PALACE_RING.length)];
    const gateHome = PALACE_RING[wrap(idx - gateRotation, PALACE_RING.length)];
    const stars = [STARS[starHome]];
    const heavenStems = [...groundStems[starHome]];
    if (starHome === CENTER_LODGING_PALACE) {
      stars.push(STARS[CENTER_PALACE]);
      heavenStems.push(centerStem);
    }
    const earthStems = [...groundStems[meta.number]];
    if (meta.number === CENTER_LODGING_PALACE) {
      earthStems.push(centerStem);
    }
    const deity = DEITIES[wrap(direction * (idx - chiefStarIndex), DEITIES.length)];
    return {
      ...meta,
      stars,
      gate: GATES[gateHome - 1],
      deity,
      heavenStems,
      earthStems,
    };
  });

  return {
    status: "ready",
    input: { date, time, utcOffset: formatOffset(offsetMin) },
    referenceClockUtc8: `${referenceDate} ${referenceTime}`,
    solarTerm: {
      chinese: termChinese,
      english: publicSolarTermName(termChinese),
      startsAtUtc8: term.getSolar().toYmdHms(),
    },
    polarity: juNum > 0 ? "Yang Dun" : "Yin Dun",
    juNumber: Math.abs(juNum),
    signedJu: juNum,
    label: `${juNum > 0 ? "Yang Dun" : "Yin Dun"} ${Math.abs(juNum)}`,
    dayPillar: day,
    hourPillar: hour,
    xunHead: `甲${openingBranch}`,
    xunInstrument: instrument,
    chiefStar: { ...STARS[openingPalace], palace: starPalace, fromCenter: starFlight === CENTER_PALACE },
    chiefGate: { ...GATES[openingPalace - 1], palace: gatePalace, fromCenter: gateFlight === CENTER_PALACE },
    southUpNinePalaces: southUpGrid,
    methodologyNote:
      "Rotating-plate Hourly Qi Men Dun Jia (Chai Bu Ju, UTC+08:00 Hong Kong Observatory solar-term reference; Center 5 lodges in Kun 2; classical source: Dunjia Yanyi vols. 1-2).",
    references: {
      calculator: "https://nextmove.im/qimen/calculator",
      guide: "https://nextmove.im/learn/en/qimen/01-what-is-qimen",
      ninePalaces: "https://nextmove.im/learn/en/qimen/02-jiugong",
    },
  };
}
