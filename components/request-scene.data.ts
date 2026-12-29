/**
 * Where things stand in the opening scene. One unit is the width of a panel, so
 * the same numbers work on every screen. `x` runs to the right, and a negative
 * `z` is further away.
 */
export const places = {
  browser: { x: 0, z: 0 },
  api: { x: 1.3, z: -1.15 },
  database: { x: 2.6, z: -2.3 },
} as const;

export type Place = keyof typeof places;

/**
 * What the camera looks at, from how far, and from which side. `shift` moves the
 * scene beside the text and `intro` frames the first view; each is a share, 0 to
 * 1, of a length that request-scene.module.css sets for the screen size.
 */
export type Camera = {
  x: number; z: number; distance: number; turn: number; tilt: number; lift: number; shift: number; intro: number;
};

/** The first view. It is also the still picture shown when motion is reduced. */
export const opening: Camera = { x: 0.9, z: -0.8, distance: 1.35, turn: 12, tilt: -6, lift: 0.02, shift: 1, intro: 1 };

/**
 * Moving a camera forward is the same as moving the world backward, so this is
 * the transform for the world.
 */
export function worldTransform({ x, z, distance, turn, tilt, lift, shift, intro }: Camera) {
  const panels = (value: number) => `calc(var(--panel) * ${value.toFixed(4)})`;
  return [
    `translate3d(calc(var(--shift) * ${shift.toFixed(4)} + var(--intro) * ${intro.toFixed(4)}), ${panels(lift)}, ${panels(-distance)})`,
    `rotateX(${tilt.toFixed(3)}deg)`,
    `rotateY(${turn.toFixed(3)}deg)`,
    `translate3d(${panels(-x)}, 0px, ${panels(-z)})`,
  ].join(" ");
}

/** How far in front of the point the camera looks at something stands. Negative is behind it. */
export function nearness(place: { x: number; z: number }, camera: Camera) {
  const turn = camera.turn * Math.PI / 180;
  return (place.z - camera.z) * Math.cos(turn) - (place.x - camera.x) * Math.sin(turn) - camera.distance;
}

/** Mist gathers with distance: how much of a panel it covers, 0 to 1. */
export const mist = (near: number) => Math.max(0, Math.min((-near - 0.6) * 0.36, 0.82)).toFixed(3);

/** A straight line from the right edge of one panel to the left edge of another. */
export function link(from: Place, to: Place) {
  const start = { x: places[from].x + 0.5, z: places[from].z };
  const end = { x: places[to].x - 0.5, z: places[to].z };
  return {
    ...start,
    length: Math.hypot(end.x - start.x, end.z - start.z),
    angle: Math.atan2(start.z - end.z, end.x - start.x) * 180 / Math.PI,
  };
}
