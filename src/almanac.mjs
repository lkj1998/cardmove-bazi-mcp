import { Solar } from "lunar-typescript";

export const ALMANAC_FIRST_DATE = "1901-01-01";
export const ALMANAC_LAST_DATE = "2100-12-31";

const SOLAR_TERMS = Object.freeze({
  小寒: "Minor Cold", 大寒: "Major Cold", 立春: "Start of Spring", 雨水: "Rain Water",
  惊蛰: "Awakening of Insects", 春分: "Spring Equinox", 清明: "Clear and Bright", 谷雨: "Grain Rain",
  立夏: "Start of Summer", 小满: "Grain Buds", 芒种: "Grain in Ear", 夏至: "Summer Solstice",
  小暑: "Minor Heat", 大暑: "Major Heat", 立秋: "Start of Autumn", 处暑: "End of Heat",
  白露: "White Dew", 秋分: "Autumn Equinox", 寒露: "Cold Dew", 霜降: "Frost Descent",
  立冬: "Start of Winter", 小雪: "Minor Snow", 大雪: "Major Snow", 冬至: "Winter Solstice",
});

const ACTIVITIES = Object.freeze({
  祭祀: "Ceremonial offerings", 会亲友: "Visit friends or relatives", 出行: "Travel", 入学: "Begin studies",
  嫁娶: "Hold a wedding", 纳采: "Exchange betrothal gifts", 裁衣: "Cut cloth for clothes",
  移徙: "Move home", 入宅: "Enter a new home", 理发: "Cut hair", 栽种: "Plant crops",
  开市: "Open a market or shop", 修造: "Renovate a building", 动土: "Break ground",
  雕刻: "Carve or engrave", 扫舍: "Clean the home", 安门: "Install a gate",
  订盟: "Make a formal agreement", 冠笄: "Hold a coming-of-age ceremony", 塑绘: "Paint or sculpt",
});

export function publicSolarTermName(chinese) {
  return SOLAR_TERMS[chinese] ?? chinese;
}

export function parseAlmanacDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value ?? "")) || value < ALMANAC_FIRST_DATE || value > ALMANAC_LAST_DATE) {
    return null;
  }
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.toISOString().slice(0, 10) !== value) return null;
  return { year, month, day, date };
}

export function todayInUtc8() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const byType = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${byType.year}-${byType.month}-${byType.day}`;
}

function formatTerm(term) {
  const chinese = term.getName();
  const solar = term.getSolar();
  return {
    chinese,
    english: publicSolarTermName(chinese),
    dateUtc8: solar.toYmd(),
    timeUtc8: solar.toYmdHms().slice(11, 16),
  };
}

function mapActivities(list) {
  return list.flatMap((chinese) => (ACTIVITIES[chinese] ? [{ chinese, english: ACTIVITIES[chinese] }] : []));
}

export function getChineseAlmanac({ date } = {}) {
  const target = date ? String(date).trim() : todayInUtc8();
  const parsed = parseAlmanacDate(target);
  if (!parsed) {
    return { status: "error", code: "invalid-date", message: "date must be YYYY-MM-DD between 1901-01-01 and 2100-12-31." };
  }
  const lunar = Solar.fromYmdHms(parsed.year, parsed.month, parsed.day, 12, 0, 0).getLunar();
  const latestTerm = formatTerm(lunar.getPrevJieQi(true));
  return {
    status: "ready",
    gregorianDate: target,
    weekday: new Intl.DateTimeFormat("en", { weekday: "long", timeZone: "UTC" }).format(parsed.date),
    lunar: {
      year: lunar.getYear(),
      month: Math.abs(lunar.getMonth()),
      day: lunar.getDay(),
      isLeapMonth: lunar.getMonth() < 0,
      chinese: `${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`,
      yearGanZhi: lunar.getYearInGanZhi(),
      monthGanZhi: lunar.getMonthInGanZhi(),
      dayGanZhi: lunar.getDayInGanZhi(),
    },
    solarTermOfDay: latestTerm.dateUtc8 === target ? latestTerm : null,
    previousSolarTerm: latestTerm,
    nextSolarTerm: formatTerm(lunar.getNextJieQi(true)),
    suitableYi: mapActivities(lunar.getDayYi()),
    avoidedJi: mapActivities(lunar.getDayJi()),
    references: {
      almanacToday: "https://nextmove.im/almanac/today",
      solarTerms: "https://nextmove.im/solar-terms",
    },
  };
}
