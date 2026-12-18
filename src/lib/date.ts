const pad = (n: number) => String(n).padStart(2, "0");

export const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

export function toYmd(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseYmd(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function todayYmd(): string {
  return toYmd(new Date());
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function addDays(ymd: string, days: number): string {
  const d = parseYmd(ymd);
  d.setDate(d.getDate() + days);
  return toYmd(d);
}

export function addYears(ymd: string, years: number): string {
  const d = parseYmd(ymd);
  const month = d.getMonth();
  d.setFullYear(d.getFullYear() + years);
  // 2/29 → 2/28 補正
  if (d.getMonth() !== month) d.setDate(0);
  return toYmd(d);
}

export function diffDays(fromYmd: string, toYmdStr: string): number {
  const a = parseYmd(fromYmd).getTime();
  const b = parseYmd(toYmdStr).getTime();
  return Math.round((b - a) / 86400000);
}

export function formatJpDate(ymd: string, withWeekday = true): string {
  const d = parseYmd(ymd);
  const base = `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
  return withWeekday ? `${base}（${WEEKDAYS[d.getDay()]}）` : base;
}

export function formatShortDate(ymd: string): string {
  const d = parseYmd(ymd);
  return `${d.getMonth() + 1}/${d.getDate()}（${WEEKDAYS[d.getDay()]}）`;
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
}

export function formatTime(iso: string): string {
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function fromMinutes(min: number): string {
  return `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
}

/** 日付 + 時刻 → ISO */
export function isoAt(ymd: string, hhmm: string): string {
  const d = parseYmd(ymd);
  const [h, m] = hhmm.split(":").map(Number);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
}

export function yen(n: number): string {
  return `¥${n.toLocaleString("ja-JP")}`;
}

export function epochMs(): number {
  return Date.now();
}
