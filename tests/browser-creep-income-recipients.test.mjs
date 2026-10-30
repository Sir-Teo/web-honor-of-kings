import test from'node:test';import assert from'node:assert/strict';import{build}from'esbuild';
const b=await build({entryPoints:['src/browser-creep-income-recipients.ts'],bundle:true,write:false,format:'esm',platform:'node'}),{browserCreepIncomeRecipients:select}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const hero=(id,x,z=0,team='blue',alive=true)=>({id,positionRaw:{x,z},team,alive});
const base={camp:'blue',creditedHeroId:1,rangeOriginRaw:{x:0,z:0},rangeRadiusRaw:10000};
test('credited hero is pre-appended outside radius while other recipients use strict source XZ distance',()=>{
 const r=select({...base,heroes:[hero(2,9999),hero(3,10000),hero(1,30000),hero(4,0,10000),hero(5,0,9999)]});
 assert.deepEqual(r.rangeIds,[1,2,5]);assert.deepEqual(r.lastKillIds,[1]);assert.equal(r.nativeRecipientCallbacksComplete,false);
});
test('dead/enemy heroes do not receive ordinary browser awards; credit and duplicate candidates appear once',()=>{
 const r=select({...base,heroes:[hero(1,100),hero(1,100),hero(2,0,0,'red'),hero(3,0,0,'blue',false),hero(4,0)]});
 assert.deepEqual(r.rangeIds,[1,4]);assert.deepEqual(r.lastKillIds,[1]);
 const dead=select({...base,heroes:[hero(1,0,0,'blue',false),hero(4,0)]});assert.deepEqual(dead.lastKillIds,[]);assert.deepEqual(dead.rangeIds,[4]);
});
test('nonhero last hits have no invented credited hero, and radius zero allows all eligible heroes',()=>{
 assert.deepEqual(select({...base,creditedHeroId:null,heroes:[hero(2,0)]}).lastKillIds,[]);
 assert.deepEqual(select({...base,creditedHeroId:null,rangeRadiusRaw:0,heroes:[hero(3,20000),hero(2,-20000)]}).rangeIds,[3,2]);
});
test('recipient inputs reject unbounded or fractional browser physical coordinates',()=>{
 assert.throws(()=>select({...base,rangeOriginRaw:{x:0.5,z:0},heroes:[]}),/coordinate/);
 assert.throws(()=>select({...base,heroes:[hero(1,1000001)]}),/coordinate/);
 assert.throws(()=>select({...base,rangeRadiusRaw:-1,heroes:[]}),/radius/);
});
