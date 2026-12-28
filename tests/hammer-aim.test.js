import assert from 'node:assert/strict'
import test from 'node:test'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {placeTargets} from '../web/practice.js'
import {hurricaneHammer} from '../web/wuyan.js'
import {wuyanActions} from '../web/assets/wuyan-actions.js'
import {blastGuide,blastPreview} from '../web/blast-aim.js'
import {requestSkill} from '../web/skill-buffer.js'
import {flashLanding} from '../web/common.js'
import {dist} from '../web/kits.js'
import {travel} from '../web/nav.js'
import {tickRate} from '../web/match-clock.js'

const hero=id=>heroes.find(h=>h.id===id)
const {spin}=wuyanActions,frames=spin.interval*tickRate/1000
const east={x:1,y:0},south={x:0,y:1},diagonal={x:Math.SQRT1_2,y:-Math.SQRT1_2}
function practice(form='solo'){
  const g=new Match(hero(117),{leadAim:true},null,heroes,null,'Standard',null,hero(166))
  assert.ok(placeTargets(g,form))
  const [u,v,b]=g.heroes,i=g.input
  const guide=(hidden=new Set(),flash)=>blastGuide(g,hidden,blastPreview(g),flash)
  function hold(){
    Object.assign(i,{preview:east,shape:hurricaneHammer})
    return guide()
  }
  function release(){
    i.preview=null
    assert.ok(requestSkill(g,2))
  }
  function step(n=1){while(n-->0)g.tick(1/tickRate)}
  return {g,u,v,b,i,guide,hold,release,step}
}

test('each pulse uses the original cast power and the current speed stacks before walking',()=>{
  const {g,u,v,i,guide,hold,release,step}=practice()
  i.move=east
  const seed=g.seed,held=hold()
  assert.ok(!u.hurricane)
  assert.equal(u.x,48)
  assert.equal(g.seed,seed)
  release()
  u.ranks[2]=3
  u.bonus={attack:900}
  // Arthur can heal later on the same tick. Sample HP at contact.
  const hit=u.hurricane.hit
  let after
  u.hurricane.hit=(target,...args)=>{
    hit(target,...args)
    if(target===v)after=v.hp
  }
  const pulses=spin.duration/spin.interval
  for(let n=0;n<pulses;n++){
    const {plan}=guide()
    if(!n)assert.ok(dist(plan.center,held.plan.center)<1e-8)
    assert.equal(plan.at,(n+1)*frames/tickRate)
    assert.equal(plan.left,pulses-n)
    Object.assign(v,{x:plan.center.x,y:plan.center.y+3.25,hp:5000,max:5000})
    const shown=guide().contacts.get(v)
    assert.equal(shown.label,'Edge · −450 HP')
    step(frames-1)
    assert.ok(dist(u,plan.center)<1e-8,'pulse '+(n+1))
    assert.equal(guide().hint,'Hammer 0.03s')
    after=undefined
    step()
    assert.equal(after,shown.remaining)
    i.move=i.move===east?south:east
  }
  assert.equal(guide(),undefined)
})

test('the ring uses the same inclusive radius, physical protection and Shroud as combat',()=>{
  for(const [d,patch,label] of [
    [3,{},'Inner · −300 HP'],[3.0001,{},'Edge · −450 HP'],[3.5,{},'Edge · −450 HP'],[3.5001,{}],
    [3.2,{shield:100,shieldUntil:2},'Edge · −350 HP'],[3.2,{shield:500,shieldUntil:2},'Edge · Shielded'],
    [3.2,{shield:500,shieldUntil:.3},'Edge · −450 HP'],[3.2,{immune:2},'Edge · Immune'],
    [3.2,{shroud:2},'Edge · Shroud'],[3.2,{hp:15},'Edge · KO'],[3.2,{untargetableUntil:1}]
  ]){
    const {u,v,hold,release,step}=practice()
    Object.assign(v,{x:u.x+d,y:u.y},patch)
    const shown=hold(),hit=shown.contacts.get(v),expected=hit?.remaining??v.hp
    assert.equal(hit?.label,label)
    if(patch.shroud||patch.immune)assert.equal(shown.pulses,'8 pulses left')
    release()
    step(frames)
    assert.equal(v.hp,expected,label)
  }
})

test('an aimed dash and Flash move the next contact before the dash ends',()=>{
  for(const flash of [false,true]){
    const {g,u,v,b,i,guide,release,step}=practice('line')
    release()
    step(4)
    Object.assign(i,{preview:diagonal,dashPath:{}})
    const dash=guide()
    assert.equal(dash.plan.slot,0)
    assert.equal(dash.contacts.get(v).label,'Inner · −300 HP')
    assert.equal(dash.contacts.get(b).label,'Edge · −450 HP')
    i.preview=i.dashPath=null
    assert.ok(requestSkill(g,0,diagonal))
    step(2)
    let expected=dash
    if(flash){
      u.common='flash'
      expected=guide(new Set(),flashLanding(u,east))
      assert.equal(expected.plan.slot,3)
      assert.ok(g.useCommon(u,east))
    }
    assert.ok(dist(expected.plan.center,guide().plan.center)<1e-8)
    const hp=[v,b].map(e=>expected.contacts.get(e)?.remaining??e.hp)
    step(frames-6)
    assert.ok(dist(u,expected.plan.center)<1e-8)
    assert.deepEqual([v.hp,b.hp],hp)
  }
})

