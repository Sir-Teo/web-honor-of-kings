import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const b=await build({stdin:{contents:"export{Game}from'./src/game';export{BrowserPlayerNavigation}from'./src/browser-player-navigation';export{sourceToSimulation}from'./src/native-layout';export{nativeFlatNavPointNode}from'./src/native-flat-navigation-resolver';export{NATIVE_FLAT_NAV_MESH}from'./src/native-flat-navigation-mesh-profile';",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const {Game,BrowserPlayerNavigation,sourceToSimulation,nativeFlatNavPointNode,NATIVE_FLAT_NAV_MESH}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text+'\n//# sourceURL=virtual:browser-navigation-recovery\n').toString('base64'));
const proof=JSON.parse(readFileSync('public/reference/native-navigation/recovery-addendum.json'));
const display=p=>sourceToSimulation({x:p[0]/1000,z:p[2]/1000});

test('browser direction adapter composes all25 native segment entries with actual edge hints and exact state',()=>{
  const fixtures=proof.unadmittedEntryFixtures.filter(f=>f.withinPortStepDomain);assert.equal(fixtures.length,25);
  for(const f of fixtures){
    const nav=new BrowserPlayerNavigation();nav.state=structuredClone(f.preparedState);
    assert.equal(nativeFlatNavPointNode(NATIVE_FLAT_NAV_MESH,f.startRawInt3),null);
    assert.deepEqual(nav.step(f.startRawInt3,f.requestedRawInt3),f.resolvedRawInt3);
    assert.deepEqual(nav.state,f.outputState);assert.equal(nav.lastResult.entry,'segment');
    assert.equal(nav.lastResult.node,f.initialNode);assert.equal(nav.lastResult.contacted,f.contacted);
    assert.equal(nav.segmentEntrySteps,1);assert.equal(nav.resolvedSteps,1);assert.equal(nav.unsupportedSteps,0);
  }
});

test('Game commits segment-resolved pose instead of freezing an outside-point start',()=>{
  const f=proof.unadmittedEntryFixtures.find(f=>f.withinPortStepDomain),g=new Game('hou-yi');
  g.units=[g.player];g.player.pos=display(f.startRawInt3);g.player.nativeElevation=f.startRawInt3[1]/1000;
  // Native uniform clamps at the supplied destination; this prepared request
  // isolates resolver composition, not joystick/controller request production.
  g.player.speed=30000;g.moveUniform(g.player,display(f.requestedRawInt3),200);
  const raw=g.movementRawPosition(g.player.pos);
  assert.equal(g.playerNavigation.lastResult.status,'resolved');assert.equal(g.playerNavigation.lastResult.entry,'segment');
  assert.deepEqual([raw.x,Math.round(g.player.nativeElevation*1000),raw.z],f.resolvedRawInt3);
  assert.deepEqual(g.playerNavigation.state,f.outputState);
  assert.equal(g.playerNavigation.segmentEntrySteps,1);
});

test('no-node is an explicit browser hold and preserves prepared contact state',()=>{
  let admitted=0;
  for(const f of proof.noNodeStageFixtures){
    if(Math.abs(f.endRawInt3[0]-f.startRawInt3[0])>6000||Math.abs(f.endRawInt3[2]-f.startRawInt3[2])>6000)continue;
    const nav=new BrowserPlayerNavigation();nav.state={active:true,vectors:[[1000,0,0],[707,0,707],[1,0,2],[3,0,4]]};
    const before=structuredClone(nav.state);assert.deepEqual(nav.step(f.startRawInt3,f.endRawInt3),f.startRawInt3);
    assert.deepEqual(nav.state,before);assert.equal(nav.lastResult.reason,'no-native-point-or-segment-node');assert.equal(nav.unsupportedSteps,1);admitted++;
  }
  assert.ok(admitted>0);
});

test('bounded recovery rejects oversized, changed-Y and noninteger requests without mutating state',()=>{
  const f=proof.unadmittedEntryFixtures.find(f=>f.withinPortStepDomain),nav=new BrowserPlayerNavigation();
  nav.state=structuredClone(f.preparedState);const before=structuredClone(nav.state);
  for(const end of [[f.startRawInt3[0]+6001,0,f.startRawInt3[2]],[f.startRawInt3[0],1,f.startRawInt3[2]],[f.startRawInt3[0]+.5,0,f.startRawInt3[2]]]){
    assert.deepEqual(nav.step(f.startRawInt3,end),f.startRawInt3);assert.deepEqual(nav.state,before);assert.equal(nav.lastResult.reason,'outside-admitted-frame-step');
  }
  assert.equal(nav.unsupportedSteps,3);assert.equal(nav.segmentEntrySteps,0);
});
