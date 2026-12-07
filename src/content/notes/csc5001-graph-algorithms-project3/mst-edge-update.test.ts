import assert from 'node:assert/strict';
import test from 'node:test';
import { simulateUpdate } from './mst-edge-update.ts';

test('fee decrease keeps original MST without BFS split', () => {
  const res = simulateUpdate(1);
  assert.equal(res.branch, 'decrease-or-equal');
  assert.equal(res.replaced, false);
  assert.deepEqual(res.newMst, [1, 3]);
  assert.equal(res.newTotal, 5);
});

test('moderate fee increase below parallel edge retains edge 1', () => {
  const res = simulateUpdate(5);
  assert.equal(res.branch, 'increase');
  assert.equal(res.replaced, false);
  assert.equal(res.bestEid, 1);
  assert.equal(res.newTotal, 9);
});

test('large fee increase above 7 replaces edge 1 with parallel edge 2', () => {
  const res = simulateUpdate(9);
  assert.equal(res.branch, 'increase');
  assert.equal(res.replaced, true);
  assert.equal(res.bestEid, 2);
  assert.deepEqual(res.newMst, [2, 3]);
  assert.equal(res.newTotal, 11);
});