test('walking resumes at the end of a wall slide, stun, slam or delayed cast',()=>{
  for(const action of ['wall','stun','slam','silence','mid-spin']){
    const {g,u,i,guide,hold,release,step}=practice()
    if(action==='wall')Object.assign(u,{x:44,y:41})
    if(action==='mid-spin')release()
    if(action==='slam'){
      assert.ok(requestSkill(g,1,east))
      step(13)
    }else assert.ok(requestSkill(g,0,east))
    if(action==='stun'||action==='mid-spin')u.stun=.12
    if(action==='silence')u.silence=.4
    i.move=south
    const {plan}=action==='mid-spin'?guide():hold()
    if(action!=='mid-spin')release()
    while(g.time<plan.at-1/tickRate-1e-8){
      assert.ok(dist(guide().plan.center,plan.center)<1e-8,action+' '+g.time)
      step()
    }
    assert.ok(dist(plan.center,u)<1e-8,action)
  }
})

test('Ice Armor branches without a roll, and the next pulse rechecks the barrier',()=>{
  for(const roll of [true,false]){
    const {g,u,v,hold,release,step,guide}=practice()
    Object.assign(v,{x:u.x+3.2,y:u.y,hp:4000,max:4000,iceArmor:true})
    let rolls=0
    g.sample=()=>{rolls++;return roll}
    const shown=hold(),hit=shown.contacts.get(v)
    assert.equal(hit.label,'Edge · −50–450 HP')
    assert.match(shown.description,/Petrify may trigger Ice Armor/)
    assert.equal(rolls,0)
    release()
    step(frames)
    assert.equal(v.hp,roll?hit.remaining:hit.hpWithoutIce)
    if(roll)assert.equal(guide().contacts.get(v).label,'Edge · −450 HP')
  }
})

test('Lead follows visible runners and clears on a miss, cancellation, replay or invalid reservation',()=>{
  const {g,u,v,i,hold,guide}=practice()
  Object.assign(v,{x:u.x+4.4,y:u.y,revealed:20})
  v.observed={x:v.x,y:v.y,at:g.time,life:v.life,dx:-1,dy:0,speed:3.2}
  assert.equal(hold().contacts.get(v).label,'Edge · −450 HP')
  const hidden=guide(new Set([v]))
  assert.equal(hidden.contacts.size+hidden.trails.length,0)
  g.settings.leadAim=false
  assert.equal(guide().contacts.size,0)
  for(const [obj,key,value] of [[i,'cancel',true],[g,'replay',true],[g,'botPlayer',true],[u,'mana',0],[u,'stun',1],[u.cd,2,1]]){
    const prior=obj[key]
    obj[key]=value
    assert.equal(guide(),undefined)
    obj[key]=prior
  }
  i.preview=null
  i.bufferedSkill={i:2,life:u.life,until:.2}
  u.silence=.3
  assert.equal(guide(),undefined)
})

if(process.env.HAMMER_SWEEP)test('432 moving targets agree with contact on foot and during a spin dash',()=>{
  for(const dash of [true,false])for(const d of [2.8,3.25,4.2])for(const speed of [2.8,4.5,6])for(let n=0;n<24;n++){
    const {g,u,v,i,release,guide,step}=practice()
    release()
    step(4)
    if(dash)assert.ok(requestSkill(g,0,diagonal))
    else i.move=diagonal
    const dx=Math.cos(n*Math.PI/12),dy=Math.sin(n*Math.PI/12)
    Object.assign(v,{x:u.x+d,y:u.y,revealed:20})
    v.observed={x:v.x,y:v.y,at:g.time,life:v.life,dx,dy,speed}
    const expected=guide().contacts.get(v)?.remaining??v.hp
    for(let j=5;j<frames;j++){
      step()
      travel(v,{x:dx,y:dy},speed/tickRate)
    }
    step()
    assert.equal(v.hp,expected,[dash,d,speed,n].join(' '))
  }
})

test('one flick uses the speed on its own tick before or after Hurricane Hammer starts',()=>{
  for(const wait of [0,1,4]){
    const {u,v,g,i,hold,release,step}=practice()
    u.silence=g.time+wait/tickRate
    Object.assign(v,{x:u.x+hurricaneHammer.reach+.05,y:u.y})
    i.flick=east
    const preview=hold()
    assert.ok(preview.contacts.has(v))
    release()
    i.move=east
    i.flick=undefined
    step()
    i.move={x:0,y:0}
    assert.ok(dist(u,preview.plan.center)<1e-8)
    step(frames+wait-1)
    assert.ok(v.taken>0)
  }
})
