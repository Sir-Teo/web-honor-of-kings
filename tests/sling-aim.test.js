import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {flashLanding} from '../web/common.js'
import {slingPreview,slingReachesCamp} from '../web/sling-aim.js'
import {piercingForecast,piercingCaption} from '../web/shot-forecast.js'
import {requestSkill} from '../web/skill-buffer.js'
import {open,travel} from '../web/nav.js'

const east={x:1,y:0},north={x:0,y:-1}
const ticks=t=>Math.round(30*t)
function scene(){
  const g=new Match(heroes.find(h=>h.id===153),{leadAim:true,autoAttack:false,portraits:true})
  g.wave=Infinity
  g.bot=g.defend=g.playerActions=()=>{}
  const u=g.player,[a,b]=g.heroes.slice(5)
  Object.assign(u,{x:50,y:50,face:east,ranks:[0,1,0]})
  Object.assign(a,{x:56,y:50,revealed:20})
  Object.assign(b,{x:58,y:50,revealed:20})
  const hold=(v=east)=>Object.assign(g.input,{preview:v,shape:shape(u.hero,1)})
  hold()
  const step=n=>{while(n-->0)g.tick(1/30)}
  const preview=(flash,hidden=e=>g.concealed(e,u.team))=>slingPreview(g,flash,hidden)
  const fire=(v=east)=>{
    g.input.preview=null
    assert.ok(g.cast(u,1,v))
  }
  return {g,u,a,b,preview,hold,step,fire}
}

test('Sling keeps the first hero, skips spent minions and freezes power at cast',()=>{
  const {g,u,a,b,preview,step,fire}=scene()
  const m={kind:'minion',team:a.team,hp:2000,max:2000,x:52,y:50}
  g.units.push(m)
  const seed=g.seed,hp=a.hp
  const {contacts,guide}=preview()
  assert.equal(guide.reach,6)
  assert.deepEqual(contacts.map(h=>[h.target.x,ticks(h.at)]),[[52,4],[56,11]])
  const hit=piercingForecast(g,u,contacts[1])
  assert.equal(g.seed,seed)
  assert.ok(!m.dagger&&!a.dagger)
  fire()
  u.bonus={...u.bonus,attack:300}
  for(let i=0;i<11;i++){
    const p=preview(),h=p.contacts.at(-1)
    assert.equal(!!p.draw,i<3)
    assert.equal(p.contacts.length,i<4?2:1)
    assert.equal(h.target,a)
    assert.equal(ticks(h.at),11)
    assert.equal(piercingForecast(g,u,h).hpLoss,hit.hpLoss)
    step(1)
  }
  assert.equal(preview(),undefined)
  assert.ok(m.dagger&&a.dagger&&!b.dagger)
  assert.equal(Math.round(hp-a.hp),Math.round(hit.hpLoss))
})

test('Sling only shortens the guide for visible heroes present at impact',()=>{
  const {g,u,a,b,preview,fire,step}=scene()
  assert.equal(preview(null,e=>e===a).guide.reach,8)
  assert.equal(preview(null,e=>e===a||e===b).contacts.length,0)
  a.recall=.3
  assert.equal(preview().contacts[0].target,b)
  a.recall=0
  a.untargetableUntil=12/30
  const hit=preview().contacts[0]
  assert.equal(hit.target,a)
  assert.equal(ticks(hit.at),12)
  g.input.cancel=true
  assert.equal(preview(),undefined)
  g.input.cancel=false
  fire()
  step(11)
  assert.ok(!a.dagger)
  step(1)
  assert.ok(a.dagger&&!b.dagger)
})

test('Sling reports protection and direct KOs without counting the delayed burst',()=>{
  for(const [key,caption] of [['immune','Physical'],['invulnerable','Immune'],['shroud','Shroud'],['shield','Shielded'],['hp','0.37s · KO']]){
    const {g,u,a,b,preview,fire,step}=scene()
    a[key]=key==='shield'?1000:1
    if(key==='shield')a.shieldUntil=1
    const hp=a.hp
    const [h]=preview().contacts
    assert.equal(h.target,a)
    assert.equal(piercingCaption(h,piercingForecast(g,u,h),g.time),'Sling · '+caption)
    fire()
    step(17)
    assert.equal(a.hp,key==='hp'?0:hp,key)
    assert.ok(!b.dagger)
  }
})

