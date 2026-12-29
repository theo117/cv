import test from 'node:test';
import assert from 'node:assert/strict';
import './load-typescript.mjs';

const { link, nearness, opening, places, worldTransform } = await import('../components/request-scene.data.ts');
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);
const camera = { x: 0, z: 0, distance: 0, turn: 0, tilt: 0, lift: 0, shift: 0, intro: 0 };

test('links run from the edge of one panel to the edge of the next', () => {
  for (const [from, to] of [['browser', 'api'], ['api', 'database']]) {
    const { x, z, length, angle } = link(from, to);
    const radians = angle * Math.PI / 180;
    // CSS rotateY sends the x axis to (cos, -sin).
    close(x + length * Math.cos(radians), places[to].x - .5);
    close(z - length * Math.sin(radians), places[to].z);
  }
});

test('nearness measures distance from the camera, whichever way it is turned', () => {
  close(nearness({ x: 0, z: -2 }, { ...camera, distance: 1 }), -3);
  close(nearness({ x: 1, z: 0 }, { ...camera, turn: 90 }), -1);
  close(nearness({ x: 1, z: 0 }, { ...camera, turn: -90 }), 1);
});

test('the first view has every panel in front of the camera, the browser nearest', () => {
  const [browser, api, database] = ['browser', 'api', 'database'].map(name => nearness(places[name], opening));
  assert.ok(browser < 0 && api < browser && database < api);
});

test('the world transform is plain CSS without invalid numbers', () => {
  assert.doesNotMatch(worldTransform(opening), /NaN|undefined|e-/);
  assert.match(worldTransform(camera), /rotateY\(0\.000deg\)/);
});
