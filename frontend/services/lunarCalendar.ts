import { CELESTIAL_STEMS, TERRESTRIAL_BRANCHES, getCanChiNapAm } from '../constants';

/**
 * Thuật toán thiên văn chuyển đổi Lịch Âm Dương Việt Nam (Múi giờ GMT+7)
 * Tính điểm Sóc (New Moon) và Tiết Khí dựa trên cơ học thiên thể Jean Meeus
 */

const PI = Math.PI;

// Chuyển ngày Dương lịch sang Julian Day Number (JDN)
export function jdFromDate(dd: number, mm: number, yy: number): number {
  let y = yy;
  let m = mm;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + dd + b - 1524;
}

// Chuyển Julian Day Number sang ngày Dương lịch (dd, mm, yyyy)
export function jdToDate(jd: number): { day: number; month: number; year: number } {
  const z = Math.floor(jd + 0.5);
  const f = (jd + 0.5) - z;
  let alpha = Math.floor((z - 1867216.25) / 36524.25);
  let a = z + 1 + alpha - Math.floor(alpha / 4);
  let b = a + 1524;
  let c = Math.floor((b - 122.1) / 365.25);
  let d = Math.floor(365.25 * c);
  let e = Math.floor((b - d) / 30.6001);
  let day = b - d - Math.floor(30.6001 * e) + f;
  let month = e < 14 ? e - 1 : e - 13;
  let year = month > 2 ? c - 4716 : c - 4715;
  return { day: Math.floor(day), month, year };
}

// Ngày Sóc (trăng mới) thứ k, theo thuật toán Hồ Ngọc Đức (dựa trên Jean Meeus, "Astronomical Algorithms").
function getNewMoonDay(k: number, timezone = 7): number {
  const T = k / 1236.85;
  const T2 = T * T;
  const T3 = T2 * T;
  const dr = PI / 180;
  let Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
  Jd1 = Jd1 + 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
  const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
  C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
  C1 = C1 - 0.0004 * Math.sin(dr * 3 * Mpr);
  C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
  C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
  C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
  C1 = C1 + 0.0010 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
  const deltat = T < -11
    ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3
    : -0.000278 + 0.000265 * T + 0.000262 * T2;
  const JdNew = Jd1 + C1 - deltat;
  return Math.floor(JdNew + 0.5 + timezone / 24);
}