test('Flash moves a drawing Sling without turning it and cannot move a released dagger',()=>{
  const {g,u,a,preview,fire,step}=scene()
  u.common='flash'
  const landing=flashLanding(u,north)
  a.y=landing.y
  fire()
  step(1)
  const p=preview(landing)
  assert.equal(p.contacts[0].target,a)
  assert.deepEqual(p.v,east)
  assert.ok(g.useCommon(u,north))
  step(2)
  assert.equal(preview(flashLanding(u,east)).origin.x,50)
  step(8)
  assert.ok(a.dagger)
})

test('an interrupted Sling drops its marker and a buffered one includes the remaining lock',()=>{
  const {g,u,preview,step}=scene()
  u.stun=.2
  const [hit]=preview().contacts
  assert.equal(ticks(hit.at),17)
  g.input.preview=null
  assert.ok(requestSkill(g,1,east))
  step(6)
  assert.equal(ticks(preview().contacts[0].at),17)
  u.silence=g.time+1/30
  assert.ok(preview()?.draw)
  u.silence=1
  assert.equal(preview(),undefined)
  step(1)
  assert.equal(g.daggers.length,0)
})

test('Sling leads a visible runner on taps and locks while leaving drags and portraits alone',()=>{
  const {g,u,a,b,preview,hold,fire,step}=scene()
  b.x=70
  a.x=55
  a.observed={life:a.life,x:a.x,y:a.y,dx:0,dy:1,speed:7,at:g.time}
  assert.equal(preview().contacts.length,0)
  const aim=()=>g.resolveCast(u,1).v
  const v=aim()
  assert.ok(v.y>.2)
  assert.ok(g.lockHero(a))
  assert.deepEqual(aim(),v)
  assert.deepEqual(g.resolveCast(u,1,east).v,east)
  assert.equal(g.resolveCast(u,1,null,a).v.y,0)
  g.settings.leadAim=false
  assert.equal(aim().y,0)
  g.settings.leadAim=true
  hold(v)
  const p=preview(),n=ticks(p.contacts[0].at)
  assert.equal(p.trails[0].target,a)
  fire(null)
  for(let i=1;i<=n;i++){
    step(1)
    if(i<n){
      assert.ok(!a.dagger)
      a.y+=7/30
    }
  }
  assert.ok(a.dagger)
})

test('a tap on an overlapping hero preserves a real direction',()=>{
  const {g,u,a}=scene()
  a.x=u.x
  assert.deepEqual(g.resolveCast(u,1).v,east)
  assert.deepEqual(g.resolveCast(u,1,{x:0,y:0}).v,east)
})

test('a visible hero can block the led throw and a hidden one cannot steer it',()=>{
  const {g,u,a,b}=scene()
  a.x=55
  a.observed={life:a.life,x:a.x,y:a.y,dx:0,dy:1,speed:7,at:g.time}
  assert.ok(g.lockHero(a))
  const aim=()=>g.resolveCast(u,1).v
  const free=aim()
  assert.ok(free.y>.2)
  Object.assign(b,{x:52,y:51,invulnerable:1})
  assert.equal(aim().y,0)
  const concealed=g.concealed.bind(g)
  g.concealed=(e,team)=>e===b||concealed(e,team)
  assert.deepEqual(aim(),free)
})

test('an airborne Sling shows the last rear contact and resolves a diagonal tie in unit order',()=>{
  const {a,b,preview,step,fire}=scene()
  const v={x:.6,y:.8}
  a.x=b.x=70
  fire(v)
  step(8)
  for(const [e,side] of [[a,1.5],[b,-1.5]]){
    e.x=50+1.5*v.x-side*v.y
    e.y=50+1.5*v.y+side*v.x
  }
  const [h]=preview().contacts
  assert.ok(h.target===a)
  assert.equal(ticks(h.at),9)
  step(1)
  assert.ok(a.dagger&&!b.dagger)
})

