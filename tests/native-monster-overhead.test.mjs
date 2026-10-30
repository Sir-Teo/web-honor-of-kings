import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {build} from 'esbuild';
const bundle=await build({entryPoints:['src/native-monster-overhead-selection.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const {nativeMonsterOverheadProfileKey:select}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const proof=JSON.parse(fs.readFileSync(new URL('../public/reference/native-hud-overhead/monster-policy.json',import.meta.url)));
const root=new URL('../public/',import.meta.url);
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const data=url=>fs.readFileSync(new URL(url.slice(1),root));
test('each primary and alternate resolved identity retains exact ActorInfo HUD fields',()=>{
 for(const [namespace,rows]of Object.entries(proof.actors)){
  assert.equal(Object.keys(rows).length,namespace==='primary'?26:27);
  assert.deepEqual(Object.keys(rows).filter(k=>!rows[k].resolved),['16410:1']);
  for(const [key,row]of Object.entries(rows))if(row.resolved){
   assert.equal(key,`${row.cfgId}:${row.difficulty}`);const xml=data(row.actorInfoUrl);assert.equal(hash(xml),row.actorInfoSha256);
   const text=xml.toString('utf8');assert.equal(Number(text.match(/<HudType>(.*?)<\/HudType>/s)[1]),row.hudType);
   assert.equal(Number(text.match(/<hudHeight>(.*?)<\/hudHeight>/s)[1]),row.hudHeightRaw);
   assert.equal(row.hudHeightWorld,Math.fround(row.hudHeightRaw*Math.fround(.001)));
   assert.equal(row.runtimeProfileObserved,false);assert.ok(row.candidateProfileKeys.every(k=>proof.profiles[k]));
  }
 }
 assert.equal(proof.actors.alternate['164101:1'].resolved,true);
 assert.equal(proof.actors.alternate['164101:0'],undefined);
});
test('monster profile geometry and sprite identities remain distinct from soldiers',()=>{
 const expected={'7':[['hp',136,15,0,0],['background',140,20,0,0]],'8':[['hp',170,19,0,0],['background',183,44,1,1]],'4:soulGrow':[['hp',270,39,0,0],['background',288,55,0,1]],'4':[['hp',236,38,0,0],['background',245,54,1,1]]};
 for(const [key,p]of Object.entries(proof.profiles)){
  assert.deepEqual(p.nodes.filter(n=>n.role!=='other').map(n=>[n.role,n.activeNativePixelSize.width,n.activeNativePixelSize.height,n.serializedFields.m_renderType,n.serializedFields.m_mirrorType]),expected[key]);
  const raw=JSON.parse(data(p.rawPrefab.url));assert.equal(hash(data(p.rawPrefab.url)),p.rawPrefab.sha256);assert.equal(raw.sourceFileSha256,p.sourceFileSha256);for(const o of raw.objects)assert.equal(hash(Buffer.from(o.rawSerializedHex,'hex')),o.objectSha256);
  for(const n of p.nodes){assert.equal(raw.objects.find(o=>o.pathId===n.pathId).objectSha256,n.objectSha256);assert.equal(n.sprite.name,n.serializedFields.m_spriteName);assert.equal(n.serializedFields.m_useAtlas,1);}
 }
 assert.equal(proof.profiles['7'].nodes.find(n=>n.role==='hp').sprite.name,'nl_monster');
 assert.equal(proof.profiles['8'].nodes.find(n=>n.role==='hp').sprite.name,'nl_bigmonster');
 assert.equal(proof.profiles['4:soulGrow'].nodes.find(n=>n.role==='hp').sprite.name,'nl_dragon');
});
test('all additional atlas crops, dependencies and captured source bytes are hash bound',()=>{
 assert.equal(Object.keys(proof.sprites).length,31);
 for(const s of Object.values(proof.sprites))assert.equal(hash(data(s.png.url)),s.png.sha256);
 for(const d of proof.dependencies)assert.equal(hash(data(d.path)),d.sha256);
 for(const m of proof.methods){const b=Buffer.from(m.bytesHex,'hex');assert.equal(b.length,m.length);assert.equal(hash(b),m.sha256);}
 assert.equal(proof.jumpTable.targets['7'],'0x68c7d70');assert.equal(proof.jumpTable.targets['8'],'0x68c7d7c');assert.equal(proof.jumpTable.targets['4'],'0x68c7d34');
});
test('all source monsters retain unit HUD scale without inventing monster scaling admission',()=>{
 for(const rows of Object.values(proof.actors))for(const r of Object.values(rows))if(r.resolved)assert.deepEqual(r.hudScaleRaw,{x:1000,y:1000,z:1000});
 const asm=proof.methods.find(m=>m.name==='ScaleSoldierBloodBar type admission').assembly.join('\n');assert.match(asm,/mov w9, #0x3002/);
 assert.ok(proof.limits.some(x=>x.includes('not these monster types')));
});

test('typed code-slot strings establish conditional small/big and two different boss resources',()=>{
 const literals=Object.fromEntries(proof.literalProof.strings.map(x=>[x.slotRVA,x]));
 assert.equal(literals['0xf2dbc00'].value,'UI3D/Battle/BloodHud_PVE_Boss.prefab');
 assert.equal(literals['0xf2dbbd0'].value,'UI3D/Battle/BloodHud_Monster_Boss.prefab');
 assert.equal(proof.bossVirtualGate.methodName,'CLevelContext.IsSoulGrow');assert.equal(proof.bossVirtualGate.slot,221);
 for(const x of Object.values(literals)){assert.equal(x.className,'String');assert.equal(Buffer.from(x.charsRawHex,'hex').toString('utf16le'),x.value);assert.equal(hash(Buffer.from(x.charsRawHex,'hex')),x.charsSHA256);}
 assert.equal(proof.literalProof.stableUsedBytes,true);assert.equal(proof.literalProof.usedMappingsEqual,true);
 assert.deepEqual(proof.mirrorEnum.values.map(v=>[v.name,v.value]),[['None',0],['SplitHorizontal',1],['SplitVertical',2],['SplitQuarter',3],['FlipHorizontal',4],['FlipVertical',5],['FlipHorizontalAndVertical',6]]);
});

test('ordinary selector keeps explicit boss mode gates and rejects unavailable/outer routes',()=>{
 const ordinary={ordinaryPrefabRoute:true,isMengJingZhouHuiMap:false,isSoulGrow:false};
 assert.equal(select(7,ordinary),'7');assert.equal(select(8,ordinary),'8');assert.equal(select(4,ordinary),'4');
 assert.equal(select(4,{...ordinary,isSoulGrow:true}),'4:soulGrow');
 assert.equal(select(4,{...ordinary,isMengJingZhouHuiMap:true,isSoulGrow:true}),undefined);
 assert.equal(select(7,{...ordinary,ordinaryPrefabRoute:false}),undefined);
 assert.equal(select(1,ordinary),undefined);
 assert.equal(hash(fs.readFileSync(new URL('../'+proof.helper.path,import.meta.url))),proof.helper.sha256);
});
