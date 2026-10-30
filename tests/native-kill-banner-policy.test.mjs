import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const result=await build({entryPoints:['src/native-kill-banner-policy.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`);
const hash=b=>createHash('sha256').update(b).digest('hex');
const proof=JSON.parse(await readFile('public/reference/native-kill-notify/runtime-policy.json','utf8'));
test('exact source priority table302 supplies per-kill2250ms and separate busy coefficient',async()=>{
 assert.equal(hash(await readFile('public'+api.nativeKillBannerPolicy.proofUrl)),api.nativeKillBannerPolicy.proofSha256);
 assert.equal(proof.sourcePriorityTable.nativeId,302);assert.equal(proof.sourcePriorityTable.fullResidentEquality,true);
 assert.equal(proof.sourcePriorityTable.sha256,'90ad2ed4728e8d252b93095892987e369c94652918261e6f5af08519397d42c3');
 for(const row of proof.selectedQueueRows){assert.equal(row.sourceRow.iAnimationTime,2250);assert.equal(row.sourceRow.dwSpeed,700);assert.equal(row.initializedAttributes.animationTimeMilliseconds,2250);}
 assert.equal(api.nativeKillBannerPolicy.durationMs,2250);
});
test('ordinary allied/enemy backgrounds and independent frame flags follow exact native branch',async()=>{
 const p=api.nativeHeroKillPresentation(2,true,false);assert.equal(p.text,'Defeated');assert.equal(p.background.png,'/assets/native/kill-notify/runtime-BlueBg2.png');assert.deepEqual(p.background.dimensions,[262,52]);
 assert.equal(p.killerFrame.png,'/assets/native/kill-notify/runtime-allied-head-frame.png');assert.equal(p.victimFrame.png,'/assets/native/kill-notify/runtime-enemy-head-frame.png');
 assert.equal(api.nativeHeroKillPresentation(2,false,true).background.png,'/assets/native/kill-notify/runtime-RedBg2.png');
 assert.equal(p.mainText.fontSize,26);assert.equal(p.mainText.fontData.m_Alignment,4);assert.equal(p.heads.killerX,-129);assert.equal(p.heads.victimX,129);assert.equal(p.heads.imageSize,54);for(const allied of[true,false]){const bg=api.nativeHeroKillPresentation(2,allied,!allied).background;assert.equal(hash(await readFile('public'+bg.png)),bg.sha256);assert.equal(bg.includesImageColor,true);assert.equal(bg.includesCanvasGroupAlpha,false);}
 assert.equal(api.nativeHeroKillPresentation(21,true,false),undefined);assert.equal(api.nativeHeroKillPresentation(2,true,false,1001),undefined);
});
test('firstblood keeps source BG7 and selects level1 camp art while generic Bg1 stays hidden',async()=>{
 const p=api.nativeHeroKillPresentation(1,true,false);assert.equal(p.text,'FIRST BLOOD!');assert.equal(p.background.png,'/assets/native/kill-notify/canonical-KillNotify_Bg2.png');assert.deepEqual(p.background.dimensions,[262,120]);
 assert.equal(p.campCompanion.png,'/assets/native/kill-notify/runtime-camp-BlueBg2.png');assert.deepEqual(p.campCompanion.dimensions,[256,122]);assert.deepEqual(p.mask.dimensions,[262,52]);
 assert.equal(p.logicalPlacement.backgroundCenterY,10);assert.equal(p.logicalPlacement.campCompanionCenterY,8.5);assert.equal(p.logicalPlacement.maskCenterY,0);
 assert.equal(proof.presentation.firstBlood1.genericBg1Hidden,true);assert.ok(proof.presentation.firstBlood1.main.path.endsWith('/KillNotify_Bg2'));const assets=JSON.parse(await readFile('public/reference/native-kill-notify/default-skin.json','utf8')).assets;assert.ok(assets.find(a=>a.name==='Bg1').runtime.path.endsWith('/KillNotify_Bg'));assert.equal(proof.presentation.firstBlood1.campCompanion.killerAllied.png,assets.find(a=>a.name==='BlueBg2').campRuntime.png);assert.equal(proof.presentation.firstBlood1.smallCampChildActive,true);assert.equal(proof.presentation.firstBlood1.bigCampChildActive,false);
 for(const image of[p.background,p.campCompanion,p.mask,p.killerFrame,p.victimFrame])assert.equal(hash(await readFile('public'+image.png)),image.sha256);
});
test('native queue preserves float32 conversions, pending compression and next-update expiration',()=>{
 assert.equal(api.nativeKillQueueStart(2250),2250);assert.equal(api.nativeKillQueueStart(2250,2),1125);assert.equal(api.nativeKillQueueStart(2250,0),2250);
 assert.equal(api.nativeKillCompressedDuration(2250),1575);
 assert.deepEqual(api.nativeKillQueueTick(10,1/60),{action:'tick',remainingMs:-6});assert.deepEqual(api.nativeKillQueueTick(-6,1/60),{action:'advance',remainingMs:-6});
 assert.deepEqual(api.nativeKillQueueTick(100,0),{action:'tick',remainingMs:100});
 assert.ok(api.nativeKillBannerPolicy.propertyTracks.some(t=>t.path==='KillerHead'&&t.attribute==='m_IsActive'));assert.ok(api.nativeKillBannerPolicy.transformTracks.some(t=>t.path==='Red_Trail'&&t.attribute==='scale'));assert.equal(api.nativeKillBannerPolicy.trail.includesImageColor,true);assert.deepEqual(api.nativeKillBannerPolicy.trail.dimensions,[16,86]);assert.equal(api.nativeKillBannerPolicy.trail.rect.m_SizeDelta.x,16);assert.equal(proof.clock.sourceClipSeconds,3);assert.notEqual(proof.clock.sourceClipSeconds*1000,proof.clock.perItemDurationMs);
});
