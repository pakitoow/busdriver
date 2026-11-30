/** French display helpers shared by all screens. Dates are shown in the device's local time. */

const pad = (n: number) => String(n).padStart(2, '0');

/** "2026-11-02T07:30:00Z" → "07:30" (local time) */
export function formatTime(iso: string | Date): string {
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** 400 → "6 h 40", 55 → "55 min" */
export function formatDuration(totalMinutes: number): string {
  const minutes = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${pad(m)}`;
}

/** Minutes between two dates (rounded). */
export function minutesBetween(start: string | Date, end: string | Date): number {
  return Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60000);
}

const DAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const MONTHS = [
  'janvier',
  'février',
  'mars',
  'avril',
  'mai',
  'juin',
  'juillet',
  'août',
  'septembre',
  'octobre',
  'novembre',
  'décembre',
];
const MONTHS_SHORT = [
  'janv.',
  'févr.',
  'mars',
  'avr.',
  'mai',
  'juin',
  'juil.',
  'août',
  'sept.',
  'oct.',
  'nov.',
  'déc.',
];

/** → "Lundi 2 novembre" */
export function formatLongDate(iso: string | Date): string {
  const d = new Date(iso);
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

/** → "Lun." */
export function formatShortDay(iso: string | Date): string {
  return `${DAYS[new Date(iso).getDay()].slice(0, 3)}.`;
}

/** → "Ven. 30 oct." */
export function formatShortDate(iso: string | Date): string {
  const d = new Date(iso);
  return `${formatShortDay(d)} ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
}

/** "Youssef", "Benali" → "YB" */
export function initials(firstName: string, lastName: string): string {
  return `${firstName[0] ?? ''}${lastName[0] ?? ''}`.toUpperCase();
}

// Days ---------------------------------------------------------------------------

/** Local day key used by the API: "2026-11-02". */
export function toDayKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** "2026-11-02" → local midnight. */
export function fromDayKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function isSameDay(a: string | Date, b: string | Date): boolean {
  return toDayKey(new Date(a)) === toDayKey(new Date(b));
}

/** Monday of the week containing `date` (local midnight). */
export function startOfWeek(date: Date): Date {
  const day = (date.getDay() + 6) % 7; // Monday = 0
  return addDays(date, -day);
}

/** → "Semaine du 2 au 8 novembre" / "Semaine du 30 novembre au 6 décembre" */
export function formatWeekRange(monday: Date): string {
  const sunday = addDays(monday, 6);
  const start =
    monday.getMonth() === sunday.getMonth()
      ? `${monday.getDate()}`
      : `${monday.getDate()} ${MONTHS[monday.getMonth()]}`;
  return `Semaine du ${start} au ${sunday.getDate()} ${MONTHS[sunday.getMonth()]}`;
}

// Numbers ------------------------------------------------------------------------

/** 184520 → "184 520" (narrow no-break space, French grouping). */
export function formatNumber(n: number): string {
  return Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

/** 18.4 → "18,4 km" */
export function formatKm(km: number): string {
  return `${km.toFixed(1).replace('.', ',')} km`;
}

/** 850 → "850 m", 1240 → "1,2 km" */
export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters / 10) * 10} m`;
  return formatKm(meters / 1000);
}
