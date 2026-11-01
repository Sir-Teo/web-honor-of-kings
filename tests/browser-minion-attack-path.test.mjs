import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {compileSimulation} from '../scripts/simulation.mjs';
const {NativeMinionAttackPath}=await compileSimulation("export{NativeMinionAttackPath}from'./native-minion-attack-path';");
function fixture(){
 const events=[],state={candidate:1,replacement:1,types:{1:0,2:1,3:2},distance:0,moving:true,move:3,set:1,canMove:1,ready:true,complete:false,selected:0,roots:[]};
 const record=(name,...args)=>events.push([name,...args]);
 const host={
  targetType(id){record('type',id);return state.types[id]??13;},
  attackable(id){record('attackable',id);return id>0;},
  nearest(range,abandon,line){record('nearest',range,abandon,line);return state.candidate===abandon?0:state.candidate;},
  replacement(id,range){record('replacement',id,range);return state.replacement;},
  routeDistance(){record('distance');return state.distance;},
  selectTarget(id){record('select',id);state.selected=id;},setSkill(){record('set');return state.set;},
  needsApproach(){record('needsApproach');return state.moving;},canMove(){record('canMove');return state.canMove;},
  moveToTarget(range){record('move',state.selected,range);return state.move;},idle(){record('idle');},
  canUseSkill(){record('ready');return state.ready?1:2;},
  useSkill(){record('use',state.selected);state.roots.push(state.selected);state.complete=false;return 1;},
  skillCompleted(){record('completed');return state.complete;},followRoute(){record('route');return 1;},
  abortAttackTask(){record('abort');},
 };
 const brain=new NativeMinionAttackPath(7000,host);let frame=0;
 const to=n=>{let result;while(frame<n){result=brain.step();frame++;}return result;};
 return{brain,events,state,host,to};
}
test('compiled path follows the retained authored node ordering and counter comparisons',async()=>{
 const p=JSON.parse(await readFile('public/reference/native-minion-behavior/profile.json','utf8')),nodes=new Map();
 const visit=n=>{if(n.tag==='node')nodes.set(n.attributes.id,n);n.children.forEach(visit);};visit(p.programs.a10b779693106ed2.tree);
 const children=id=>nodes.get(id).children.filter(n=>n.tag==='node').map(n=>n.attributes.id);
 const properties=id=>Object.assign({},...nodes.get(id).children.filter(n=>n.tag==='property').map(n=>n.attributes));
 assert.deepEqual(children('105'),['139','2']);assert.deepEqual(children('2'),['3','29']);assert.deepEqual(children('29'),['55','5','31']);
 assert.deepEqual(children('110'),['40','111','112','44','30','28','74']);assert.deepEqual(children('74'),['75','76','77']);
 for(const [id,operator,value]of [['4','Less','30'],['142','Greater','16'],['52','Greater','5'],['94','Greater','10000'],['149','Greater','10000']]){
  const n=properties(id);assert.equal(n.Operator,operator);assert.ok(n.Opr.endsWith(' '+value));
 }
 assert.equal(properties('51').Opl,'ushort Self.behaviac::ObjAgent::p_chooseTargetCount');
 assert.equal(properties('14').DoneWithinFrame,'false');assert.equal(properties('77').Until,'true');
});
test('compiled SelectorLoop callback order and active index match192 original native cases in the authored status domain',async()=>{
 const proof=JSON.parse(await readFile('public/reference/native-jungle-combat/ai-bt-selector.json','utf8'));let checked=0;
 for(const f of proof.fixtures){
  if(f.incoming!==3||f.actions[0]!==2||f.actions[2]===3||f.preconditions.some(s=>s===3))continue;
  const g=fixture(),calls=[];g.brain.active=f.active;
  g.brain.precondition=i=>{calls.push({kind:'precondition',index:i});return f.preconditions[i]===1;};
  g.brain.attack=()=>{calls.push({kind:'action',index:1});return f.actions[1];};
  g.host.followRoute=()=>{calls.push({kind:'action',index:2});return f.actions[2];};
  g.host.abortAttackTask=()=>calls.push({kind:'abort',index:f.active});
  assert.equal(g.brain.selector(),f.output.status);assert.equal(g.brain.active,f.output.active);
  // Authored False57 has no host producer; its fixed failure is represented
  // directly. All other execution/abort callback visits remain observable.
  assert.deepEqual(calls,f.output.calls.filter(c=>c.kind!=='action'||c.index!==0),JSON.stringify(f));checked++;
 }
 assert.equal(checked,192);
});
test('zero clock waits three steps, then every fourth admitted visit shares one completed-step commit',()=>{
 const f=fixture();f.to(3);assert.equal(f.events.filter(e=>e[0]==='nearest').length,0);assert.equal(f.events.filter(e=>e[0]==='route').length,0);
 f.to(4);assert.deepEqual(f.brain.inspect().clock,{currentD8:4,lastE4:4,admitted105:false});assert.equal(f.brain.inspect().targetId,1);
 assert.equal(f.brain.inspect().chooseTargetCount,1);assert.equal(f.brain.inspect().pursueTime,0);
 assert.deepEqual(f.events.filter(e=>['nearest','select','set','move'].includes(e[0])),[['nearest',7000,0,true],['select',1],['set'],['move',1,7000]]);
 f.to(7);assert.equal(f.brain.inspect().chooseTargetCount,1);f.to(8);assert.equal(f.brain.inspect().chooseTargetCount,2);
 assert.deepEqual(f.brain.inspect().clock,{currentD8:8,lastE4:8,admitted105:false});
});
test('moving and skill wait resume their sequence position; a completed wait does not cast twice in one step',()=>{
 const f=fixture();f.to(10);assert.equal(f.events.filter(e=>e[0]==='set').length,1);assert.equal(f.events.filter(e=>e[0]==='move').length,7);
 f.state.move=1;f.to(11);assert.equal(f.brain.inspect().phase,3);assert.deepEqual(f.state.roots,[1]);
 assert.equal(f.events.filter(e=>e[0]==='idle').length,1);f.to(12);assert.equal(f.events.filter(e=>e[0]==='move').length,8);
 f.state.complete=true;assert.equal(f.to(13),1);assert.deepEqual(f.state.roots,[1]);
 f.state.moving=false;f.to(14);assert.deepEqual(f.state.roots,[1,1]);
});
test('six admitted replacement visits can preempt a wait while preserving the already accepted victim',()=>{
 const f=fixture();f.state.moving=false;f.to(4);assert.deepEqual(f.state.roots,[1]);f.state.ready=false;f.state.replacement=2;
 f.to(23);assert.equal(f.events.filter(e=>e[0]==='replacement').length,0);f.events.length=0;
 f.to(24);assert.equal(f.brain.inspect().targetId,2);assert.equal(f.brain.inspect().chooseTargetCount,0);assert.deepEqual(f.state.roots,[1]);
 assert.deepEqual(f.events.filter(e=>['replacement','abort','select','ready'].includes(e[0])),[['replacement',1,7000],['abort'],['select',2],['ready']]);
 f.state.ready=true;f.to(25);assert.deepEqual(f.state.roots,[1,2]);
});
test('30 pursued passes abandon a hero while organ and monster targets reset and keep pursuing',()=>{
 const f=fixture();f.to(34);assert.equal(f.brain.inspect().pursueTime,30);assert.equal(f.brain.inspect().targetId,1);
 assert.equal(f.to(35),2);assert.equal(f.brain.inspect().targetId,0);assert.equal(f.brain.inspect().abandonTargetId,1);
 f.to(36);assert.ok(f.events.some(e=>e[0]==='nearest'&&e[2]===1));assert.ok(f.events.some(e=>e[0]==='route'));
 for(const type of [1,2]){const g=fixture();g.state.types[1]=type;g.to(75);assert.equal(g.brain.inspect().targetId,1);assert.equal(g.brain.inspect().abandonTargetId,0);assert.equal(g.brain.inspect().pursueTime,11);}
});
test('hero route abandonment starts after16 and uses integer distance strictly greater than10000',()=>{
 for(const distance of [10000,10001]){
  const f=fixture();f.to(20);assert.equal(f.brain.inspect().pursueTime,16);f.state.distance=distance;f.to(21);
  assert.equal(f.brain.status(0),1);assert.equal(f.brain.inspect().targetId,distance===10000?1:0);
  assert.equal(f.brain.inspect().abandonTargetId,distance===10000?0:1);
 }
});
test('movement failure can fall through to the gated route branch without fresh same-step acquisition',()=>{
 const f=fixture();f.to(7);f.state.move=2;f.events.length=0;assert.equal(f.to(8),1);
 assert.equal(f.brain.inspect().targetId,0);assert.ok(f.events.some(e=>e[0]==='route'));assert.ok(!f.events.some(e=>e[0]==='nearest'));
 f.to(11);assert.equal(f.brain.inspect().targetId,0);f.state.move=3;f.to(12);assert.equal(f.brain.inspect().targetId,1);
});
test('failed skill setup, move permission and readiness stop their later sequence work',()=>{
 for(const field of ['set','canMove','ready']){
  const f=fixture();f.state[field]=field==='ready'?false:2;if(field==='ready')f.state.moving=false;
  f.to(4);assert.equal(f.brain.inspect().parallelRunning,false);assert.deepEqual(f.state.roots,[]);
  assert.equal(f.events.filter(e=>e[0]==='move').length,0);
 }
});
