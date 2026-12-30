import test from 'node:test';
import assert from 'node:assert/strict';
import './load-typescript.mjs';

const { opening, sceneFrame } = await import('../components/request-scene.data.ts');

test('the HTML still matches the opening and keeps all three layers visible', () => {
  assert.deepEqual(sceneFrame(0), opening);
  assert.ok(opening.panels.every(panel => panel.opacity === 1));
  assert.equal(new Set(opening.panels.map(panel => panel.transform)).size, 3);
});

test('a scroll through the request exposes each layer in order and returns to the browser', () => {
  for (const [time, name] of [[21, 'browser'], [47, 'api'], [72, 'database'], [98, 'browser']]) {
    const frame = sceneFrame(time);
    assert.equal(frame.panels.find(panel => panel.opacity > 0).name, name);
    assert.equal(frame.focus, 1);
  }
  assert.deepEqual(sceneFrame(100).panels.map(panel => panel.opacity), [1, 0, 0]);
});

test('scrubbing in both directions keeps a visible layer and valid transforms', () => {
  for (let t = 100; t >= 0; t -= .25) {
    const { panels, focus, finish } = sceneFrame(t);
    assert.ok(finish <= focus && focus <= 1);
    assert.ok(panels.some(panel => panel.opacity === 1));
    for (const panel of panels) {
      assert.ok(panel.opacity >= 0 && panel.opacity <= 1);
      assert.doesNotMatch(panel.transform, /NaN|undefined|Infinity/);
    }
  }
});

const { cardDistance, cardPose } = await import('../components/project-deck.data.ts');

test('the project deck wraps at hidden cards and stays symmetric in reverse', () => {
  for (let position = -8; position <= 8; position += .125) {
    for (let card = 0; card < 4; card++) {
      const distance = cardDistance(card, position, 4);
      assert.equal(distance, cardDistance(card, position + 4, 4));
      assert.ok(Math.abs(distance) <= 2);
      const pose = cardPose(distance, 1);
      const reverse = cardPose(-distance, 1);
      assert.ok(pose.x === -reverse.x && pose.rotation === -reverse.rotation);
      assert.equal(pose.opacity, reverse.opacity);
      if (Math.abs(distance) === 2) assert.equal(pose.opacity, 0);
    }
  }
});

test('cards have clearance as they change stacking order', () => {
  const { x, scale, rotation } = cardPose(.5, 1);
  const angle = rotation * Math.PI / 180;
  const halfWidth = scale * 50 * (Math.cos(angle) + (9 / 16) * Math.sin(angle));
  assert.ok(x > halfWidth);
});
