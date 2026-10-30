import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const b=await build({stdin:{contents:"export{Game}from'./src/game';export{getHeroLevelBaseline}from'./src/heroes';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const {Game,getHeroLevelBaseline}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
function fixture(){const g=new Game('arthur'),p=g.player;g.units=[p];p.hp=1000;return{g,p,advance:ms=>g.advanceArthurPassive(p,ms)};}
test('Game applies entry and discrete periodic heals; intervening frames cannot add fractional passive HP',()=>{
 const f=fixture();f.advance(1);assert.equal(f.p.hp,1100);f.advance(1998);assert.equal(f.p.hp,1100);f.advance(1);assert.equal(f.p.hp,1200);
 f.advance(5000);assert.equal(f.p.hp,1300);assert.equal(f.g.renderState().arthurPassive.healRequests,3);
});
test('prepared heal amount uses extra maximumHP after level growth, independently of current damage',()=>{
 for(const [level,extra,expected]of[[1,0,100],[15,0,100],[15,160,104],[15,4000,200]]){
  const f=fixture();f.p.level=level;f.p.maxHp=getHeroLevelBaseline('arthur',level).health+extra;f.p.hp=900;f.advance(1);assert.equal(f.p.hp,900+expected);
 }
});
test('reduced-speed boost uses net source property before movement arbitration/floor, with flat boots before percent',()=>{
 for(const [flat,percent,expected]of[[0,-1,200],[0,0,100],[600,-1000,100],[600,-2000,200]]){
  const f=fixture();f.p.bootFlatMovementRaw=flat;f.p.itemMoveSpeedBasisRaw=percent;f.advance(1);assert.equal(f.p.hp,1000+expected);
 }
 const f=fixture();f.p.forbidMove=5;assert.equal(f.g.moveSpeed(f.p),0);f.advance(1);assert.equal(f.p.hp,1100);
 const legacy=fixture();legacy.p.slow=5;legacy.advance(1);assert.equal(legacy.p.hp,1100,'legacy timer has no recovered Property15 producer');
});
test('dead actors reject heal application while retaining delivery and base context through revival',()=>{
 const f=fixture();f.p.dead=true;f.p.hp=0;f.advance(1);assert.equal(f.p.hp,0);assert.equal(f.g.renderState().arthurPassive.deadRejected,1);
 const passive=f.g.arthurPassives.get(f.p);assert.equal(passive.delivery.baseDeliveredCount,1);assert.equal(passive.delivery.timed[16610].deliveredCount,0);
 f.advance(1999);assert.equal(f.p.hp,0);assert.equal(f.g.renderState().arthurPassive.deadRejected,2);
 f.p.dead=false;f.p.hp=1000;f.advance(1);assert.equal(f.g.arthurPassives.get(f.p),passive);assert.equal(f.p.hp,1000);assert.equal(passive.delivery.timed[16610].deliveredCount,1);
 f.advance(1999);assert.equal(f.p.hp,1100);assert.equal(f.g.renderState().arthurPassive.player.activeBaseContexts,1);assert.equal(f.g.renderState().arthurPassive.unsupported,0);
});
test('ordinary receiver caps entry heals and timed boost cannot stack by repeated500ms deliveries',()=>{
 const f=fixture();f.p.itemMoveSpeedBasisRaw=-1000;f.p.hp=f.p.maxHp-50;f.advance(1);assert.equal(f.p.hp,f.p.maxHp);assert.equal(f.g.renderState().arthurPassive.healRequests,2);
 f.p.hp-=1000;for(let i=0;i<3;i++)f.advance(500);assert.equal(f.p.hp,f.p.maxHp-1000);assert.equal(f.g.renderState().arthurPassive.player.activeBoostContexts,1);
});
test('ordinary Game update no longer adds continuous Arthur percentHP regeneration between source requests',()=>{
 const f=fixture();f.p.pos={x:1200,y:800};f.g.updatePlayer=()=>{};
 f.g.update(.04);const first=f.p.hp;assert.equal(first,1100);
 f.g.update(.04);assert.equal(f.p.hp,first,'neither passive nor ordinary Property16 heals continuously between its own discrete requests');
});
