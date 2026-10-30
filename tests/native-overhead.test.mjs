import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
const bundle = await build({ entryPoints:['src/native-overhead.ts'], bundle:true, write:false, format:'esm', platform:'node' });
const { planNativeOverhead, resolveNativeNonheroOverhead } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text+'\n//# sourceURL=virtual:native-overhead\n').toString('base64')}`);

test('ordinary energy visibility overrides inactive prefab and keeps exact thin geometry with runtime sprite', () => {
  const anchor={x:400,y:200};
  const visible={visible:true,fill:.5,spriteName:'Battle_blueHp'};
  const draw=planNativeOverhead('heroDefault',anchor,720,1,'self',undefined,visible);
  assert.deepEqual(draw.map(command=>command.role),['background','hp','energy']);
  const energy=draw.at(-1);
  assert.equal(energy.url,'/assets/native/overhead/Battle_blueHp.png');
  assert.equal(energy.source.width,93);assert.equal(energy.source.height,16);
  assert.equal(energy.destination.x,344.65);assert.equal(energy.destination.y,203.5999828338623);
  assert.equal(energy.destination.width,61.875);assert.equal(energy.destination.height,4.500017166137695);
  assert.equal(planNativeOverhead('heroDefault',anchor,720,1,'self',undefined,{...visible,visible:false}).length,2);
  assert.equal(planNativeOverhead('heroDefault',anchor,720,1,'self',undefined,{...visible,spriteName:'unresolved'}).length,2);
  assert.equal(planNativeOverhead('soldierDefault',anchor,720,1,'self',undefined,visible).length,2);
});
const profile = JSON.parse(await readFile('public/reference/native-hud-overhead/render-profile.json','utf8'));
const near = (actual, expected) => assert.ok(Math.abs(actual-expected)<.0001, `${actual} != ${expected}`);

test('source hero world geometry projects through ortho50 and crops both HP geometry and source UV', () => {
  const draw = planNativeOverhead('heroDefault',{x:400,y:200},720,.5,'self');
  assert.deepEqual(draw.map(node=>node.role),['background','hp']);
  const hp=draw[1];
  assert.equal(hp.url,profile.heroCampSprites.self.sprite.png.url);
  near(hp.source.width,93); near(hp.source.height,16);
  near(hp.destination.x,344.65); near(hp.destination.y,189.6680004);
  near(hp.destination.width,61.875); near(hp.destination.height,11.2319996);
  const full = planNativeOverhead('heroDefault',{x:400,y:200},1080,1,'enemy')[1];
  near(full.destination.width,185.625); assert.equal(full.source.width,186);
  assert.equal(full.url,profile.heroCampSprites.enemy.sprite.png.url);
});
test('source pixel-size modes use native1080 pixel sizes instead of inactive authored world-size fields', () => {
  const soldier = planNativeOverhead('soldierDefault',{x:0,y:0},720,1,'friend');
  near(soldier[0].destination.width,70*720/1080); near(soldier[0].destination.height,10*720/1080);
  near(soldier[1].destination.width,68*720/1080); near(soldier[1].destination.height,8*720/1080);
  const organ = planNativeOverhead('organDefault',{x:0,y:0},1080,1,'friend');
  near(organ[0].destination.width,216); near(organ[1].destination.width,204);
});
test('native ActorInfo joins select normal cannon HUD and preserve frame insets when width is scaled', async () => {
  const policy=JSON.parse(await readFile('public/reference/native-hud-overhead/nonhero-policy.json','utf8'));
  const [key,row]=Object.entries(policy.units).find(([,row])=>row.overhead.hudScaleNativeUnits.x===1300);
  const hud=resolveNativeNonheroOverhead({nativeUnitKey:key});
  assert.equal(hud.renderProfile,'soldierDefault'); assert.equal(hud.hudHeightWorld,row.overhead.hudHeightWorld);
  assert.equal(hud.nativeSizedPixels.background.width,91); assert.equal(hud.nativeSizedPixels.hp.width,89);
  const draw=planNativeOverhead(hud.renderProfile,{x:100,y:100},1080,1,'enemy',hud.nativeSizedPixels);
  near(draw[0].destination.width,91); near(draw[1].destination.width,89);
  near(draw[1].destination.x-draw[0].destination.x,1);
  assert.equal(draw[1].url,policy.campSprites.soldierDefault.hp.enemyView.png.url);
  assert.equal(resolveNativeNonheroOverhead({nativeUnitKey:'unknown'}),undefined);
  const [id,structure]=Object.entries(policy.structures).find(([,row])=>row.kind==='tower');
  const tower=resolveNativeNonheroOverhead({nativeStructureId:id});
  assert.equal(tower.renderProfile,'organDefault'); assert.equal(tower.hudHeightWorld,structure.overhead.hudHeightWorld);
});
test('every reachable nonhero HUD retains exact ActorInfo identity, height and source XML hash', async () => {
  const policy=JSON.parse(await readFile('public/reference/native-hud-overhead/nonhero-policy.json','utf8'));
  const waves=JSON.parse(await readFile('public/reference/native-entities/wave-profile.json','utf8'));
  assert.deepEqual(Object.keys(policy.units).sort(),Object.keys(waves.units).sort());
  for(const [key,row] of Object.entries(policy.units))assert.equal(row.overhead.actorInfoKey,waves.units[key].actorInfoKey);
  for(const row of [...Object.values(policy.units),...Object.values(policy.structures)]){
    const hud=row.overhead; if(!hud.resolved)continue;
    const bytes=await readFile('public'+hud.xmlUrl),xml=bytes.toString();
    assert.equal(createHash('sha256').update(bytes).digest('hex'),hud.xmlSha256);
    const height=Number(xml.match(/<hudHeight>(\d+)<\/hudHeight>/)[1]);
    assert.equal(hud.hudHeightNativeUnits,height);
    assert.equal(hud.hudHeightWorld,Math.fround(Math.fround(height)*Math.fround(.001)));
  }
});
test('ordinary HP without optional tick admission excludes deduction/XP and clamps invalid fills', () => {
  assert.deepEqual(planNativeOverhead('heroDefault',{x:0,y:0},720,0,'self').map(x=>x.role),['background']);
  assert.equal(planNativeOverhead('heroDefault',{x:0,y:0},720,10,'self')[1].source.width,186);
  assert.equal(planNativeOverhead('heroDefault',{x:0,y:0},720,NaN,'self').length,1);
  assert.equal(planNativeOverhead('heroDefault',{x:0,y:0},0,1,'self').length,0);
});
test('all admitted overhead image bytes retain exact source-export hashes and source-choice qualification', async () => {
  assert.equal(profile.choice.activeNativeGameplayChoiceObserved,false);
  assert.equal(profile.choice.nativeLanguageType,'Default0');
  const sprites = [...Object.values(profile.profiles).flatMap(p=>p.nodes.flatMap(n=>(n.role==='background'||n.role==='hp'||n.role==='energy')&&n.sprite?[n.sprite]:[])),...Object.values(profile.heroCampSprites).map(c=>c.sprite),...Object.values(profile.nonHeroCampSprites).flatMap(p=>Object.values(p).flatMap(role=>Object.values(role)))];
  for (const sprite of sprites) {
    const bytes=await readFile('public'+sprite.png.url);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),sprite.png.sha256);
  }
});
