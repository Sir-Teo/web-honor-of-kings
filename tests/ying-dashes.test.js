import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {yingActions} from '../web/assets/ying-actions.js'
import {requestSkill} from '../web/skill-buffer.js'
import {shape} from '../web/aim.js'
import {ultimateShape} from '../web/ying-timing.js'
import {dashGuide} from '../web/dash.js'
import {moonGuide} from '../web/moon-aim.js'
import {cloudGuide} from '../web/cloud-aim.js'
import {starGuide} from '../web/star-aim.js'
import {roaringGuide} from '../web/roaring-aim.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0},south={x:0,y:1},west={x:-1,y:0}
const ticks=ms=>Math.ceil(ms*30/1000)
const {star,moon,cloud,sweep,spin}=yingActions
const turn=ticks(star.back),back=ticks(star.returning)
const actions={
  Moonslash:[0,moonGuide,ticks(moon.hits[1]+moon.active[1]),4],
  Cloudchaser:[1,cloudGuide,ticks(cloud.active),7],
  Starburn:[2,starGuide,turn+back,7],
  Sweep:[2,roaringGuide,ticks(sweep.hit+sweep.interval),4],
  Spin:[2,roaringGuide,ticks(spin.delay),-6]
}

function setup(action,id,y,{delay=0,reverse=false,leadAim=false,x,staged}={}){
  const [slot,guide,contact,offset]=actions[action]
  const g=new Match(hero(538),{leadAim,autoAttack:false,groupAim:false},null,heroes,null,'Standard',null,hero(id))
  g.time=17/30;g.bot=g.defend=()=>{}
  const [u,v]=g.heroes
  if(reverse)g.heroes.reverse()
  Object.assign(u,{x:46,y:50,revealed:100,ranks:[1,1,1]})
  Object.assign(v,{x:60,y:50,hp:10000,max:10000,revealed:100})
  const step=n=>{while(n-->0)g.tick(1/30)}
  if(staged){
    assert.ok(g.cast(u,2,east))
    step(ticks(star.windup)-staged)
  }else if(action==='Sweep'||action==='Spin'){
    assert.ok(g.cast(u,2,west))
    step(action==='Spin'?ticks(star.windup+star.travel)-1:turn+back-delay)
  }else u.silence=g.time+delay/30
  Object.assign(v,{x:46+(x??offset),y:50+y})
  if(id===537)assert.ok(g.cast(v,0,south))
  else{
    const target=g.add(0,'minion',{x:v.x,y:v.y+5.5},5000,1,1)
    if(id===167)v.empowered=g.time+4
    else v.charge=g.time+4
    g.attack(v,target)
    assert.ok(v.staffDash||v.chargeDash)
  }
  const view=(hidden=new Set())=>guide(g,hidden)
  const hold=aim=>{
    const cast=g.resolveCast(u,slot,aim)
    Object.assign(g.input,{preview:cast.v,castTarget:cast.target,shape:slot===2?ultimateShape(u,g.time):shape(u.hero,slot),
      dashPath:dashGuide(g,u,slot,cast.v,!!cast.aim)})
    return view()
  }
  const release=aim=>{
    g.input.preview=null
    assert.ok(requestSkill(g,slot,aim))
    return view()
  }
  return {g,u,v,step,hold,release,view,n:contact+delay}
}

for(const action of Object.keys(actions)){
  test(action+' tracks Thunderblaze, charged sword and staff crossings on its own attack frames',()=>{
    for(const id of [537,166,167])for(const enters of [true,false]){
      const delay=action==='Sweep'?back:action==='Moonslash'&&!enters?3:0
      const x=action==='Sweep'&&!enters?5:undefined
      const {v,step,view,hold,release,n}=setup(action,id,enters?-4:0,{x,delay,reverse:enters,leadAim:!enters})
      const y=v.y,hp=v.hp,shield=v.shield
      const guide=hold(east),hit=guide.contacts.get(v)
      assert.equal(!!hit,enters,id+' at '+y)
      assert.match(guide.description,enters?/Dash path/:/dashes clear/)
      assert.equal(view(new Set([v])).trails.length,0)
      assert.equal(view(new Set([v])).contacts.size,0)
      assert.equal(v.y,y)
      const cast=release(east)
      if(delay)assert.deepEqual(cast.contacts.get(v)?.position,hit?.position)
      step(n)
      assert.equal(v.hp,hit?.remaining??hp)
      assert.equal(shield-v.shield,hit?.absorbed??0)
      if(hit)assert.equal(v.y,hit.position.y)
    }
  })
}

test('Starburn samples the previous step and cancels a committed dash on launch',()=>{
  for(const [id,staged] of [[537,3],[166,5],[167,3]]){
    const {g,v,view,step}=setup('Starburn',id,0,{staged})
    const hit=view().contacts.get(v)
    assert.equal(hit.count,2+star.hits)
    assert.ok(hit.launch)
    step(staged-1)
    assert.equal(v.y,hit.position.y)
    step(1)
    assert.equal(v.y,hit.position.y)
    assert.ok(v.launchedUntil>g.time)
    step(turn-ticks(star.windup))
    assert.equal(v.y,hit.position.y)
    assert.equal(v.hp,hit.remaining)
  }
})

test('a queued spear tap uses the release pose even with walking lead off',()=>{
  const facing=plan=>plan.v??plan.star?.dir??plan.dash.v
  for(const action of ['Moonslash','Cloudchaser','Starburn','Sweep'])for(const id of [537,166,167]){
    const delay=action==='Sweep'?back:3
    const {u,v,hold,release,step}=setup(action,id,0,{delay,x:3})
    const held=hold(null),queued=release(null)
    const face=facing(held.plan)
    const other=facing(queued.plan)
    assert.ok(Math.hypot(other.x-face.x,other.y-face.y)<1e-8)
    step(delay)
    const dy=v.y-u.y
    assert.ok(Math.abs(face.y-dy/Math.hypot(v.x-u.x,dy))<1e-8)
  }
})

test('Lead finds a late entrant beyond the initial Moonslash and Sweep range',()=>{
  for(const action of ['Moonslash','Sweep'])for(const id of [537,166,167])for(const delay of [0,1]){
    const {g,u,v,hold,release,step,n}=setup(action,id,-5,{x:4,delay,leadAim:true})
    u.face=west
    const visible=g.concealed.bind(g)
    g.concealed=(e,team)=>e===v||visible(e,team)
    assert.equal(hold(null).plan.v.x,-1)
    g.concealed=visible
    assert.equal(hold(west).contacts.size,0)
    const hit=hold(null).contacts.get(v)
    assert.ok(hit)
    const shield=v.shield
    const queued=release(null)
    if(delay)assert.equal(queued.contacts.get(v).at,hit.at)
    step(n)
    assert.equal(v.hp,hit.remaining)
    assert.equal(shield-v.shield,hit.absorbed)
  }
})
