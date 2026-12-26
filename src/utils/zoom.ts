const MAX_ZOOM = 4;

export function limitZoom(zoom: number): number {
  'worklet';
  return Math.max(1, Math.min(MAX_ZOOM, zoom));
}

/** How far a photo of this size may move when zoomed from its center, without leaving a gap. */
export function limitOffset(offset: number, size: number, zoom: number): number {
  'worklet';
  const most = (size * (zoom - 1)) / 2;
  return Math.max(-most, Math.min(most, offset));
}
