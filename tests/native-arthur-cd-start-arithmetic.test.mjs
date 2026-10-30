import{test}from'node:test';import assert from'node:assert/strict';import{readFileSync}from'node:fs';import{nativeArthurCdStartArithmeticPrepared}from'../src/native-arthur-cd-start-arithmetic.ts';
const p=JSON.parse(readFileSync(new URL('../public/reference/native-combat/arthur-cd-start-arithmetic.json',import.meta.url)));
test('original bounded CD-start arithmetic and unconditional readyfalse',()=>{for(const f of p.fixtures)assert.deepEqual(nativeArthurCdStartArithmeticPrepared(f.input),f.output)});
