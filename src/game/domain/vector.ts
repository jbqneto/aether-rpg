export interface Vector2 {
  readonly x: number;
  readonly y: number;
}

/** Preserve analog magnitude up to 1; prevent faster diagonal movement. */
export function clampDirection(direction: Vector2): Vector2 {
  const magnitude = Math.hypot(direction.x, direction.y);
  if (!Number.isFinite(magnitude) || magnitude === 0) return { x: 0, y: 0 };
  const divisor = Math.max(1, magnitude);
  return { x: direction.x / divisor, y: direction.y / divisor };
}
