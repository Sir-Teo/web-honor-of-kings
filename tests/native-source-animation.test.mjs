import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const built=await build({entryPoints:['src/native-source-animation.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text).toString('base64')}`);
const base='public/assets/native/heroes/source-animations/';
const manifestBytes=await readFile(base+'manifest.json'),manifest=JSON.parse(manifestBytes);
const proof=JSON.parse(await readFile('public/reference/native-hero-animation/curve-policy.json'));
const clips=[];for(const[hero,h]of Object.entries(manifest.heroes))for(const entry of h.clips){const bytes=await readFile(base+entry.file);clips.push({hero,entry,bytes,clip:JSON.parse(bytes)});}
const near=(a,b,tolerance=1e-5)=>assert.ok(Math.abs(a-b)<=tolerance,`${a} != ${b}`);
test('all43 original source packets bind manifest/source hashes and fresh serialized object coverage',()=>{
 assert.equal(createHash('sha256').update(manifestBytes).digest('hex'),proof.manifest.sha256);assert.equal(clips.length,43);
 assert.equal(clips.filter(c=>c.clip.legacy).length,31);assert.equal(clips.filter(c=>!c.clip.legacy).length,12);assert.equal(clips.filter(c=>c.clip.dense.packed).length,2);
 let unresolved=0;
 for(const{entry,bytes,clip}of clips){assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256);assert.equal(clip.validation.rawTypetreeMatchesFreshSerializedObject,true);assert.equal(clip.validation.streamedBytesConsumed,clip.validation.streamedByteExtent);assert.equal(clip.dense.decodedEndpoints.length,clip.dense.count*clip.dense.frameCount);assert.equal(clip.bindings.reduce((s,b)=>s+b.width,0),clip.constantScalarStart+clip.constants.length);unresolved+=clip.validation.unresolvedBindingCount;}
 assert.equal(unresolved,48);assert.equal(proof.coverage.reduce((s,c)=>s+c.unresolvedBindings,0),48);
});
test('source frame-grid channels agree with previous decoded reference, with original coefficients retained',async()=>{
 for(const{hero,clip}of clips){
  const previousManifest=JSON.parse(await readFile('public/assets/native/heroes/animations/manifest.json'));
  const oldEntry=previousManifest.heroes[hero].clips.find(c=>c.name===clip.name);assert.ok(oldEntry);
  const previous=JSON.parse(await readFile('public/assets/native/heroes/animations/'+oldEntry.file));
  const key=t=>`${t.path===null?'#'+t.path_hash:t.path}|${t.attribute}`;
  const oldTracks=new Map([...previous.tracks,...(previous.property_tracks??[]),...(previous.unresolved_tracks??[])].map(t=>[key(t),t]));
  for(const frame of[0,Math.floor((previous.times.length-1)/2),previous.times.length-1]){
   const sample=api.sampleNativeSourceAnimation(clip,previous.times[frame]);assert.equal(sample.withinClip,true);assert.deepEqual(sample.unsupported,[]);
   for(const channel of sample.channels){const old=oldTracks.get(`${channel.path===null?'#'+channel.pathHash:channel.path}|${channel.attribute}`);assert.ok(old,`${hero}/${clip.name}/${channel.path}/${channel.attribute}`);for(let n=0;n<channel.values.length;n++)near(channel.values[n],old.values[frame*channel.values.length+n],2e-5);}
  }
 }
});
test('off-grid dense quaternions remain raw component blends, not normalized or SLerped',()=>{
 const clip=clips.find(c=>c.hero==='hou-yi'&&c.clip.name==='Atk1').clip;
 const frame=10,time=(frame+.5)/clip.dense.sampleRate,sample=api.sampleNativeSourceAnimation(clip,time);
 const binding=clip.bindings.find(b=>b.attribute==='rotation'&&b.scalarStart>=clip.dense.scalarStart&&b.scalarStart+4<=clip.constantScalarStart);assert.ok(binding);
 const channel=sample.channels.find(c=>c.bindingIndex===clip.bindings.indexOf(binding));
 for(let n=0;n<4;n++){const at=binding.scalarStart-clip.dense.scalarStart+n,a=clip.dense.decodedEndpoints[frame*clip.dense.count+at],b=clip.dense.decodedEndpoints[(frame+1)*clip.dense.count+at];near(channel.values[n],Math.fround(a+.5*Math.fround(b-a)),1e-7);}
 const rotations=sample.channels.filter(c=>c.attribute==='rotation');assert.ok(rotations.some(c=>Math.abs(Math.hypot(...c.values)-1)>1e-6));
});
test('packed quaternion flags reconstruct retained endpoints; no radicand clamp or nearest resampling is inserted',()=>{
 const clip=clips.find(c=>c.hero==='angela'&&c.clip.name==='Idle').clip,d=clip.dense;
 assert.equal(d.packed,true);const stride=(d.bitsPerFrame>>4)+1;assert.equal(d.originalU16.length,stride*d.frameCount);
 const frame=0,info=d.curveInfo[0],precision=info.m_CurveType>>8;assert.equal(info.m_CurveType&255,1);
 let packet=0n;for(let n=0;n<stride;n++)packet|=BigInt(d.originalU16[n])<<BigInt(n*16);
 const values=[];for(let n=0;n<3;n++)values.push(Math.fround(info.m_CurveMinimum+info.m_CurveScale*Number((packet>>BigInt(n*precision))&((1n<<BigInt(precision))-1n))));
 const flags=Number((packet>>BigInt(3*precision))&7n),squares=values.map(x=>Math.fround(x*x));
 const missing=Math.fround(Math.sqrt(Math.fround(1-Math.fround(Math.fround(squares[0]+squares[1])+squares[2]))))*(flags&4?1:-1);values.splice(flags&3,0,missing);
 for(let n=0;n<4;n++)assert.equal(values[n],d.decodedEndpoints[n]);
 const sample=api.sampleNativeSourceAnimation(clip,(frame+.25)/d.sampleRate);assert.equal(sample.withinClip,true);assert.equal(sample.unsupported.length,0);
});
test('retained engine instructions distinguish raw quaternion interpolation from application normalization',()=>{
 const lines=proof.ranges.flatMap(r=>r.assembly);
 for(const line of['141c878: fmadd s2, s1, s2, s3','141ccb0: fsub v2.4s, v5.4s, v3.4s','141ccc0: fmla v3.4s, v2.4s, v0.4s','141dc34: fsub v1.4s, v1.4s, v5.4s','141dc38: fmla v5.4s, v1.4s, v0.4s','19c5cc0: ldrb w8, [x19, #9]','13d112c: fsqrt s4, s4','13d1744: fdiv s1, s1, s4'])assert.ok(lines.includes(line),line);
 assert.ok(api.nativeSourceAnimationSemantics.quaternionOutput.includes('no SLerp'));
 const clip=clips[0].clip;
 for(const time of[-1,clip.stop+.1,NaN]){const result=api.sampleNativeSourceAnimation(clip,time);assert.equal(result.withinClip,false);assert.deepEqual(result.channels,[]);assert.ok(result.unsupported.length);}
 const unresolved=clips.find(c=>c.hero==='arthur'&&c.clip.name==='Atk1').clip;assert.equal(api.sampleNativeSourceAnimation(unresolved,0).unresolvedBindings.length,6);
});

test('off-grid streamed source cubics differ from endpoint-linear approximations',()=>{
 let found;
 for(const{clip}of clips){
  for(let scalar=0;scalar<clip.streamCurves.length&&!found;scalar++)for(let index=0;index<clip.streamCurves[scalar].length-1;index++){
   const key=clip.streamCurves[scalar][index],next=clip.streamCurves[scalar][index+1];
   if(key.time<0||next.time>clip.stop||next.time-key.time<1/30)continue;
   const dt=(next.time-key.time)*.25,[a,b,c,d]=key.polynomial,polynomial=((a*dt+b)*dt+c)*dt+d,linear=d+.25*(next.polynomial[3]-d);
   if(Math.abs(polynomial-linear)>1e-4){found={clip,scalar,time:key.time+dt,polynomial,linear};break;}
  }
  if(found)break;
 }
 assert.ok(found);const sampled=api.sampleNativeSourceAnimation(found.clip,found.time);
 const index=found.clip.bindings.findIndex(b=>b.scalarStart<=found.scalar&&found.scalar<b.scalarStart+b.width),binding=found.clip.bindings[index];
 const value=sampled.channels[index].values[found.scalar-binding.scalarStart];near(value,found.polynomial,1e-5);assert.ok(Math.abs(value-found.linear)>1e-4);
});
test('prefab component modes and Arthur unresolved bindings retain their explicit coverage limits',async()=>{
 for(const hero of['angela','hou-yi'])assert.deepEqual(manifest.heroes[hero].componentRoot.components.map(c=>c.type),['Animation']);
 assert.deepEqual(manifest.heroes.arthur.componentRoot.components.map(c=>c.type),['Animator']);
 const ledger=JSON.parse(await readFile('public/reference/native-hero-animation/arthur-coverage.json'));
 assert.equal(ledger.sourceManifestSha256,createHash('sha256').update(manifestBytes).digest('hex'));
 assert.deepEqual(ledger.unresolvedHashes,[2463291635,4286739511]);
 assert.deepEqual(ledger.clips.filter(c=>c.unresolved.length).map(c=>c.name),['Spell1_Idle','Atk1','Atk2','Spell2','Spell1','Spell3','Dead','Stun']);
 for(const clip of ledger.clips.filter(c=>c.unresolved.length)){
  assert.equal(clip.unresolved.length,6);assert.equal(clip.unresolved.reduce((sum,u)=>sum+u.binding.width,0),20);
  for(const u of clip.unresolved){assert.equal(u.sourceGenericBinding.typeID,4);assert.equal(u.sourceGenericBinding.customType,0);assert.equal(u.sourceGenericBinding.isPPtrCurve,0);assert.equal(u.sourceGenericBinding.isIntCurve,0);assert.equal(u.sourceGenericBinding.isSerializeReferenceCurve,0);}
 }
 assert.equal(ledger.avatarSearch.length,19);for(const avatar of ledger.avatarSearch){assert.deepEqual(avatar.matches,[]);assert.equal(avatar.crc32Matches,avatar.pathCount);}
 assert.deepEqual(ledger.hierarchySearch.crc32MatchesToUnresolvedHashes,[]);
 const instructions=proof.ranges.flatMap(r=>r.assembly);
 for(const line of['a321f4: b #0x1388714','a3220c: b #0x13885e0','1388654: bl #0x138e7f0','138d5e4: bl #0x141c7b8','138e9bc: bl #0x141c7b8','138f228: fdiv v1.4s, v18.4s, v1.4s','138f238: str q0, [x9, #0x10]','a43600: bl #0x108fb60','a43620: ldr x8, [x8, #0x138]'])assert.ok(instructions.includes(line),line);
});
