import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileSimulation} from '../scripts/simulation.mjs';
const {SimulationSession,SimulationTimeline,SparkforgedAtlasClock}=await compileSimulation("export{SimulationSession}from'../tools/interaction/simulation-session';export{SimulationTimeline}from'../tools/interaction/simulation-runner';export{SparkforgedAtlasClock}from'./native-sparkforged-atlas-clock';");
const create=()=>new SimulationSession({scenario:'hero-duel',hero:'hou-yi',duelTarget:'hero',seed:42,rank:1,spinTarget:'hero'});

test('Sparkforged scene beams start on admitted magical children, retain original source and expire at500ms',()=>{
  const s=create(),g=s.game,p=s.duel.player,t=s.duel.target;
  assert.equal(g.sceneState().sparkforgedBeams,undefined);
  s.command('duel-add-minions');s.command('duel-fund-equipment');s.command('duel-buy-equipment',{itemId:'1135',owner:'player'});s.advance(1);
  for(let i=0;i<2;i++){s.command('duel-attack');s.advance(35);}s.command('duel-attack');
  const targets=new Set();let retained;
  for(let i=0;i<35;i++){
    s.advance(1);
    for(const beam of g.sceneState().sparkforgedBeams??[]){
      assert.equal(beam.sourceId,p.id);assert.ok(beam.ageMs>=0&&beam.ageMs<500);targets.add(beam.targetId);retained??=beam;
    }
  }
  assert.equal(targets.size,3);assert.ok(targets.has(t.id));assert.ok(retained);
  s.advance(8);assert.equal(g.sceneState().sparkforgedBeams,undefined);
  assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
  const boundary=create(),b=boundary.game;boundary.duel.player.gold=50000;b.buyItem('1135');boundary.advance(1);
  for(let i=0;i<3;i++)b.applyDamageAmount(boundary.duel.player,boundary.duel.target,0,0,undefined,169000,0);
  b.advanceSparkforgedActions(66);assert.equal(b.sceneState().sparkforgedBeams[0].ageMs,0);
  b.advanceFrameClock(.499);assert.equal(b.sceneState().sparkforgedBeams[0].ageMs,499);
  b.advanceFrameClock(.001);assert.equal(b.sceneState().sparkforgedBeams,undefined);
});
test('discarded immune Sparkforged children create no scene beam',()=>{
  const s=create(),g=s.game,p=s.duel.player,t=s.duel.target;p.gold=50000;g.buyItem('1135');s.advance(1);
  for(let i=0;i<3;i++)g.applyDamageAmount(p,t,0,0,undefined,169000,0);
  t.immune=10;g.advanceSparkforgedActions(66);assert.equal(g.sceneState().sparkforgedBeams,undefined);
});
test('source atlas delay and f32 timer bias keep visibility distinct from retained final frame',()=>{
  const proof=JSON.parse(readFileSync('public/reference/native-equipment/sparkforged-visual.json'));
  const clock=new SparkforgedAtlasClock(1);
  assert.equal(clock.update(1.029).visible,false);
  const start=clock.update(1.03);assert.equal(start.frame,0);assert.equal(start.visible,true);
  // The retained native timer starts at engine1; f32 bias changes at1.03.
  assert.equal(new SparkforgedAtlasClock(.97).update(1).elapsed,proof.sprite.nativeTimerFixtures[0].elapsed);
  assert.equal(start.elapsed,9.5367431640625e-7);
  for(let i=1;i<6;i++)assert.equal(clock.update(Math.fround(1.03)+i/16).frame,i);
  const end=clock.update(Math.fround(1.03)+6/16);assert.deepEqual([end.frame,end.visible,end.ended],[5,false,true]);
  assert.deepEqual(clock.update(2),end);
  const jumped=new SparkforgedAtlasClock(1);jumped.update(1.03);
  assert.deepEqual([jumped.update(Math.fround(1.03)+.375).frame,jumped.inspect().visible],[0,false]);
});
test('rewind replay restores active scene beam sequences and ages',async()=>{
  const s=create();s.command('duel-fund-equipment');s.command('duel-buy-equipment',{itemId:'1135',owner:'player'});s.advance(1);
  for(let i=0;i<2;i++){s.command('duel-attack');s.advance(35);}s.command('duel-attack');
  for(let i=0;i<35&&!s.game.sceneState().sparkforgedBeams?.length;i++)s.advance(1);
  const beams=s.game.sceneState().sparkforgedBeams;assert.ok(beams?.length);
  const frame=s.frames,timeline=new SimulationTimeline(s),options={signal:new AbortController().signal,now:()=>0,yieldControl:async()=>{}};
  await timeline.seek(0,options);assert.equal(timeline.session.game.sceneState().sparkforgedBeams,undefined);
  await timeline.seek(frame,options);assert.deepEqual(timeline.session.game.sceneState().sparkforgedBeams,beams);
});
