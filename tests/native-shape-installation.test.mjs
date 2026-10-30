import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const proof=JSON.parse(await readFile('public/reference/native-combat/shape-installation-policy.json'));
const result=await build({entryPoints:['src/native-shape-numeric-ratio.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const {applyNativeShapeNumericRatio:ratio}=await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`);
test('installation proof preserves exact source joins and explicitly open ActorInfo transfer',async()=>{
 for(const [name,hash]of Object.entries(proof.dependencies))assert.equal(createHash('sha256').update(await readFile(`public/reference/native-combat/${name}`)).digest('hex'),hash,name);
 assert.equal(proof.pointerFixups['0x48f3a30'],'0x3885518');assert.equal(proof.pointerFixups['0x4b50648'],'0x3885330');assert.equal(proof.sphereBridge.actorInfoToComponentClosed,false);assert.equal(proof.sphereBridge.actorInfoToOperationClosed,false);
 const rows=proof.code.flatMap(r=>r.instructions.map(i=>`${i.rva} ${i.mnemonic} ${i.operands}`));
 for(const row of ['0x3885370 add x0, x21, #0x60','0x3885450 ldrb w9, [x0, #0xf6]','0x3885474 ldrb w8, [x0, #0xf7]','0x388549c orr w8, w8, #8','0x388ab3c mul w9, w9, w1','0x388ab40 sdiv w8, w9, w8'])assert.ok(rows.includes(row),row);
});
test('isolated native ratio preserves signed32 multiply wrap and truncation rather than floating scale',()=>{
 assert.deepEqual(ratio(2,[500],1,2,0),{rawDimensions:[1000],numericRatio:2,flags:1,changed:true});
 assert.deepEqual(ratio(1,[1500,8000,1500],3,2,8),{rawDimensions:[1000,5333,1000],numericRatio:2,flags:9,changed:true});
 assert.deepEqual(ratio(2,[2147483647],1,2,0).rawDimensions,[-2]);
 assert.deepEqual(ratio(2,[-5],3,2,0).rawDimensions,[-3]);
 assert.equal(ratio(2,[500],1,1,0).flags,1); // Source marks dirty even for an unchanged ratio.
 for(const [old,next]of [[0,2],[1,0],[-1,2]])assert.deepEqual(ratio(2,[500],old,next,8),{rawDimensions:[500],numericRatio:old,flags:8,changed:false});
 assert.throws(()=>ratio(0,[500],1,2,0),RangeError);assert.throws(()=>ratio(1,[500],1,2,0),RangeError);
});