// Vị trí Mặt Trời lúc 0 giờ ngày jdn theo 24 Tiết khí (0 = Xuân phân 0°, 1 = Thanh minh 15°, ..., 18 = Đông chí 270°, ..., 23 = Kinh trập 345°).
function getSunLongitude24(jdn: number, timezone = 7): number {
  const T = (jdn - 2451545.5 - timezone / 24) / 36525;
  const T2 = T * T;
  const dr = PI / 180;
  const M = 357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  let DL = (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
  DL = DL + (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.00029 * Math.sin(dr * 3 * M);
  let L = (L0 + DL) * dr;
  L = L - PI * 2 * Math.floor(L / (PI * 2));
  return Math.floor((L / PI) * 12);
}

/**
 * Chỉ số 24 Tiết khí (0..23) tại cuối ngày dương lịch dd/mm/yyyy (UTC+7).
 * Dùng để nhận biết ngày bước sang tiết khí mới khi so với ngày hôm trước.
 */
export function getSolarTermIndex(dd: number, mm: number, yy: number, timezone = 7): number {
  const jdn = jdFromDate(dd, mm, yy);
  return getSunLongitude24(jdn + 1, timezone);
}

// Vị trí Mặt Trời lúc 0 giờ ngày jdn, chia 12 phần (0..11), theo thuật toán Hồ Ngọc Đức.
function getSunLongitude(jdn: number, timezone = 7): number {
  const T = (jdn - 2451545.5 - timezone / 24) / 36525;
  const T2 = T * T;
  const dr = PI / 180;
  const M = 357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  let DL = (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
  DL = DL + (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.00029 * Math.sin(dr * 3 * M);
  let L = (L0 + DL) * dr;
  L = L - PI * 2 * Math.floor(L / (PI * 2));
  return Math.floor((L / PI) * 6);
}

// Tháng 11 âm lịch (tháng có Đông chí) của năm yy, theo thuật toán Hồ Ngọc Đức.
function getLunarMonth11(yy: number, timezone = 7): number {
  const off = jdFromDate(31, 12, yy) - 2415021;
  const k = Math.floor(off / 29.530588853);
  let nm = getNewMoonDay(k, timezone);
  if (getSunLongitude(nm, timezone) >= 9) nm = getNewMoonDay(k - 1, timezone);
  return nm;
}

// Vị trí tháng nhuận tính từ tháng 11 (năm có 13 tháng), theo thuật toán Hồ Ngọc Đức.
function getLeapMonthOffset(a11: number, timezone = 7): number {
  const k = Math.floor((a11 - 2415021.076998695) / 29.530588853 + 0.5);
  let i = 1;
  let arc = getSunLongitude(getNewMoonDay(k + i, timezone), timezone);
  let last: number;
  do {
    last = arc;
    i++;
    arc = getSunLongitude(getNewMoonDay(k + i, timezone), timezone);
  } while (arc !== last && i < 14);
  return i - 1;
}

export interface LunarDateResult {
  lunarDay: number;
  lunarMonth: number;
  lunarYear: number;
  isLeap: boolean;
  canChiYear: string;
  canChiMonth: string;
  canChiDay: string;
  napAm: string;
  solarDay: number;
  solarMonth: number;
  solarYear: number;
}

/**
 * Đổi ngày Dương lịch sang Âm lịch (Việt Nam UTC+7)
 */
export function convertSolar2Lunar(dd: number, mm: number, yy: number, timezone = 7): LunarDateResult {
  const currentJd = jdFromDate(dd, mm, yy);
  const k = Math.floor((currentJd - 2415021.076998695) / 29.530588853);
  let monthStart = getNewMoonDay(k + 1, timezone);
  if (monthStart > currentJd) monthStart = getNewMoonDay(k, timezone);

  let a11 = getLunarMonth11(yy, timezone);
  let b11 = a11;
  let lunarYear: number;
  if (a11 >= monthStart) {
    lunarYear = yy;
    a11 = getLunarMonth11(yy - 1, timezone);
  } else {
    lunarYear = yy + 1;
    b11 = getLunarMonth11(yy + 1, timezone);
  }
  const lunarDay = currentJd - monthStart + 1;
  const diff = Math.floor((monthStart - a11) / 29);
  let isLeap = false;
  let lunarMonth = diff + 11;
  if (b11 - a11 > 365) {
    const leapMonthDiff = getLeapMonthOffset(a11, timezone);
    if (diff >= leapMonthDiff) {
      lunarMonth = diff + 10;
      if (diff === leapMonthDiff) isLeap = true;
    }
  }
  if (lunarMonth > 12) lunarMonth -= 12;
  if (lunarMonth >= 11 && diff < 4) lunarYear -= 1;

  // Tra Can Chi Năm và Nạp Âm từ constants Lục Thập Hoa Giáp
  const hoaGiap = getCanChiNapAm(lunarYear);

  // Tính Can Chi Tháng
  // Can tháng = (Can Năm * 2 + Tháng Âm + 1) % 10
  const yearStemIdx = (lunarYear - 4) % 10 >= 0 ? (lunarYear - 4) % 10 : (lunarYear - 4) % 10 + 10;
  const monthStemIdx = (yearStemIdx * 2 + lunarMonth + 1) % 10;
  const monthBranchIdx = (lunarMonth + 1) % 12; // Tháng 1 là Dần (2), tháng 2 Mão (3)...
  const canChiMonth = `${CELESTIAL_STEMS[monthStemIdx]} ${TERRESTRIAL_BRANCHES[monthBranchIdx]}`;

  // Tính Can Chi Ngày theo Julian Day Number
  // JD 2451545 (1/1/2000) là ngày Mậu Ngọ (Canh 4, Chi 6)
  const dayStemIdx = Math.floor(currentJd + 9.5) % 10;
  const dayBranchIdx = Math.floor(currentJd + 1.5) % 12;
  const canChiDay = `${CELESTIAL_STEMS[dayStemIdx]} ${TERRESTRIAL_BRANCHES[dayBranchIdx]}`;

  return {
    lunarDay,
    lunarMonth,
    lunarYear,
    isLeap,
    canChiYear: hoaGiap.canChi,
    canChiMonth,
    canChiDay,
    napAm: hoaGiap.napAm,
    solarDay: dd,
    solarMonth: mm,
    solarYear: yy
  };
}

/**
 * Đổi ngày Âm lịch sang Dương lịch (Việt Nam UTC+7)
 */
export function convertLunar2Solar(
  lunarDay: number,
  lunarMonth: number,
  lunarYear: number,
  isLeapMonth = false,
  timezone = 7
): { day: number; month: number; year: number; canChiYear: string; canChiMonth: string; canChiDay: string; napAm: string } {
  let a11: number;
  let b11: number;
  if (lunarMonth < 11) {
    a11 = getLunarMonth11(lunarYear - 1, timezone);
    b11 = getLunarMonth11(lunarYear, timezone);
  } else {
    a11 = getLunarMonth11(lunarYear, timezone);
    b11 = getLunarMonth11(lunarYear + 1, timezone);
  }
  const k = Math.floor(0.5 + (a11 - 2415021.076998695) / 29.530588853);
  let offset = lunarMonth - 11;
  if (offset < 0) offset += 12;
  if (b11 - a11 > 365) {
    const leapOff = getLeapMonthOffset(a11, timezone);
    let leapMonth = leapOff - 2;
    if (leapMonth < 0) leapMonth += 12;
    if (isLeapMonth && lunarMonth !== leapMonth) {
      throw new Error('Ngày âm lịch hoặc tháng nhuận này không tồn tại trong năm đã chọn.');
    } else if (isLeapMonth || offset >= leapOff) {
      offset += 1;
    }
  } else if (isLeapMonth) {
    throw new Error('Ngày âm lịch hoặc tháng nhuận này không tồn tại trong năm đã chọn.');
  }

  const newMoonJd = getNewMoonDay(k + offset, timezone);
  const targetJd = newMoonJd + lunarDay - 1;
  const dateObj = jdToDate(targetJd);

  // Lấy can chi ngày tháng
  const full = convertSolar2Lunar(dateObj.day, dateObj.month, dateObj.year, timezone);

  return {
    day: dateObj.day,
    month: dateObj.month,
    year: dateObj.year,
    canChiYear: full.canChiYear,
    canChiMonth: full.canChiMonth,
    canChiDay: full.canChiDay,
    napAm: full.napAm
  };
}

