import test from'node:test';
import assert from'node:assert/strict';
import{readFileSync}from'node:fs';
import{createHash}from'node:crypto';
const read=p=>readFileSync(new URL(`../${p}`,import.meta.url));
const p=JSON.parse(read('public/reference/native-hud-overhead/health-ticks.json'));
const f=Math.fround;
test('ordinary health tick nodes retain exact source identities, separate art, dimensions and intervals',()=>{
 assert.equal(p.ordinarySpacing.smallHpInterval,1000);assert.equal(p.ordinarySpacing.bigHpInterval,5000);
 const small=p.nodes.find(x=>x.role==='smallTicks'),big=p.nodes.find(x=>x.role==='largeTicks'),line=p.nodes.find(x=>x.role==='deductionBoundary');
 assert.equal(small.name,'BlackBarSmall ');assert.equal(small.source.pathId,'-4139137210666370335');assert.equal(big.source.pathId,'-2323221377771966454');
 assert.equal(small.rootRelativeWorldRect.width,16.875);assert.equal(big.rootRelativeWorldRect.width,16.875);assert.equal(p.ordinarySpacing.hpFillWidthDistinct,17.1875);
 assert.equal(small.sprite.name,'Battle_Mpline');assert.equal(small.sprite.png.orientation,'exactUVQuarterTurnCCW');assert.equal(small.repeat.spaceFirst,1);
 assert.equal(big.repeat.unitWidthWorld,.3125);assert.equal(small.repeat.unitWidthWorld,.25);
 assert.equal(line.sprite.name,'Battle_greenHp_deduction_1');assert.equal(line.renderType.value,0);assert.equal(line.fill.type,0);
});
test('42 native ARM64 count fixtures include edge ticks, clipped near-threshold ticks and partial fills',()=>{
 assert.equal(p.hostFixtures.fixtures.length,42);
 for(const x of p.hostFixtures.fixtures){
  const node=p.nodes.find(n=>n.role===x.role),width=node.rootRelativeWorldRect.width,unit=node.repeat.unitWidthWorld;
  const space=f(f(width)/f(f(x.maxBarValue)/f(x.interval)));assert.equal(x.space,space);
  let count=x.fill>0?Math.ceil(f(f(width*x.fill)/space)):0;
  if(count&&f(f(space*f(count))-f(unit))>f(width*x.fill))count--;
  assert.equal(x.count,count,`${x.role}/${x.maxBarValue}/${x.fill}`);assert.equal(x.quads.length,count);
  for(const q of x.quads){assert.ok(q.left<=q.right);assert.ok(q.right<=f(f(node.rootRelativeWorldRect.x)+x.visibleExtent));assert.ok(q.uvLerpT>=0&&q.uvLerpT<=1);}
 }
 const choose=(max,role)=>p.hostFixtures.fixtures.find(x=>x.fill===1&&x.maxBarValue===max&&x.role===role);
 assert.equal(choose(1000,'smallTicks').count,1);assert.equal(choose(5000,'smallTicks').count,5);assert.equal(choose(5000,'largeTicks').count,1);
 assert.equal(choose(3450,'largeTicks').count,0);
 const clipped=choose(4950,'largeTicks');assert.equal(clipped.count,1);assert.ok(clipped.quads[0].uvLerpT>0&&clipped.quads[0].uvLerpT<1);
 assert.ok(p.hostFixtures.fixtures.filter(x=>x.fill===0).every(x=>x.count===0));
});
test('tick proof distinguishes source denominator/visibility policy and verifies retained code/asset hashes',()=>{
 assert.match(p.denominatorPolicy.formula,/firstBarHpTotal/);assert.match(p.denominatorPolicy.formula,/_curMagicShield/);assert.match(p.limits.join(' '),/cannot universally be replaced with maxHP/);
 assert.equal(p.code.length,11);for(const c of p.code){assert.equal(c.runtimeEqualsSource,true);assert.equal(createHash('sha256').update(Buffer.from(c.bytesHex,'hex')).digest('hex'),c.receipt.sha256);}
 assert.equal(createHash('sha256').update(read('public/reference/native-hud-overhead/render-profile.json')).digest('hex'),p.profile.sha256);
 assert.deepEqual(p.pathBinding.values,['BlackBarBig','BlackBarSmall ']);
});
