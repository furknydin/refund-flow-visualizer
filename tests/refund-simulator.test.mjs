import test from 'node:test';
import assert from 'node:assert/strict';
import { RefundSimulator } from '../src/application/refund-simulator.js';

const runToEnd = simulator => { while (simulator.snapshot.canGoNext) simulator.next(); return simulator.snapshot; };

test('success scenario finalizes a partial refund', () => {
  const snapshot = runToEnd(new RefundSimulator('success'));
  assert.equal(snapshot.refundState, 'SUCCEEDED');
  assert.equal(snapshot.paymentState, 'PARTIALLY_REFUNDED');
  assert.equal(snapshot.refundedAmount, 400);
  assert.equal(snapshot.reservedAmount, 0);
});

test('definitive rejection releases reservation', () => {
  const snapshot = runToEnd(new RefundSimulator('reject'));
  assert.equal(snapshot.refundState, 'FAILED');
  assert.equal(snapshot.paymentState, 'CAPTURED');
  assert.equal(snapshot.refundedAmount, 0);
  assert.equal(snapshot.reservedAmount, 0);
});

test('unknown outcome keeps reservation and avoids duplicate refund', () => {
  const snapshot = runToEnd(new RefundSimulator('unknown'));
  assert.equal(snapshot.refundState, 'UNKNOWN');
  assert.equal(snapshot.reservedAmount, 400);
  assert.equal(snapshot.refundedAmount, 0);
  assert.equal(snapshot.attempt, 1);
});

test('safe retry reuses the same logical refund and increments attempt', () => {
  const snapshot = runToEnd(new RefundSimulator('retry'));
  assert.equal(snapshot.refundState, 'SUCCEEDED');
  assert.equal(snapshot.attempt, 2);
  assert.equal(snapshot.path.filter(id => id === 'start').length, 1);
});

test('reset and scenario selection restore first step', () => {
  const simulator = new RefundSimulator('success');
  simulator.next();
  simulator.next();
  simulator.selectScenario('found');
  assert.equal(simulator.snapshot.index, 0);
  assert.equal(simulator.snapshot.scenarioId, 'found');
  simulator.next();
  simulator.reset();
  assert.equal(simulator.snapshot.currentId, 'start');
});
