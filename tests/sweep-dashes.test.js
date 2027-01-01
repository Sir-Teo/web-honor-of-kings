import test from 'node:test'
import assert from 'node:assert/strict'
import {lianPoActions} from '../web/assets/lian-po-actions.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {requestSkill} from '../web/skill-buffer.js'
import {shape} from '../web/aim.js'
import {dashGuide} from '../web/dash.js'
import {gaoGuide} from '../web/gao-aim.js'
import {ramGuide} from '../web/ram-aim.js'
import {magmaGuide,magmaPreview} from '../web/magma-aim.js'
import {tremorGuide} from '../web/tremor-aim.js'
import {tremorPreview} from '../web/lian-po-release.js'
import {thunderGuide} from '../web/thunder-aim.js'
const hero=id=>heroes.find(h=>h.id===id),east={x:1,y:0,distance:4},south={x:0,y:1}
const skills={
  Strike:[153,2,gaoGuide,7],
  Ram:[105,0,ramGuide,5],
  Thunder:[537,0,thunderGuide,3.5],
  Slam:[105,1,(g,h)=>magmaGuide(g,h,magmaPreview(g)),4],
  Tremor:[105,2,(g,h)=>tremorGuide(g,h,tremorPreview(g)),8]
}
function setup(action,id,y,{x,reverse=false,leadAim=false,delay=0}={}){
  const [pick,slot,guide,offset]=skills[action]
  const g=new Match(hero(pick),{leadAim,autoAttack:false,groupAim:false},null,heroes,null,'Standard',null,hero(id))
  g.time=17/30;g.bot=g.defend=()=>{}
  const [u,v]=g.heroes
  if(reverse)g.heroes.reverse()
  Object.assign(u,{x:46,y:50,revealed:100,ranks:[1,1,1],silence:g.time+delay/30})
  Object.assign(v,{x:u.x+(x??offset),y:50+y,hp:10000,max:10000,revealed:100})
  if(id===537){
    assert.ok(g.cast(v,0,south))
  }else{
    const target=g.add(0,'minion',{x:v.x,y:v.y+(id===167?4.6:5.5)},5000,1,1)
    v[id===166?'charge':'empowered']=g.time+4
    g.attack(v,target)
    assert.ok(v.chargeDash||v.staffDash)
  }
  const view=(hidden=new Set())=>guide(g,hidden)
  const hold=aim=>{
    const cast=g.resolveCast(u,slot,aim)
    Object.assign(g.input,{preview:cast.v,castTarget:cast.target,shape:shape(u.hero,slot),dashPath:dashGuide(g,u,slot,cast.v,!!cast.aim)})
    return view()
  }
  const release=aim=>{
    g.input.preview=null
    assert.ok(requestSkill(g,slot,aim))
    return view()
  }
  const step=n=>{while(n-->0)g.tick(1/30)}
  return {g,u,v,hold,release,view,step}
}

const ticks=ms=>Math.ceil(ms*30/1000)
const incoming=[537,166,167]

for(const action of ['Ram','Thunder']){
  test(action+' samples an incoming attack in hero order even with walking lead off',()=>{
    for(const id of incoming)for(const reverse of [false,true]){
      const x=action==='Ram'?2.5:3.5
      const {g,v,hold,release,step,view}=setup(action,id,-4,{reverse,x})
      const shield=v.shield,start=g.time
      const held=hold(east),hit=held.contacts.get(v)
      const n=(id===537?5:6)-Number(reverse)
      assert.equal(Math.round((hit.at-start)*30),n)
      assert.match(held.description,/Dash path/)
      assert.equal(view(new Set([v])).contacts.size,0)
      assert.equal(view(new Set([v])).trails.length,0)
      assert.deepEqual(release(east).contacts.get(v).position,hit.position)
      step(n-1)
      assert.equal(v.hp,v.max)
      assert.equal(v.shield,shield)
      const before=v.y
      step(1)
      assert.equal(hit.position.y,reverse?v.y:before)
      assert.equal(v.hp,hit.remaining)
      assert.equal(shield-v.shield,hit.absorbed)
      if(action==='Ram'){
        assert.equal(v.y,hit.position.y)
        assert.ok(v.launchedUntil>g.time)
      }
    }
  })
}

test('Gao Strike and Burst Ram queue the release bearing and honor a manual miss',()=>{
  for(const action of ['Strike','Ram'])for(const id of incoming)for(const tap of [false,true]){
    const {g,v,hold,release,view,step}=setup(action,id,0,{delay:3,leadAim:true})
    const manual=hold(east)
    assert.match(manual.hint,/dashes clear/)
    assert.equal(manual.contacts.size,0)
    const aim=tap?null:east
    const held=hold(aim),hit=held.contacts.get(v)
    assert.equal(!!hit,tap)
    const queued=release(aim)
    assert.ok(g.input.bufferedSkill)
    assert.equal(queued.contacts.get(v)?.at,hit?.at)
    const n=hit?Math.round((hit.at-g.time)*30):held.frames.at(-1).n
    step(3)
    assert.equal(view()?.contacts.get(v)?.at,hit?.at)
    step(n-3)
    assert.equal(v.hp,hit?.remaining??v.max)
  }
})

for(const action of ['Slam','Tremor']){
  test(action+' samples after all dashes, including those already active during its queue',()=>{
    const contact=action==='Slam'?lianPoActions.magma.contact:lianPoActions.tremor.contacts[0]
    for(const id of incoming)for(const enters of [true,false]){
      const {v,hold,release,step,view}=setup(action,id,enters?-4:0,{delay:4,reverse:enters})
      const shield=v.shield
      const held=hold(east),hit=held.contacts.find(h=>h.target===v)
      assert.equal(!!hit,enters)
      assert.match(held.description,enters?/Dash path/:/dashes clear/)
      assert.equal(view(new Set([v])).trails.length,0)
      const queued=release(east)
      assert.deepEqual(queued.contacts.find(h=>h.target===v)?.position,hit?.position)
      step(ticks(contact)+3)
      assert.equal(v.hp,v.max)
      step(1)
      assert.equal(v.hp<v.max||v.shield<shield,enters)
      if(hit)assert.equal(v.y,hit.position.y)
    }
  })
}
