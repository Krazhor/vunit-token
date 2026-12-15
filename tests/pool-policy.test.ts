import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assertPoolMintPolicy } from '../src/pool-policy.js';
test('local pool fixture may retain mint authority only with explicit local flag', () => {
 assert.throws(() => assertPoolMintPolicy('localnet', false, false));
 assert.doesNotThrow(() => assertPoolMintPolicy('localnet', false, true));
});
test('local fixture flag cannot bypass fixed-supply requirement on public networks', () => {
 for (const network of ['devnet', 'mainnet']) {
  assert.throws(() => assertPoolMintPolicy(network, false, true));
  assert.doesNotThrow(() => assertPoolMintPolicy(network, true, false));
 }
});
