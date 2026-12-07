export interface ThumbMetrics {
  visible: boolean;
  size: number;
  offset: number;
}

const MIN_THUMB_SIZE = 28;

/**
 * Pure scrollbar thumb geometry (DESIGN.md §8.3):
 * length proportional to viewport / content, floored at 28px.
 */
export function computeThumbMetrics(
  viewportSize: number,
  contentSize: number,
  scrollPos: number
): ThumbMetrics {
  if (contentSize <= viewportSize + 1 || viewportSize <= 0) {
    return { visible: false, size: 0, offset: 0 };
  }
  const ratio = viewportSize / contentSize;
  const size = Math.max(MIN_THUMB_SIZE, Math.round(viewportSize * ratio));
  const maxScroll = Math.max(1, contentSize - viewportSize);
  const maxOffset = Math.max(0, viewportSize - size);
  const offset = Math.round((Math.min(maxScroll, Math.max(0, scrollPos)) / maxScroll) * maxOffset);
  return { visible: true, size, offset };
}
