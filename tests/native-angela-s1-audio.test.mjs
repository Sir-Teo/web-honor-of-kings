import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const bytes=await readFile('public/reference/native-combat/angela-s1-audio.json'),proof=JSON.parse(bytes);
const bundle=await build({entryPoints:['src/native-angela-s1-audio.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
test('source-bound cues require exact source action start and default14200 context',()=>{
 assert.equal(api.NATIVE_ANGELA_S1_AUDIO_PROOF.sha256,createHash('sha256').update(bytes).digest('hex'));
 for(const p of proof.ordinarySfxCues){
  const cue=api.nativeAngelaS1AudioCue(p.programKey,14200);
  assert.equal(cue.eventName,p.eventName);assert.equal(cue.targetId,p.targetId);assert.equal(cue.trackIndex,p.track.index);assert.equal(cue.actionTimeMs,0);
  assert.equal(p.track.enabled,true);assert.deepEqual(p.track.conditions,[]);
 }
 assert.equal(api.nativeAngelaS1AudioCue('b6dce0f3c45d047d',14207),undefined);
 assert.equal(api.nativeAngelaS1AudioCue('820bcbe4705acd79',14200),undefined,'ordinary damage142100 must not become guessed hit cue');
 assert.equal(api.nativeAngelaS1AudioCue('14210',14200),undefined);
 for(const p of proof.flyChildren){assert.equal(p.audioTickCount,0);assert.equal(api.nativeAngelaS1AudioCue(p.programKey,14200),undefined);}
});
test('hit request retains second-combine admission and separates voice/stop gates',()=>{
 assert.equal(proof.hitCombineEdges.filter(e=>e.to==='combine:142101').length,5);
 for(const e of proof.hitCombineEdges.filter(e=>e.to==='combine:142101'))assert.equal(e.proof.property,'TargetSkillCombine_2');
 const hit=proof.ordinarySfxCues.find(x=>x.classification==='hit-combine-sfx');assert.equal(hit.track.kind,11);assert.deepEqual(hit.track.skinOrAvatarIds,[14207,14208,14211]);
 assert.equal(proof.voiceRequest.eventName,'Play_MeiLin_VO_Anger');assert.equal(proof.voice.event.playMediaIds.length,3);
 assert.equal(proof.stopRequest.track.eventFlags9,1);assert.equal(proof.stopRequest.track.kind,9);assert.deepEqual(proof.stopRequest.track.skinOrAvatarIds,[14207]);
});
test('exact HIRC actions and unsupported processing remain visible',()=>{
 for(const [eventName,mediaId]of [['Play_MeiLin_Skill_A',450666792],['Play_MeiLin_Skill_A_Hit',794423508]]){
  const s=proof.sfx[eventName];assert.equal(s.action.type,'CAkActionPlay');assert.equal(s.media.mediaId,mediaId);assert.equal(s.playlist.length,1);
  assert.ok(s.strictRoutes.every(r=>r.limits.length>0));assert.ok(s.strictRoutes.some(r=>r.limits.some(x=>/RTPC/.test(x))));
 }
 assert.ok(proof.nativeCode.every(c=>c.liveEqualsDerivedCode&&createHash('sha256').update(Buffer.from(c.bytesHex,'hex')).digest('hex')===c.sha256));
 assert.match(proof.limits.join(' '),/not every damage callback142100/);
});
