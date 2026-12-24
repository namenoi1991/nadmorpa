import {
  Appointment,
  formatPatientDisplay,
  PatientView,
  resolveCaregiverById,
  TranslatedAppointmentFields,
} from '../types/appointment';
import { AppLanguage, TRANSLATIONS } from '../i18n/translations';

export const THAI_MONTHS_FULL = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

export const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

export const THAI_WEEKDAYS_SHORT = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];

export const THAI_WEEKDAYS_FULL = [
  'วันอาทิตย์',
  'วันจันทร์',
  'วันอังคาร',
  'วันพุธ',
  'วันพฤหัสบดี',
  'วันศุกร์',
  'วันเสาร์',
];

const MONTHS_FULL_BY_LANG: Record<AppLanguage, string[]> = {
  th: THAI_MONTHS_FULL,
  zh: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
  en: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
  ja: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
  ko: ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'],
  ru: [
    'Январь',
    'Февраль',
    'Март',
    'Апрель',
    'Май',
    'Июнь',
    'Июль',
    'Август',
    'Сентябрь',
    'Октябрь',
    'Ноябрь',
    'Декабрь',
  ],
};

const MONTHS_SHORT_BY_LANG: Record<AppLanguage, string[]> = {
  th: THAI_MONTHS_SHORT,
  zh: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  ja: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
  ko: ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'],
  ru: ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'],
};

