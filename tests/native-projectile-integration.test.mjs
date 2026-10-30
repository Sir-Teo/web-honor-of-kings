import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
const read=p=>fs.readFileSync(new URL(p,import.meta.url));
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const p=JSON.parse(read('../public/reference/native-combat/projectile-integration.json'));
const i32=n=>BigInt.asIntN(32,n);
function scalar(v,a,dt){v=BigInt(v);a=BigInt(a);dt=BigInt(dt);return {velocityAfter:Number(i32(v+i32(a*dt)/1000n)),distance:Number(i32((v*dt+a*dt*dt/2000n)/1000n))};}
function sqrt(n){if(n<2n)return n;let x=n,y=(x+n/x)/2n;while(y<x){x=y;y=(x+n/x)/2n;}return x;}
function direction(d,s){const q=d.map(n=>BigInt(n)*128n),norm=sqrt(q.reduce((a,n)=>a+n*n,0n));if(!norm)return [0,0,0];return q.map(n=>{const x=n*BigInt(s);return Number((x+(x<0n?-1n:1n)*(norm/2n))/norm);});}
test('integer staged scalar and normalization reproduce native-derived fixtures',()=>{
 for(const f of p.fixtures){const got=scalar(f.velocityBefore,f.acceleration,f.deltaMs);assert.equal(got.velocityAfter,f.velocityAfter);assert.equal(got.distance,f.distance);assert.deepEqual(direction(f.direction,f.distance),f.rawDisplacement);}
 assert.equal(scalar(13000,20000,33).distance,439);
 assert.equal(scalar(13000,20000,66).distance,901);
 assert.deepEqual(direction([1,1,0],1),[1,1,0]);
 assert.equal(p.arithmeticValidation.boundedComparisons,10000);assert.equal(p.arithmeticValidation.allPassed,true);
});
test('selected omitted defaults admit acceleration with no cap and preserve source branches',()=>{
 const d=p.constructorDefaults;assert.equal(d.speedLimit.value,0);assert.equal(d.bAdjustSpeed.value,false);assert.equal(d.bTeleport.value,false);assert.equal(d.bCheckRebouce.value,false);
 const asm=p.code.flatMap(c=>c.assembly).join('\n');assert.match(asm,/288f1d4: stur xzr, \[x19, #0xe4\]/);assert.match(asm,/288f1c0: str xzr, \[x9\]/);
 assert.deepEqual(p.conclusion.selectedAuthoredInitialVelocities,[13000,17000]);assert.equal(p.conclusion.selectedAcceleration,20000);
 for(const c of p.source.children)for(const t of c.movementTracks)assert.ok(t.events[0].properties.every(q=>!['speedLimit','bAdjustSpeed','bTeleport','bCheckRebouce','bForbidNegative'].includes(q.name)));
});
test('actual native slots and raw-output boundary remain bound',()=>{
 for(const [a,v]of Object.entries({'0x4a4aa48':'0x22cd64c','0x4a4aa40':'0x22cd580','0x4a4aa38':'0x22cd560','0x4bf0328':'0x4334f84','0x4bf13a0':'0x434f9f0'}))assert.equal(p.slots[a],v);
 const asm=p.runtimeCode.flatMap(c=>c.assembly).join('\n');assert.match(asm,/2ef34b4: mov w0, w22/);assert.match(asm,/2ef34c8: blr x8/);assert.match(asm,/2ef3fdc: ldr x8, \[x8, #0x138\]/);
 assert.equal(p.conclusion.floatStagesInBoundScalarAndNormalizationPath,false);
});
test('source trajectory hash and captured native bytes remain unchanged',()=>{
 assert.equal(p.source.trajectorySha256,hash(read('../public/reference/native-combat/angela-s1-trajectory.json')));
 for(const c of Object.values(p.captures))assert.equal(hash(Buffer.from(c.bytesHex,'hex')),c.receipt.sha256);
 for(const c of [...p.code,...p.runtimeCode])assert.equal(hash(Buffer.from(c.bytesHex,'hex')),c.sha256);
});
