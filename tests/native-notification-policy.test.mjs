import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const bundle=await build({entryPoints:['src/native-notification-policy.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const hash=b=>createHash('sha256').update(b).digest('hex');
const proof=JSON.parse(await readFile('public/reference/native-kill-notify/policy.json','utf8'));
test('native enum/table/localization/clip binding remains distinct for kill tower and startup',async()=>{
 assert.equal(hash(await readFile('public'+api.nativeNotificationPolicy.proofUrl)),api.nativeNotificationPolicy.proofSha256);
 assert.equal(proof.sourceTable.nativeId,706);assert.equal(proof.sourceTable.fullResidentEquality,true);
 assert.equal(api.nativeNotificationById(2).text,'Defeated');assert.equal(api.nativeNotificationById(21).text,'Destroyed');
 assert.equal(api.nativeNotificationById(1).text,'FIRST BLOOD!');assert.equal(api.nativeNotificationById(3103).text,'Welcome to Honor of Kings!');
 assert.equal(api.nativeNotificationById(2).sourceClipDurationSeconds,3);assert.equal(api.nativeNotificationById(3103).sourceClipDurationSeconds,2);
 assert.equal(api.nativeNotificationById(99999),undefined);
 const clips=JSON.parse(await readFile('public/reference/native-kill-notify/animations.json','utf8'));
 const clip=clips.animations.flatMap(a=>a.clips).find(c=>c.name==='Common_2Head');
 assert.equal(clip.decoded.duration,3);assert.equal(clip.decoded.validation.unresolved_tracks,0);
 assert.ok(clip.decoded.property_tracks.some(t=>t.path===''&&t.attribute==='m_Alpha'&&t.values[0]===0&&t.values.at(-1)===0));
});
test('source system preset uses actual upper-center anchors across aspect ratios',()=>{
 const r=api.nativeNotificationBannerRect({width:1136,height:640});assert.equal(r.x,363);assert.ok(Math.abs(r.y-67.70001220703125)<1e-8);assert.equal(r.width,410);assert.equal(r.height,92);
 for(const viewport of [{width:1024,height:768},{width:2560,height:1080},{width:720,height:1280}]){
  const out=api.nativeNotificationBannerRect(viewport);assert.equal(out.x+out.width/2,viewport.width/2);assert.ok(Math.abs(out.y/out.scale-r.y)<1e-9);
 }
});
test('canonical bounded source art preserves PNG hashes and separate runtime alpha/material effects',async()=>{
 const manifest=JSON.parse(await readFile('public/assets/native/kill-notify/manifest.json','utf8'));
 assert.equal(manifest.images.length,8);assert.deepEqual(manifest.unresolved,[]);
 for(const image of manifest.images){assert.equal(hash(await readFile('public'+image.png)),image.sha256);assert.equal(image.includesCanvasGroupAlpha,false);assert.equal(image.includesMaterialShader,false);}
});
test('selected heads follow native skin table and exact BustCircle prefab bindings',async()=>{
 const proof=JSON.parse(await readFile('public/reference/native-kill-notify/heads.json','utf8'));
 assert.equal(proof.sourceSkinTable.nativeId,210);assert.equal(proof.sourceSkinTable.fullResidentEquality,true);
 assert.equal(proof.prefixLiteral.value,'UGUI/SystemRes/900_HeroIcon/Sprite/BustCircle/');
 assert.deepEqual(proof.heads.map(h=>h.heroId),[142,166,169]);
 for(const head of proof.heads){assert.equal(head.selectedSkinId,0);assert.equal(head.sourceSkinRow.dwID,head.heroId*100);assert.ok(head.canonicalRegistryPath.startsWith('HOK/Common/'));assert.equal(hash(await readFile('public'+head.sourceRectPng)),head.sourceRectPngSha256);assert.equal(head.sprite.rect.width,100);assert.equal(head.sprite.rect.height,100);}
 const render=JSON.parse(await readFile('public/reference/native-kill-notify/render-profile.json','utf8'));
 assert.equal(hash(await readFile('public/reference/native-kill-notify/heads.json')),render.headsProofSha256);
 assert.equal(render.nodes.find(n=>n.relativePath==='KillerHead/KillerImg').components.find(c=>c.script==='CUIDynamicBatchRawImage').data.m_Material.m_PathID,'0');
});
