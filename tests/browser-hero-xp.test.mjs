import test from'node:test';import assert from'node:assert/strict';import{build}from'esbuild';
const b=await build({stdin:{contents:"export{Game}from'./src/game';export{getHeroLevelBaseline}from'./src/heroes';export{rescaleNativePool}from'./src/native-pool-ratio';export*from'./src/native-hero-xp';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const api=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text+'\n//# sourceURL=virtual:hero-xp-game-tests\n').toString('base64'));
function fixture(hero='arthur'){const g=new api.Game(hero);g.units=[g.player];return g;}

test('configured heroes initialize with160 XP threshold and preserve exact-boundary carry',()=>{
 const g=fixture();assert.equal(g.player.xpNext,160);g.gainXp(g.player,159);
 assert.equal(g.player.level,1);assert.equal(g.player.xp,159);assert.equal(g.player.skillPoints,0);
 g.gainXp(g.player,1);assert.equal(g.player.level,2);assert.equal(g.player.xp,0);assert.equal(g.player.xpNext,298);assert.equal(g.player.skillPoints,1);
 const carried=fixture();carried.gainXp(carried.player,180);assert.equal(carried.player.level,2);assert.equal(carried.player.xp,20);
 carried.gainXp(carried.player,278);assert.equal(carried.player.level,3);assert.equal(carried.player.xp,0);assert.equal(carried.player.xpNext,446);
});

for(const [hero,id] of [['arthur',166],['angela',142],['hou-yi',169]])test(`${hero} multi-level XP replays each actual HP/mana rescale and grants one point per change`,()=>{
 const g=fixture(hero),p=g.player;p.hp=Math.trunc(p.maxHp*.4);p.mana=Math.trunc(p.maxMana*.35);
 let hp=p.hp,mp=p.mana,maxHp=p.maxHp,maxMp=p.maxMana;
 for(let level=2;level<=4;level++){
  const before=api.getHeroLevelBaseline(hero,level-1),after=api.getHeroLevelBaseline(hero,level);
  const nextHp=maxHp+after.health-before.health,nextMp=maxMp>0?maxMp+after.mana-before.mana:0;
  hp=api.rescaleNativePool(hp,maxHp,nextHp);if(nextMp>0)mp=api.rescaleNativePool(mp,maxMp,nextMp);maxHp=nextHp;maxMp=nextMp;
 }
 const required=api.nativeHeroXpRequiredForLevel(id,4);assert.equal(required,904);g.gainXp(p,required);
 assert.equal(p.level,4);assert.equal(p.xp,0);assert.equal(p.xpNext,524);assert.equal(p.skillPoints,3);
 assert.equal(p.hp,hp);assert.equal(p.maxHp,maxHp);assert.equal(p.mana,mp);assert.equal(p.maxMana,maxMp);
 assert.deepEqual(g.renderState().heroXp.latest.levelSetterRequests,[2,3,4]);assert.equal(g.renderState().heroXp.levelChanges,3);
});

test('source cap refresh fills XP tolevel15 threshold without another point or stat growth',()=>{
 const g=fixture('angela');g.gainXp(g.player,1000000000);const p=g.player;
 assert.equal(p.level,15);assert.equal(p.xp,2202);assert.equal(p.xpNext,2202);assert.equal(p.skillPoints,14);
 const before={hp:p.hp,maxHp:p.maxHp,mp:p.mana,maxMp:p.maxMana,attack:p.attack,points:p.skillPoints};
 g.gainXp(p,1);assert.deepEqual({hp:p.hp,maxHp:p.maxHp,mp:p.mana,maxMp:p.maxMana,attack:p.attack,points:p.skillPoints},before);
 assert.equal(p.xp,2202);assert.deepEqual(g.renderState().heroXp.latest.levelSetterRequests,[15]);
 g.gainXp(p,0);assert.deepEqual(g.renderState().heroXp.latest.levelSetterRequests,[15]);assert.equal(p.skillPoints,14);
});

test('negative scalar XP does not demote, and unsupported fixture actors never borrow a hero curve',()=>{
 const g=fixture();g.gainXp(g.player,150);g.gainXp(g.player,-200);assert.equal(g.player.level,1);assert.equal(g.player.xp,-50);
 const unit=g.createUnit('minion','blue',{x:0,y:0});g.gainXp(unit,1000);assert.equal(unit.level,1);assert.equal(unit.xp,1000);assert.equal(unit.xpNext,0);
 assert.equal(g.renderState().heroXp.unsupportedProfiles,1);
});
