import test from'node:test';
import assert from'node:assert/strict';
import{readFile}from'node:fs/promises';
import{createHash}from'node:crypto';
import{compileSimulation}from'../scripts/simulation.mjs';
const m=await compileSimulation("export{Game}from'./game';export{sourceToSimulation}from'./native-layout';export*from'./native-route-waypoint';export{NATIVE_MINION_ATTACK_SLOTS}from'./native-minion-attack-profile';export{nativeMinionStats}from'./native-minion-stats';export{SimulationSession}from'../tools/interaction/simulation-session';");
const proof=JSON.parse(await readFile('public/reference/native-minion-behavior/waypoints.json','utf8'));
const raw=([x,y,z])=>({x,y,z});
const point=(x,z=0)=>m.sourceToSimulation({x:10+x/1000,z:-10+z/1000});
function fixture(key='166001:1'){
 const g=new m.Game('arthur');g.units=[];const stats=m.nativeMinionStats(key,0),source=g.createUnit('minion','blue',point(0,-2500),{nativeUnitKey:key,...stats,speed:stats.speedRaw,lane:'mid',pathIndex:0,routePoints:[point(0),point(0,10000),point(10000,10000)]});
 return{g,source,follow:(delta=0)=>g.followLane(source,delta)};
}
test('source waypoint methods, constructor arrival literal and whole native helper bytes remain bound',async()=>{
 const sha=b=>createHash('sha256').update(b).digest('hex');for(const d of proof.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256,d.url);
 for(const c of proof.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256,c.rva);
 const a=proof.arrivalDefault,literal=await readFile('public'+a.literalUrl);assert.equal(sha(literal),a.literalSha256);assert.equal(sha(literal),a.receipt.sha256);assert.equal(literal.readInt32LE(0),99999);assert.equal(a.value,m.NATIVE_ROUTE_DEFAULT_ARRIVAL_SQUARED);
 assert.equal(proof.methodBindings.GetRouteCurWaypointPos.wrapperRva,'0x3739124');assert.equal(proof.methodBindings.IsCurWaypointValid.sourceThunk.leafRva,'0x2d09d5c');
 assert.equal(proof.dispatch['0x4a02f80'],'0x4323600');assert.equal(proof.dispatch['0x4b4a728'],'0x3802584');assert.equal(proof.dispatch['0x4acb098'],'0x2cb7c18');
});
test('450 whole original waypoint fixtures match the bounded helper across both ordered advancement stages',()=>{
 assert.equal(proof.fixtures.length,450);let doubles=0;
 for(const f of proof.fixtures){const count=f.index<f.points.length-1?m.nativeRouteWaypointAdvanceRaw(raw(f.position),raw(f.points[f.index]),raw(f.points[f.index+1]),f.baseSpeedRaw,f.index+2<f.points.length,f.defaultArrivalSquared):0;
  assert.equal(f.index+count,f.selectedIndex,JSON.stringify(f));assert.deepEqual(f.output,f.points[f.selectedIndex]);assert.equal(f.waypointValid,true);if(count===2)doubles++;
 }
 assert.ok(doubles>=15);
});
test('strict segment/half-speed boundaries and the later inclusive default arrival stay distinct',()=>{
 const current=raw([0,0,0]),next=raw([10000,0,0]),advance=(x,z=0,speed=3000,arrival=99999,after=false)=>m.nativeRouteWaypointAdvanceRaw(raw([x,23456,z]),current,next,speed,after,arrival);
 assert.equal(advance(-1501),0);assert.equal(advance(-1500),0);assert.equal(advance(-1499),1);
 assert.equal(advance(4000,7999),1);assert.equal(advance(4000,8000),0);assert.equal(advance(4000,8001),0);
 assert.equal(advance(4999,15000),0);assert.equal(advance(5000,15000),0);assert.equal(advance(5001,15000),1);
 assert.equal(advance(-500,0,0,250000),1);assert.equal(advance(-501,0,0,250000),0);
 assert.equal(advance(10500,0,3000,250000,true),2);assert.equal(advance(10501,0,3000,250000,true),1);
});
test('all31 configured lane units use native raw reach instead of the broad display waypoint radius',()=>{
 for(const key of Object.keys(m.NATIVE_MINION_ATTACK_SLOTS)){
  const f=fixture(key);f.follow();assert.equal(f.source.pathIndex,0,key);const speed=f.g.moveSpeed(f.source),half=Math.trunc(speed/2);
  f.source.pos=point(0,-half);f.follow();assert.equal(f.source.pathIndex,0,key);
  f.source.pos=point(0,-half+1);f.follow();assert.equal(f.source.pathIndex,1,key);
 }
});
test('Game consumes up to two close nodes per call, clamps final goals and respects movement blocking',()=>{
 const f=fixture();f.source.routePoints=[point(0),point(100),point(200),point(300)];f.source.pos=point(0);f.follow();assert.equal(f.source.pathIndex,2);f.follow();assert.equal(f.source.pathIndex,3);f.follow();assert.equal(f.source.pathIndex,3);
 const blocked=fixture();blocked.source.pos=point(0);blocked.source.forbidMove=1;const before={...blocked.source.pos};blocked.follow(66);assert.equal(blocked.source.pathIndex,0);assert.deepEqual(blocked.source.pos,before);
 blocked.source.forbidMove=0;blocked.follow(66);assert.equal(blocked.source.pathIndex,1);assert.notDeepEqual(blocked.source.pos,before);
 const empty=fixture();empty.source.routePoints=[];empty.follow(66);assert.equal(empty.source.pathIndex,0);
});
test('unconfigured units and generic hero routes keep their existing waypoint strategy',()=>{
 const f=fixture();f.source.nativeUnitKey='unknown';f.follow();assert.equal(f.source.pathIndex,1);
 const hero=fixture();hero.source.kind='hero';hero.source.heroId='angela';hero.follow();assert.equal(hero.source.pathIndex,1);
 const noLane=fixture();noLane.source.lane=undefined;noLane.follow(66);assert.equal(noLane.source.pathIndex,0);
});
test('real seeded worlds retain valid finite route indices and reconstruct changed waypoint decisions',()=>{
 const s=new m.SimulationSession({scenario:'world',hero:'arthur',seed:42,rank:1,spinTarget:'hero'});s.advance(600);
 const minions=s.game.units.filter(u=>u.kind==='minion');assert.ok(minions.length>10);for(const u of minions){assert.ok(u.pathIndex>=0&&u.pathIndex<u.routePoints.length);}
 assert.ok(s.game.renderState().minionAttacks.accepted>0);assert.equal(m.SimulationSession.fromReplay(s.toReplay()).matched,true);
});
