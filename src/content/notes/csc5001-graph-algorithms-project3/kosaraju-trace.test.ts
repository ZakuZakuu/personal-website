import assert from 'node:assert/strict';
import test from 'node:test';
import { getStep, TRACE_STEPS } from './kosaraju-trace.ts';

test('counterexample shows node 1 gets minimum post yet is not a sink', () => {
  const step = getStep('counterexample', 0);
  assert.equal(step.posts[1], 3);
  assert.equal(step.posts[2], 6);
  assert.equal(step.reversed, false);
});

test('pass 1 on reversed graph always gives node 3 the maximum post', () => {
  const from3 = TRACE_STEPS['pass1-from-3'].at(-1)!;
  const from1 = TRACE_STEPS['pass1-from-1'].at(-1)!;
  assert.equal(from3.posts[3], Math.max(...Object.values(from3.posts)));
  assert.equal(from1.posts[3], Math.max(...Object.values(from1.posts)));
  assert.equal(from3.reversed, true);
  assert.equal(from1.reversed, true);
});

test('pass 2 switches back to original graph and blocks leak on 2->3', () => {
  const step1 = getStep('pass2', 0);
  const step2 = getStep('pass2', 1);
  assert.deepEqual(step1.sealed, [3]);
  assert.equal(step2.blockedEdge, true);
  assert.deepEqual(step2.activeGroup, [1, 2]);
});
