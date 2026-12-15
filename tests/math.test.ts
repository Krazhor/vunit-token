import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SUPPLY, INITIAL_VUNIT, INITIAL_USDC, units, format, quote } from '../src/math.js';
test('supply and allocation are exact base units', () => {
 assert.equal(units('10000',9), SUPPLY); assert.equal(units('1000',9), INITIAL_VUNIT);
 assert.equal(units('100',6),INITIAL_USDC); assert.equal(SUPPLY - INITIAL_VUNIT, units('9000',9));
});
test('decimal parsing preserves one base unit and large integers', () => {
 assert.equal(units('0.000000001',9),1n); assert.equal(units('9007199254740993',0),9007199254740993n);
 assert.equal(format(10000000000000n,9),'10000.000000000');
});
test('reject rounding, signs, NaN, exponents, and malformed decimals', () => {
 for(const value of ['1.0000000001','-1','NaN','1e3','.1','1.','0x10','1,000']) assert.throws(()=>units(value,9));
});
test('initial marginal price equals 0.10 USDC exactly', () => {
 assert.equal(INITIAL_USDC * 10n ** 9n * 10n, INITIAL_VUNIT * 10n ** 6n);
});
test('small buy charges ceil fee and protects minimum output', () => {
 const q=quote(1000000n,INITIAL_USDC,INITIAL_VUNIT,2500n,50n);
 assert.equal(q.fee,2500n); assert(q.output < 10000000000n); assert(q.minimumOutput <= q.output);
 assert.equal(q.minimumOutput,q.output*9950n/10000n);
});
test('product does not decrease when trade fee remains in reserve', () => {
 for(const input of [1n,1000n,1000000n,100000000n]) {
  const q=quote(input,INITIAL_USDC,INITIAL_VUNIT,2500n,50n);
  assert((INITIAL_USDC+input)*(INITIAL_VUNIT-q.output)>=INITIAL_USDC*INITIAL_VUNIT);
 }
});
test('selling founder reserve cannot redeem its nominal spot valuation', () => {
 const q=quote(units('9000',9),INITIAL_VUNIT,INITIAL_USDC,2500n,50n);
 assert(q.output < INITIAL_USDC); assert(q.output < units('900',6)); assert(q.priceImpactBps>8000n);
});
test('round trip cannot create value', () => {
 const buy=quote(10000000n,INITIAL_USDC,INITIAL_VUNIT,2500n,0n);
 const sell=quote(buy.output,INITIAL_VUNIT-buy.output,INITIAL_USDC+10000000n,2500n,0n);
 assert(sell.output<10000000n);
});
test('invalid quote domains fail closed', () => {
 assert.throws(()=>quote(0n,1n,1n,0n,0n));assert.throws(()=>quote(1n,0n,1n,0n,0n));
 assert.throws(()=>quote(1n,1n,1n,1000000n,0n));assert.throws(()=>quote(1n,1n,1n,0n,10001n));
});