function combo(x=50,y=50,dir=east){
  const s=scene(),{g,u,a,b,step}=s
  delete g.playerActions
  Object.assign(u,{x,y,ranks:[1,1,1],nextShop:100})
  Object.assign(a,{x:59,y:50,hp:5000,max:5000,nextShop:100})
  b.x=80
  g.input.preview=null
  assert.ok(g.cast(u,2,dir))
  const end=u.strike.end
  step(10)
  function queue(aim=dir,portrait){
    g.input.preview=null
    assert.ok(requestSkill(g,1,aim,portrait))
    return g.input.bufferedSkill
  }
  return {...s,end,queue}
}

test('Sling tracks the Strike landing on taps, locks, portrait casts and manual throws',()=>{
  for(const mode of ['tap','lock','portrait','drag']){
    const {u,a,g,hold,preview,queue,step,end}=combo()
    a.y=51.2
    const aim=mode==='drag'?east:null,portrait=mode==='portrait'?a:null
    if(mode==='lock')assert.ok(g.lockHero(a))
    const {v}=g.resolveCast(u,1,aim,portrait)
    assert.ok(u.x<50)
    assert.ok(Math.abs(v.y-(aim?0:1.2/Math.hypot(4,1.2)))<1e-8,mode)
    hold(v)
    const hit=preview().contacts[0]
    assert.equal(hit.target,a)
    queue(aim,portrait)
    for(let n=10;n<17;n++){
      const p=preview()
      assert.ok(p.draw)
      assert.equal(p.origin.x,end.x)
      assert.equal(p.origin.y,end.y)
      assert.equal(p.contacts[0].at,hit.at)
      assert.ok(Math.abs(p.v.y-v.y)<1e-8)
      step(1)
    }
    assert.equal(u.x,end.x)
    assert.equal(preview().contacts[0].at,hit.at)
    step(ticks(hit.at)-18)
    assert.ok(!a.dagger)
    step(1)
    assert.ok(a.dagger)
  }
})

test('Sling counts damage after Strike breaks a shield or removes a blocker',()=>{
  for(const mode of ['shield','KO','Shroud','Destiny','immune']){
    const {g,u,a,b,hold,preview,queue,step}=combo()
    a.x=56
    b.x=60
    if(mode==='shield')Object.assign(a,{shield:550,shieldUntil:2})
    if(mode==='Shroud')a.shroud=2
    if(mode==='immune')a.immune=18/30
    if(mode==='Destiny'||mode==='KO')a.hp=10
    if(mode==='Destiny')a.weapons=new Set([1127])
    hold()
    const v=mode==='KO'?b:a
    const hit=preview().contacts[0]
    assert.equal(hit.target,v,mode)
    const expected=piercingForecast(g,u,hit)
    assert.equal(expected.protection,['Shroud','Destiny'].includes(mode)?'Immune':undefined,mode)
    assert.ok(!u.strike.seen.size)
    queue()
    step(ticks(hit.at)-11)
    const hp=v.hp
    assert.equal(preview().contacts[0].target,v)
    step(1)
    assert.equal(hp-v.hp,expected.hpLoss??0,mode)
    assert.equal(!!v.dagger,!expected.protection,mode)
  }
})

test('Sling leaves behind a rear target and updates a canceled landing through stun or longer silence',()=>{
  for(const mode of ['rear','stun','silence','stale','expire','cancel','replaced']){
    const {g,u,a,queue,step,preview}=combo()
    a.x=50
    const order=queue()
    assert.equal(preview().contacts.length,0)
    if(mode==='stun')u.stun=15/30
    if(mode==='silence'){
      u.silence=21/30
      g.input.move={x:0,y:1}
    }
    if(mode==='stale')order.life--
    if(mode==='expire')order.until=14/30
    if(mode==='cancel')g.input.cancel=true
    if(mode==='replaced')g.input.lock={target:a,life:a.life}
    if(!['stun','silence','rear'].includes(mode)){
      assert.equal(preview(),undefined,mode)
      continue
    }
    const p=preview()
    assert.equal(!!p.contacts.length,mode==='stun')
    if(mode==='silence')assert.ok(p.origin.y>50)
    step((mode==='stun'?15:mode==='silence'?21:17)-10)
    assert.ok(Math.hypot(u.x-p.origin.x,u.y-p.origin.y)<1e-7,mode)
    step(3)
    assert.equal(!!a.dagger,mode==='stun')
  }
})

