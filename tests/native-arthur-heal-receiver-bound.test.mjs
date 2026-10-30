import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nativeArthurHealReceiverRatioBound } from '../src/native-arthur-heal-receiver-bound.ts';
const proof=JSON.parse(readFileSync(new URL('../public/reference/native-combat/arthur-heal-receiver-bound.json',import.meta.url)));
test('original whole receiver ratio stage, including signed MAX and wrapped product',()=>{
  for(const f of proof.fixtures)assert.equal(nativeArthurHealReceiverRatioBound(f.amount,f.ratioRaw,f.downstreamBound),f.result);
});
