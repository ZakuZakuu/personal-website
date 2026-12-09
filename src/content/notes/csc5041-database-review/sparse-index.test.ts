import assert from 'node:assert/strict';
import test from 'node:test';
import { traceSparseLookup } from './sparse-index.ts';

test('the same index entries can lead to a different result when page ranges overlap', () => {
  const ordered = traceSparseLookup('ordered', 113);
  const unclustered = traceSparseLookup('unclustered', 113);
  assert.deepEqual(ordered.pages.map((page) => page.keys[0]), [101, 110]);
  assert.deepEqual(unclustered.pages.map((page) => page.keys[0]), [101, 110]);
  assert.deepEqual(ordered.pages.flatMap((page) => page.keys).sort(), unclustered.pages.flatMap((page) => page.keys).sort());
  assert.equal(ordered.selected?.id, 8);
  assert.equal(ordered.found, true);
  assert.equal(unclustered.selected?.id, 8);
  assert.equal(unclustered.actual?.id, 7);
  assert.equal(unclustered.found, false);
});

test('lookup handles the first key, an absent key within a range, and a key below the index', () => {
  assert.equal(traceSparseLookup('ordered', 101).selected?.id, 7);
  assert.equal(traceSparseLookup('ordered', 105).found, false);
  assert.equal(traceSparseLookup('ordered', 105).selected?.id, 7);
  assert.equal(traceSparseLookup('ordered', 99).selected, undefined);
});
