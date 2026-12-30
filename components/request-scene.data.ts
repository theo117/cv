/** Distances are in panel widths. Both the HTML still and the scroll animation
 * use this geometry, including when the viewport changes mid-request. */
export const layers = ["browser", "api", "database"] as const;
export type Layer = typeof layers[number];

const ramp = (time: number, start: number, end: number) => {
  const t = Math.max(0, Math.min(1, (time - start) / (end - start)));
  return t * t * (3 - 2 * t);
};

/** Scroll time runs from 0 to 100. Peel the outgoing window off the stack,
 * advance the layer below it and put them back in reverse on the return trip. */
export function sceneFrame(time: number) {
  const focus = ramp(time, 2, 18);
  const finish = ramp(time, 81, 94);
  const api = ramp(time, 28, 40) * (1 - ramp(time, 84, 94));
  const database = ramp(time, 54, 66) * (1 - ramp(time, 78, 88));
  const depth = api + database;
  const pitch = 51 * (1 - focus) + 3 * focus * (1 - finish);
  const yaw = (api - database) * -5 + (1 - api) * 5 * focus * (1 - finish);
  const roll = -26 * (1 - focus);
  return {
    focus, finish, pitch, yaw, roll,
    panels: layers.map((name, index) => {
      const peel = [api, database, 0][index];
      const behind = Math.max(0, index - depth);
      const x = focus * (.046 * behind + .82 * peel);
      const y = focus * (-.045 * behind - .29 * peel);
      // Lift faster than the trailing corner tilts down, otherwise that
      // corner cuts through the next layer midway through the turn.
      const z = (1 - focus) * (1 - index) * .39 + focus * (.72 * peel - .105 * behind);
      const opacity = (1 - ramp(peel, .35, .92)) * (index === 0 ? 1 : 1 - ramp(time, 92, 96));
      const transform = [
        `translate3d(${(100 * x).toFixed(3)}%, ${(100 * y / .7).toFixed(3)}%, calc(var(--panel) * ${z.toFixed(4)}))`,
        `rotateY(${(-52 * peel).toFixed(2)}deg) rotateX(${(24 * peel).toFixed(2)}deg) rotateZ(${(14 * peel).toFixed(2)}deg)`,
      ].join(" ");
      return { name, transform, opacity };
    }),
  };
}

export const opening = sceneFrame(0);
