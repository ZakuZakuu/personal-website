import assert from 'node:assert/strict';
import test from 'node:test';
import { buildStudentDistribution, computeKlMetrics, SCENARIOS } from './kl-divergence.ts';

test('matching teacher distribution yields zero KL and soft CE equals teacher entropy', () => {
  const q = SCENARIOS.synonym.candidates.map((c) => c.teacherProb);
  const metrics = computeKlMetrics(q, q);
  assert.ok(Math.abs(metrics.forwardKl) < 1e-9);
  assert.ok(Math.abs(metrics.reverseKl) < 1e-9);
  assert.ok(Math.abs(metrics.softCrossEntropy - metrics.teacherEntropy) < 1e-9);
  assert.ok(metrics.teacherEntropy > 0.9);
});

test('dropping probability on a valid second candidate makes forward KL spike faster than reverse KL', () => {
  const q = SCENARIOS.synonym.candidates.map((c) => c.teacherProb);
  const modeSeeking = buildStudentDistribution(q, 0.96, 0.01);
  const metrics = computeKlMetrics(q, modeSeeking);
  assert.ok(metrics.forwardKl > metrics.reverseKl);
  assert.ok(metrics.oneHotCrossEntropy < 0.05);
  assert.ok(metrics.forwardKl > 1.0);
});