test('Sling aims from the landing for a moving runner without redirecting a manual throw',()=>{
  const {g,u,a,queue,step,preview,hold}=combo()
  a.x=59.5
  a.observed={life:a.life,x:a.x,y:a.y,dx:0,dy:1,speed:6,at:g.time}
  const {v}=g.resolveCast(u,1)
  assert.ok(v.y>.2)
  hold(east)
  assert.equal(preview().contacts.length,0)
  hold(v)
  assert.equal(preview().contacts[0].target,a)
  queue(null)
  assert.deepEqual(preview().v,v)
  for(let n=10;n<17;n++){
    step(1)
    travel(a,{x:0,y:1},.2)
    Object.assign(a.observed,{life:a.life,x:a.x,y:a.y,dx:0,dy:1,speed:6,at:g.time})
  }
  const hit=preview().contacts[0]
  assert.equal(hit.target,a)
  for(let n=17;n<ticks(hit.at);n++){
    step(1)
    travel(a,{x:0,y:1},.2)
  }
  assert.ok(a.dagger)
})

if(process.env.SLING_COMBO==='1')test('queued and held throws match the first live contact around walls and rear corners',()=>{
  let checks=0
  for(const [x,y] of [[50,50],[43,41],[56,46]])for(let i=0;i<12;i++){
    const dir={x:Math.cos(i*Math.PI/6),y:Math.sin(i*Math.PI/6)}
    for(const d of [-1,1,4,8,9.5,10])for(const side of [-1.5,0,1.51]){
      const {g,a,hold,queue,step,preview,end}=combo(x,y,dir)
      Object.assign(a,{x:end.x+dir.x*d-dir.y*side,y:end.y+dir.y*d+dir.x*side})
      if(!open(a.x,a.y))continue
      const time=()=>preview().contacts.find(c=>c.target===a)?.at
      hold(dir)
      const held=time()
      queue()
      const queued=time()
      let actual
      for(let j=0;j<30;j++){
        step(1)
        if(a.dagger){actual=g.time;break}
      }
      const name=JSON.stringify({x,y,i,d,side})
      assert.equal(held,actual,name)
      assert.equal(queued,actual,name)
      checks++
    }
  }
  assert.ok(checks>500)
})

function dashDuel(x,y,enemy=193){
  const pick=id=>heroes.find(h=>h.id===id)
  const g=new Match(pick(153),{autoAttack:false,leadAim:true,arcana:{}},null,heroes,null,'Standard',null,pick(enemy))
  const [u,a]=g.heroes
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(u,{x:44,y:50,nextShop:100,ranks:[1,1,1]})
  Object.assign(a,{x,y,nextShop:100,ranks:[1,1,1],hp:6000,max:6000,revealed:10})
  const dir={x:0,y:y===50?1:-1}
  if(enemy===193||enemy===537)assert.ok(g.cast(a,enemy===193?1:0,dir))
  else{
    a[enemy===166?'charge':'empowered']=g.time+4
    g.attack(a,g.add(0,'minion',{x,y:y+dir.y*5.5},5000,1,1))
    assert.ok(a.staffDash||a.chargeDash)
  }
  g.input.shape=shape(u.hero,1)
  const view=()=>slingPreview(g,null,e=>g.concealed(e,u.team))
  return {g,u,a,view}
}

test('Sling uses the position before each dash step, including the sweep that loses a blocker',()=>{
  for(const x of [47,51])for(const y of [50,54])for(const lead of [true,false]){
    const {g,u,a,view}=dashDuel(x,y)
    g.settings.leadAim=lead
    g.input.preview=east
    const state=()=>[a.hp,a.x,a.y,g.seed,u.mana,a.tempestDash.end]
    const before=state(),plan=view()
    assert.deepEqual(state(),before)
    const hit=plan.contacts[0]
    if(x===47&&y===50)assert.equal(ticks(hit.at),6)
    if(x===51&&y===50)assert.equal(plan.trails[0].inside,false)
    assert.equal(g.resolveCast(u,1,east).v,east)
    g.input.preview=null
    assert.ok(g.cast(u,1,east))
    for(let n=0;g.daggers.length&&n<24;n++){
      assert.equal(view().contacts[0]?.at,hit?.at)
      g.tick(1/30)
    }
    assert.equal(!!a.dagger,!!hit)
    if(hit)assert.equal(g.time,hit.at)
  }
})

