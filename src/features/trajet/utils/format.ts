/** 462.6 → "07:42" */
export function formatClock(minutes: number) {
  const total = Math.floor(minutes);
  const h = Math.floor(total / 60) % 24;
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** 12.6 → "12 min", 75 → "1 h 15" */
export function formatDuration(minutes: number) {
  const total = Math.max(0, Math.floor(minutes));
  if (total < 60) return `${total} min`;
  return `${Math.floor(total / 60)} h ${String(total % 60).padStart(2, '0')}`;
}

/** 849 → "850 m", 1415 → "1,4 km" */
export function formatDistance(meters: number) {
  if (meters < 1000) return `${Math.max(0, Math.round(meters / 10) * 10)} m`;
  return `${(meters / 1000).toFixed(1).replace('.', ',')} km`;
}

/** 18.43 → "18,4" */
export function formatKm(km: number) {
  return km.toFixed(1).replace('.', ',');
}

/** "184538" → "184 538" (espace fine insécable entre les milliers). */
export function formatThousands(digits: string) {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}
