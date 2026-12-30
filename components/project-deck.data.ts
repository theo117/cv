/** Signed distance to the nearest copy on an endless deck. Wrap only when
 * the card is out of view, so every project needs just one focusable link. */
export function cardDistance(index: number, position: number, count: number) {
  const delta = index - position;
  return delta - count * Math.round(delta / count);
}

/** On the way past each other, two cards swing wide enough to exchange
 * their stacking order without snapping through one another. */
export function cardPose(distance: number, spread: number) {
  const away = Math.abs(distance);
  const side = Math.min(1, away);
  const clearance = Math.sin(Math.PI * side) * Math.sign(distance) * .18;
  return {
    x: (distance * .7 + clearance) * 100 * spread,
    y: 15 * side * spread + 7 * (1 - spread),
    rotation: distance * 10 * spread,
    scale: 1 - side * .2 - (1 - spread) * .12,
    shade: side * .52,
    opacity: Math.max(0, Math.min(1, (1.72 - away) * 2)),
  };
}
