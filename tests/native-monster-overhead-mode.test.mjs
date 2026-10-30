import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';
const raw=await readFile('public/reference/native-hud-overhead/monster-mode-current.json'),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');
test('captured managed flags select original non-MengJing SoulGrow branch without mode-name inference',()=>{
 assert.equal(p.currentInputs.instanceClassName,'BattleLogic');assert.equal(p.currentInputs.contextClassName,'CLevelContext');
 assert.deepEqual([p.currentInputs.word5cc,p.currentInputs.byte600,p.currentInputs.byte618],[7,1,1]);assert.equal(p.selectedProfileKey,'4:soulGrow');
 for(const f of p.fixtures){assert.equal(f.isSoulGrow,Boolean(f.byte600||f.byte618));assert.equal(f.isMengJingZhouHuiMap,f.word5cc===0x15f94);}
 assert.equal(p.fixtures.length,6);assert.equal(p.selectedMode.isSoulGrow,true);assert.equal(p.selectedMode.isMengJingZhouHuiMap,false);
 assert.equal(p.admission.actualVirtualDispatchObserved,false);assert.equal(p.admission.activeHudPrefabObserved,false);
});
test('selected mode source code, paired observations and generated profile remain authenticated',async()=>{
 assert.equal(sha(raw),'5a6b3dffd6cd028f7e547bf466a67a253d8e0084f861a9919092ae343517b5ce');
 assert.equal(sha(await readFile('public'+p.dependency.url)),p.dependency.sha256);assert.equal(sha(await readFile(p.profile.path)),p.profile.sha256);
 assert.equal(sha(await readFile(p.captureSummary.path)),p.captureSummary.sha256);
 for(const f of p.captureFiles){const b=await readFile(f.path);assert.equal(b.length,f.bytes);assert.equal(sha(b),f.sha256);}
 for(const s of p.source){const b=Buffer.from(s.bytesHex,'hex');assert.equal(b.length,s.length);assert.equal(sha(b),s.sha256);}
});
