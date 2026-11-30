import {
  addDays,
  formatDistance,
  formatDuration,
  formatKm,
  formatLongDate,
  formatNumber,
  formatShortDate,
  formatTime,
  formatWeekRange,
  fromDayKey,
  initials,
  isSameDay,
  startOfWeek,
  toDayKey,
} from '../format';

// Local dates (the app always displays local time).
const MONDAY = new Date(2026, 10, 2, 7, 30);

describe('format', () => {
  it('formats times and durations', () => {
    expect(formatTime(MONDAY)).toBe('07:30');
    expect(formatTime(MONDAY.toISOString())).toBe('07:30');
    expect(formatDuration(400)).toBe('6 h 40');
    expect(formatDuration(55)).toBe('55 min');
    expect(formatDuration(120)).toBe('2 h');
    expect(formatDuration(-5)).toBe('0 min');
  });

  it('formats dates in French', () => {
    expect(formatLongDate(MONDAY)).toBe('Lundi 2 novembre');
    expect(formatShortDate(new Date(2026, 9, 30))).toBe('Ven. 30 oct.');
    expect(initials('Youssef', 'Benali')).toBe('YB');
  });

  it('handles day keys and weeks', () => {
    expect(toDayKey(MONDAY)).toBe('2026-11-02');
    expect(fromDayKey('2026-11-02').getDate()).toBe(2);
    expect(toDayKey(startOfWeek(new Date(2026, 10, 8)))).toBe('2026-11-02'); // Sunday → Monday
    expect(toDayKey(startOfWeek(MONDAY))).toBe('2026-11-02');
    expect(toDayKey(addDays(MONDAY, 30))).toBe('2026-12-02');
    expect(isSameDay(MONDAY, new Date(2026, 10, 2, 23, 59))).toBe(true);
    expect(formatWeekRange(startOfWeek(MONDAY))).toBe('Semaine du 2 au 8 novembre');
    expect(formatWeekRange(new Date(2026, 10, 30))).toBe('Semaine du 30 novembre au 6 décembre');
  });

  it('formats numbers and distances', () => {
    expect(formatNumber(184520)).toBe('184 520');
    expect(formatNumber(999)).toBe('999');
    expect(formatKm(18.4)).toBe('18,4 km');
    expect(formatDistance(847)).toBe('850 m');
    expect(formatDistance(1240)).toBe('1,2 km');
  });
});
