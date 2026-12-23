export function formatNumber(value: number): string {
  return value.toLocaleString('en-US');
}

export function formatPhotoCount(count: number): string {
  return `${formatNumber(count)} ${count === 1 ? 'photo' : 'photos'}`;
}

export function formatDate(milliseconds: number): string {
  return new Date(milliseconds).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

const ago = (count: number, unit: string) => `${count} ${unit}${count === 1 ? '' : 's'} ago`;

/** How long ago something was, in whole calendar units. Null for dates in the future. */
export function formatAge(milliseconds: number, now = Date.now()): string | null {
  const then = new Date(milliseconds);
  const today = new Date(now);
  const midnight = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const days = Math.round((midnight(today) - midnight(then)) / 86_400_000);
  if (days < 0) return null;
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return ago(days, 'day');

  const months =
    (today.getFullYear() - then.getFullYear()) * 12 +
    (today.getMonth() - then.getMonth()) -
    (today.getDate() < then.getDate() ? 1 : 0);
  if (months < 1) return ago(Math.floor(days / 7), 'week');
  return months < 12 ? ago(months, 'month') : ago(Math.floor(months / 12), 'year');
}

/** Joins the last two words, so a heading never leaves one word alone on its last line. */
export function balanceTitle(title: string): string {
  return title.replace(/ (\S+)$/, '\u00a0$1');
}