const WEEKDAYS_SHORT_BY_LANG: Record<AppLanguage, string[]> = {
  th: THAI_WEEKDAYS_SHORT,
  zh: ['日', '一', '二', '三', '四', '五', '六'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  ja: ['日', '月', '火', '水', '木', '金', '土'],
  ko: ['일', '월', '화', '수', '목', '금', '토'],
  ru: ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'],
};

const WEEKDAYS_FULL_BY_LANG: Record<AppLanguage, string[]> = {
  th: THAI_WEEKDAYS_FULL,
  zh: ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  ja: ['日曜日', '月曜日', '火曜日', '水曜日', '木曜日', '金曜日', '土曜日'],
  ko: ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'],
  ru: ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'],
};

export function getMonthNamesFull(lang: AppLanguage = 'th'): string[] {
  return MONTHS_FULL_BY_LANG[lang] ?? THAI_MONTHS_FULL;
}

export function getMonthNamesShort(lang: AppLanguage = 'th'): string[] {
  return MONTHS_SHORT_BY_LANG[lang] ?? THAI_MONTHS_SHORT;
}

export function getWeekdayNamesShort(lang: AppLanguage = 'th'): string[] {
  return WEEKDAYS_SHORT_BY_LANG[lang] ?? THAI_WEEKDAYS_SHORT;
}

export function formatDisplayYear(ceYear: number, lang: AppLanguage = 'th'): string {
  if (lang === 'th') return `พ.ศ. ${ceYear + 543}`;
  if (lang === 'zh' || lang === 'ja') return `${ceYear}年`;
  if (lang === 'ko') return `${ceYear}년`;
  if (lang === 'ru') return `${ceYear} г.`;
  return String(ceYear);
}

export function formatMonthYearHeading(
  ceYear: number,
  monthIndex: number,
  lang: AppLanguage = 'th',
): string {
  const monthName = getMonthNamesFull(lang)[monthIndex] ?? '';
  if (lang === 'th') return `${monthName} ${ceYear + 543}`;
  if (lang === 'zh' || lang === 'ja') return `${ceYear}年${monthName}`;
  if (lang === 'ko') return `${ceYear}년 ${monthName}`;
  return `${monthName} ${ceYear}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseISODate(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const dt = new Date(year, month, day);
  if (dt.getFullYear() !== year || dt.getMonth() !== month || dt.getDate() !== day) {
    return null;
  }
  return dt;
}

export function toBuddhistYear(ceYear: number): number {
  return ceYear + 543;
}

export function formatThaiDateShort(iso: string, lang: AppLanguage = 'th'): string {
  const dt = parseISODate(iso);
  if (!dt) return iso;
  const y = dt.getFullYear();
  const m = dt.getMonth();
  const d = dt.getDate();

  if (lang === 'th') {
    return `${d} ${THAI_MONTHS_SHORT[m]} ${toBuddhistYear(y)}`;
  }
  if (lang === 'zh' || lang === 'ja') {
    return `${y}年${m + 1}月${d}日`;
  }
  if (lang === 'ko') {
    return `${y}.${m + 1}.${d}`;
  }
  if (lang === 'ru') {
    return `${d} ${MONTHS_SHORT_BY_LANG.ru[m]} ${y}`;
  }
  return `${MONTHS_SHORT_BY_LANG.en[m]} ${d}, ${y}`;
}

export function formatThaiDateFull(iso: string, lang: AppLanguage = 'th'): string {
  const dt = parseISODate(iso);
  if (!dt) return iso;
  const y = dt.getFullYear();
  const m = dt.getMonth();
  const d = dt.getDate();
  const weekday = WEEKDAYS_FULL_BY_LANG[lang][dt.getDay()];

  if (lang === 'th') {
    return `${weekday}ที่ ${d} ${THAI_MONTHS_FULL[m]} ${toBuddhistYear(y)}`;
  }
  if (lang === 'zh') {
    return `${y}年${m + 1}月${d}日 ${weekday}`;
  }
  if (lang === 'ja') {
    return `${y}年${m + 1}月${d}日 (${WEEKDAYS_SHORT_BY_LANG.ja[dt.getDay()]})`;
  }
  if (lang === 'ko') {
    return `${y}년 ${m + 1}월 ${d}일 (${WEEKDAYS_SHORT_BY_LANG.ko[dt.getDay()]})`;
  }
  if (lang === 'ru') {
    return `${weekday}, ${d} ${MONTHS_SHORT_BY_LANG.ru[m]} ${y}`;
  }
  return `${weekday}, ${MONTHS_FULL_BY_LANG.en[m]} ${d}, ${y}`;
}

export function formatTimeDisplay(time: string, lang: AppLanguage = 'th'): string {
  return lang === 'th' ? `${time}\u00A0น.` : time;
}

export function diffDaysFromReference(targetISO: string, referenceISO: string): number {
  const target = parseISODate(targetISO);
  const ref = parseISODate(referenceISO);
  if (!target || !ref) return 0;
  const targetUtc = Date.UTC(target.getFullYear(), target.getMonth(), target.getDate());
  const refUtc = Date.UTC(ref.getFullYear(), ref.getMonth(), ref.getDate());
  return Math.round((targetUtc - refUtc) / 86_400_000);
}

export interface CountdownLabel {
  diffDays: number;
  text: string;
  tone: 'today' | 'soon' | 'upcoming' | 'past';
}

export function getCountdownInfo(
  targetISO: string,
  referenceISO: string,
  lang: AppLanguage = 'th',
): CountdownLabel {
  const diffDays = diffDaysFromReference(targetISO, referenceISO);
  const absDays = Math.abs(diffDays);

  if (diffDays === 0) {
    const todayText: Record<AppLanguage, string> = {
      th: 'วันนี้นัด',
      zh: '今天就诊',
      en: 'Today',
      ja: '本日予約',
      ko: '오늘 예약',
      ru: 'Сегодня',
    };
    return { diffDays, text: todayText[lang], tone: 'today' };
  }

  if (diffDays === 1) {
    const tomorrowText: Record<AppLanguage, string> = {
      th: 'พรุ่งนี้ (อีก 1 วัน)',
      zh: '明天（1 天后）',
      en: 'Tomorrow (in 1 day)',
      ja: '明日（あと1日）',
      ko: '내일 (1일 후)',
      ru: 'Завтра (через 1 дн.)',
    };
    return { diffDays, text: tomorrowText[lang], tone: 'soon' };
  }

  if (diffDays > 1) {
    const futureText: Record<AppLanguage, string> = {
      th: `อีก ${diffDays} วัน`,
      zh: `${diffDays} 天后`,
      en: `In ${diffDays} days`,
      ja: `あと${diffDays}日`,
      ko: `${diffDays}일 후`,
      ru: `Через ${diffDays} дн.`,
    };
    return {
      diffDays,
      text: futureText[lang],
      tone: diffDays <= 7 ? 'soon' : 'upcoming',
    };
  }

  const pastText: Record<AppLanguage, string> = {
    th: `ผ่านมาแล้ว ${absDays} วัน`,
    zh: `已过去 ${absDays} 天`,
    en: `${absDays} days ago`,
    ja: `${absDays}日前`,
    ko: `${absDays}일 전`,
    ru: `${absDays} дн. назад`,
  };
  return {
    diffDays,
    text: pastText[lang],
    tone: 'past',
  };
}

export function sortAppointmentsByDateTime(list: Appointment[]): Appointment[] {
  return [...list].sort((a, b) => {
    const dateCompare = a.date.localeCompare(b.date);
    if (dateCompare !== 0) return dateCompare;
    return a.time.localeCompare(b.time);
  });
}

export function buildLineSummaryText(
  appt: Appointment,
  referenceDateISO: string,
  patient?: PatientView | null,
  lang: AppLanguage = 'th',
  translated?: Partial<TranslatedAppointmentFields> | null,
): string {
  const t = TRANSLATIONS[lang];
  const countdown = getCountdownInfo(appt.date, referenceDateISO, lang);
  const companionsText =
    appt.companions.length > 0
      ? appt.companions
          .map((id) => resolveCaregiverById(id, patient?.caregivers)?.name ?? id)
          .join(', ')
      : t.noCompanionYet;

  const hospital = translated?.hospital || appt.hospital;
  const department = translated?.department || appt.department;
  const clinicLocation = translated?.clinicLocation ?? appt.clinicLocation;
  const doctorName = translated?.doctorName ?? appt.doctorName;
  const instructions = translated?.instructions ?? appt.instructions;
  const notes = translated?.notes ?? appt.notes;

  const statusLabel =
    appt.status === 'completed'
      ? t.statusCompleted
      : appt.status === 'postponed'
        ? t.statusPostponed
        : t.statusPending;

  const lines: string[] = [`🏥 ${t.appName}`];

  if (patient) {
    const patientDisplay = translated?.patientName
      ? patient.nickname
        ? `${patient.nickname} (${translated.patientName})`
        : translated.patientName
      : formatPatientDisplay(patient);
    lines.push(`👤 ${t.patientLabel}: ${patientDisplay}`);
  }

  lines.push(
    `📅 ${t.dateLabel}: ${formatThaiDateFull(appt.date, lang)} (${countdown.text})`,
    `⏰ ${t.timeLabel}: ${formatTimeDisplay(appt.time, lang)}`,
    `🏨 ${t.hospitalLabel}: ${hospital}`,
    `🩺 ${t.departmentLabel}: ${department}`,
  );

  if (appt.patientHN?.trim()) {
    lines.push(`🪪 ${t.hnLabel}: ${appt.patientHN.trim()}`);
  }

  if (clinicLocation?.trim()) {
    lines.push(`📍 ${t.clinicLocationLabel}: ${clinicLocation.trim()}`);
  }

  if (appt.departmentPhone?.trim()) {
    lines.push(`📞 ${t.phoneLabel}: ${appt.departmentPhone.trim()}`);
  }

  if (doctorName.trim()) {
    lines.push(`👨‍⚕️ ${t.doctorLabel}: ${doctorName.trim()}`);
  }

  lines.push(`🚗 ${t.companionLabel}: ${companionsText}`);

  if (instructions.trim()) {
    lines.push(`⚠️ ${t.preparationLabel}: ${instructions.trim()}`);
  }

  if (notes.trim()) {
    lines.push(`📝 ${t.notesLabel}: ${notes.trim()}`);
  }

  lines.push(`📌 ${t.statusLabel}: ${statusLabel}`);

  return lines.join('\n');
}

export interface CalendarCell {
  iso: string;
  day: number;
  inCurrentMonth: boolean;
}

export function buildMonthGrid(year: number, monthIndex: number): CalendarCell[] {
  const firstDay = new Date(year, monthIndex, 1);
  const startWeekday = firstDay.getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const prevMonthDays = new Date(year, monthIndex, 0).getDate();

  const cells: CalendarCell[] = [];

  for (let i = startWeekday - 1; i >= 0; i--) {
    const d = prevMonthDays - i;
    const prevDate = new Date(year, monthIndex - 1, d);
    const iso = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ iso, day: d, inCurrentMonth: false });
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ iso, day: d, inCurrentMonth: true });
  }

  const totalCells = cells.length <= 35 ? 35 : 42;
  let nextDay = 1;
  while (cells.length < totalCells) {
    const nextDate = new Date(year, monthIndex + 1, nextDay);
    const iso = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}-${String(nextDay).padStart(2, '0')}`;
    cells.push({ iso, day: nextDay, inCurrentMonth: false });
    nextDay++;
  }

  return cells;
}
