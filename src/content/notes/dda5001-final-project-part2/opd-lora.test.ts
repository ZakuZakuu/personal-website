import assert from 'node:assert/strict';
import test from 'node:test';
import { getPhaseState, OPD_PHASES } from './opd-lora.ts';

test('OPD LoRA backward breaks zero symmetry on B at step 1 and updates both at step 2', () => {
  assert.equal(OPD_PHASES.length, 5);
  const step1Backward = getPhaseState('backward', 1);
  assert.match(step1Backward.w0Grad, /None/);
  assert.match(step1Backward.bGrad, /≠ 0/);
  assert.match(step1Backward.aGrad, /^0/);

  const step2Backward = getPhaseState('backward', 2);
  assert.match(step2Backward.aGrad, /≠ 0/);
});