test('Sling leads a visible dash, drops its trail on lost vision and respects a cancelled dash',()=>{
  for(const cancelled of [false,true]){
    const {g,u,a,view}=dashDuel(51,50)
    if(cancelled)a.stun=1
    const v=g.resolveCast(u,1).v
    assert.equal(v.y>0,!cancelled)
    g.input.preview=v
    const [hit]=view().contacts
    assert.equal(hit.target,a)
    const hidden=slingPreview(g,null,()=>true)
    assert.deepEqual(hidden.contacts,[])
    assert.deepEqual(hidden.trails,[])
    g.input.preview=null
    assert.ok(g.cast(u,1))
    while(g.time<hit.at)g.tick(1/30)
    assert.ok(a.dagger)
  }
})

test('Sling leads staff, charge and Thunderblaze on a tap but preserves a drag through the queue',()=>{
  for(const enemy of [167,166,537])for(const lead of [true,false])for(const tap of [true,false]){
    for(const wait of [0,4])for(const [x,y] of [[47,50],[51,54]]){
      const {g,u,a,view}=dashDuel(x,y,enemy)
      if(wait)u.shotReady=g.time+wait/30
      g.settings.leadAim=lead
      const aim=tap?null:east
      g.input.preview=g.resolveCast(u,1,aim).v
      if(!tap)assert.equal(g.input.preview,east)
      const hidden=slingPreview(g,null,()=>true)
      assert.deepEqual(hidden.contacts,[])
      assert.deepEqual(hidden.trails,[])
      const {contacts,trails}=view(),hit=contacts[0]
      if(tap&&lead)assert.equal(hit?.target,a)
      if(!tap&&y===50)assert.equal(trails[0].inside,false)
      g.input.preview=null
      assert.ok(requestSkill(g,1,aim))
      for(let n=0;n<36&&(g.input.bufferedSkill||g.daggers.length);n++){
        assert.equal(view().contacts[0]?.at,hit?.at)
        g.tick(1/30)
      }
      assert.equal(!!a.dagger,!!hit)
      if(hit)assert.equal(g.time,hit.at)
    }
  }
})

test('a stunned staff lunge is no longer a Sling dodge',()=>{
  const {g,u,a,view}=dashDuel(51,50,167)
  g.input.preview=east
  assert.equal(view().trails[0].inside,false)
  a.stun=1
  const hit=view().contacts[0]
  assert.equal(hit.target,a)
  g.input.preview=null
  assert.ok(g.cast(u,1,east))
  while(g.time<hit.at)g.tick(1/30)
  assert.ok(a.dagger)
})

test('a staff user can leave or enter the path of a released Sling before its camp stop',()=>{
  for(const y of [50,54]){
    const {g,u,a}=dashDuel(49,y,167)
    const m=g.add(1,'minion',{x:52,y:50},5000,1,1)
    m.stun=2
    assert.ok(g.cast(u,1,east))
    for(let n=0;n<3;n++)g.tick(1/30)
    const shot=g.daggers[0]
    const reaches=()=>slingReachesCamp(g,shot,m,m,14/30)
    assert.equal(reaches(),y===50)
    const visible=g.concealed.bind(g)
    g.concealed=(v,t)=>v===a||visible(v,t)
    assert.equal(reaches(),true)
    g.concealed=visible
    for(let n=3;n<14;n++)g.tick(1/30)
    assert.equal(!!m.dagger,y===50)
    assert.equal(!!a.dagger,y===54)
  }
})

test('Sling can acquire a visible staff landing just inside the front edge only with Lead enabled',()=>{
  const {g,u,a,view}=dashDuel(53,54,167)
  g.settings.leadAim=false
  assert.ok(!g.resolveCast(u,1).target)
  g.settings.leadAim=true
  const {target,v}=g.resolveCast(u,1)
  assert.equal(target,a)
  g.input.preview=v
  const [hit]=view().contacts
  assert.equal(hit.target,a)
  g.input.preview=null
  assert.ok(g.cast(u,1))
  while(g.time<hit.at)g.tick(1/30)
  assert.ok(a.dagger)
})
