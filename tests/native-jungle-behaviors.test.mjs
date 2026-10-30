import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const p=JSON.parse(await readFile('public/reference/native-jungle-combat/behaviors.json','utf8'));
const nodes=t=>[...(t.tag==='node'?[t]:[]),...t.children.flatMap(nodes)];
const props=n=>Object.assign({},...n.children.filter(x=>x.tag==='property').map(x=>x.attributes));
const tree=k=>p.programs[k].tree;
test('25 exact ActorInfo joins select five source trees, unresolved16410 stays absent',async()=>{
 assert.equal(Object.keys(p.actors).length,26);assert.equal(Object.keys(p.programs).length,5);
 const counts={};for(const a of Object.values(p.actors)){if(a.admitted){counts[a.programKey]=(counts[a.programKey]??0)+1;const xml=await readFile('public/reference/native-jungle-config/'+a.actorInfoKey+'.xml');assert.equal(sha(xml),a.actorInfoSha256);assert.ok(xml.includes(Buffer.from('<BtResourcePath>'+a.btResourcePath+'</BtResourcePath>')));}}
 assert.deepEqual(counts,{'6eb3901f7ca31d65':4,'be935a80ec286ae3':2,'b9fd40f08b8ec0ff':12,'34b660da46297c22':5,'12decc4a00da9e79':2});assert.equal(p.actors['16410:1'].admitted,false);
 for(const d of p.dependencies)assert.equal(sha(await readFile('public'+d.path)),d.sha256);
 for(const q of Object.values(p.programs)){assert.equal(sha(await readFile('public'+q.url)),q.sourceSha256);assert.equal(nodes(q.tree).length,q.nodeCount);assert.equal(q.tree.attributes.agenttype,'behaviac::ObjAgent');}
});
test('lizard native-authored target/range/skill wait order is retained, no fixed1500ms cadence',()=>{
 const ns=nodes(tree('6eb3901f7ca31d65')),byId=id=>ns.find(n=>n.attributes.id===String(id));
 assert.deepEqual(byId(202).children.filter(n=>n.tag==='node').map(n=>n.attributes.id),['49','96','85','86','87']);
 assert.match(props(byId(86)).Method,/RealUseSkill/);assert.match(props(byId(88)).Opl,/IsUseSkillCompleted\(\)/);
 assert.equal(props(byId(87)).Count,'const int -1');assert.equal(props(byId(87)).Until,'true');
 assert.ok(ns.some(n=>Object.values(props(n)).some(v=>v.includes('IsDistanceToActorLessThanRange'))));
 assert.ok(ns.some(n=>Object.values(props(n)).some(v=>v.includes('GetNearestEnemyWithFilterByIncludeDying'))));
 assert.equal(p.admission.attackCadenceAdapter,false);assert.equal(p.admission.objAgentMethodBindings,false);
});
test('boss completion-or-abort differs from normal completion, one-frame wait is a separate node',()=>{
 const boss=nodes(tree('34b660da46297c22'));
 assert.match(props(boss.find(n=>n.attributes.id==='88')).Opl,/IsUseSkillCompletedOrCanAbort/);
 assert.equal(boss.filter(n=>n.attributes.class==='WaitFrames').length,1);assert.equal(props(boss.find(n=>n.attributes.id==='8')).Frames,'const int 1');
 for(const q of Object.values(p.programs))assert.equal(nodes(q.tree).filter(n=>n.attributes.class==='Wait').length,0);
 for(const k of ['6eb3901f7ca31d65','b9fd40f08b8ec0ff','12decc4a00da9e79'])assert.ok(p.programs[k].methodExpressions.some(x=>x.expression.includes('IsUseSkillCompleted()')));
});
test('RiverSprites have no authored attack dispatch; stochastic and result policies remain unflattened',()=>{
 const river=p.programs['be935a80ec286ae3'];assert.equal(river.methodExpressions.some(x=>/RealUseSkill|SetSkill\(/.test(x.expression)),false);
 assert.ok(p.programs['b9fd40f08b8ec0ff'].classCounts.SelectorProbability>0);
 const ns=nodes(tree('6eb3901f7ca31d65'));assert.ok(ns.some(n=>props(n).ResultOption==='BT_FAILURE'));assert.ok(ns.some(n=>props(n).ResultOption==='BT_INVALID'));
 assert.equal(p.admission.currentNativeTreeSelected,false);assert.equal(p.loader.initializationConditional,true);
});
