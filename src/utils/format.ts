export function formatNumber(value: number): string {
  return value.toLocaleString('en-US');
}

export function formatPhotoCount(count: number): string {
  return `${formatNumber(count)} ${count === 1 ? 'photo' : 'photos'}`;
}

export function formatDate(milliseconds: number): string {
  return new Date(milliseconds).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
