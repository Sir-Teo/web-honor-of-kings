import assert from 'node:assert/strict'
import test from 'node:test'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {placeTargets} from '../web/practice.js'
import {piercingTrace,piercingPreview} from '../web/piercing-aim.js'
import {piercingForecast} from '../web/shot-forecast.js'
import {flashLine} from '../web/flash-combo.js'
import {requestSkill} from '../web/skill-buffer.js'
import {aimMarkers,markerPosition} from '../web/aim-marker.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const tick=t=>Math.round(30*t)
function scene(id,formation){
  const g=new Match(hero(id),{leadAim:true,groupAim:true,portraits:true},null,heroes,null,'Standard',null,hero(166))
  if(formation)assert.ok(placeTargets(g,formation,'strafe'))
  const [u,a]=g.heroes
  if(!formation){
    Object.assign(u,{x:50,y:50,face:east})
    Object.assign(a,{x:56,y:50})
  }
  const hidden=e=>g.concealed(e,u.team)
  const trace=v=>piercingTrace(g,u,u,v,hidden)
  const preview=()=>piercingPreview(g,flashLine(g),hidden)
  const aim=()=>g.resolveCast(u,0).v
  const step=n=>{while(n-->0)g.tick(1/30)}
  const ids=e=>g.units.indexOf(e)
  const predicted=hits=>hits.map(hit=>[ids(hit.target),tick(hit.at),Math.round(hit.target.hero?piercingForecast(g,u,hit).hpLoss:hit.power)])
  const actual=[],hurt=g.hurt.bind(g)
  g.hurt=(src,e,...args)=>{
    const hp=e.hp,result=hurt(src,e,...args)
    if(src===u)actual.push([ids(e),tick(g.time),Math.round(hp-e.hp)])
    return result
  }
  function fire(v){
    const hits=predicted(trace(v||aim()))
    assert.ok(g.cast(u,0,v))
    step(40)
    assert.deepEqual(actual,hits)
  }
  return {g,u,a,aim,trace,preview,step,predicted,actual,fire}
}

for(const id of [109,174]){
  const name=hero(id).skills[0][0]
  test(name+' hits a strafing hero missed by direct aim, with no changes to a drag or portrait',()=>{
    const {g,u,a,aim,step,trace,preview,fire}=scene(id,'solo')
    if(id===109)Object.assign(u,{x:46.6,y:53.4})
    step(6)
    g.settings.leadAim=false
    const straight=aim()
    assert.equal(trace(straight).length,1)
    g.settings.leadAim=true
    const v=aim()
    assert.ok(distance(straight,v)>.1)
    assert.equal(trace(straight).length,0)
    assert.equal(trace(v).length,1)
    Object.assign(g.input,{shape:shape(u.hero,0),preview:straight})
    assert.equal(preview().trails[0].inside,false)
    g.input.preview=v
    assert.equal(preview().trails[0].inside,true)
    assert.ok(g.lockHero(a))
    assert.deepEqual(aim(),v)
    assert.deepEqual(g.resolveCast(u,0,straight).v,straight)
    assert.ok(distance(g.resolveCast(u,0,null,a).v,straight)<1e-8)
    fire()
  })

  test(name+' previews the correct tick and damage through windup on each formation',()=>{
    for(const formation of ['solo','pair','line','triangle','arc']){
      const {g,u,step,trace,aim,preview,predicted,actual}=scene(id,formation)
      step(6)
      const snapshot=()=>[g.time,g.seed,u.mana,g.fx.length,g.queue.length,...g.heroes.flatMap(e=>[e.x,e.y,e.hp,e.observed?.at])]
      const before=snapshot()
      const hits=predicted(trace(aim()))
      assert.deepEqual(snapshot(),before)
      assert.ok(hits.length>0)
      assert.ok(g.cast(u,0))
      for(let n=0;n<8;n++){
        step(1)
        assert.deepEqual(predicted(preview().contacts),hits,formation+' tick '+n)
      }
      step(30)
      assert.deepEqual(actual,hits,formation)
    }
  })

  test(name+' respects visibility, interruption, manual Flash and the committed heading',()=>{
    const {g,u,a,aim,preview,step,predicted,actual}=scene(id,'solo')
    u.common='flash'
    step(5)
    const v=aim()
    Object.assign(g.input,{shape:shape(u.hero,0),preview:v})
    const p=preview()
    assert.equal(p.trails.length,1)
    a.hiddenUntil=3
    assert.equal(preview().trails.length,0)
    assert.equal(preview().contacts.length,0)
    a.hiddenUntil=0
    g.input.cancel=true
    assert.equal(preview(),undefined)
    g.input.cancel=false
    assert.ok(g.cast(u,0,east))
    step(3)
    assert.deepEqual(preview().v,east)
    Object.assign(g.input,{shape:shape(u.hero,3,'flash'),preview:v})
    const blink=preview()
    assert.ok(distance(blink.origin,u)>3.9)
    assert.equal(blink.contacts.length,1)
    const hits=predicted(blink.contacts)
    assert.ok(g.useCommon(u,v))
    g.input.preview=null
    assert.deepEqual(predicted(preview().contacts),hits)
    step(35)
    assert.deepEqual(actual,hits)
    const stopped=scene(id,'solo')
    stopped.step(5)
    assert.ok(stopped.g.cast(stopped.u,0))
    stopped.u.silence=stopped.g.time+1/30
    assert.ok(stopped.preview()?.draw)
    stopped.u.silence=3
    assert.equal(stopped.preview(),undefined)
    stopped.step(1)
    assert.equal(stopped.preview(),undefined)
  })

  test(name+' follows observed walks across headings, attack speeds and ranges',()=>{
    let count=0
    for(const d of [1,5,8,10])for(const speed of [0,40,120,200])for(let i=0;i<12;i++){
      const {g,u,a,aim,trace,step,fire}=scene(id)
      u.bonus={speed}
      const angle=i*Math.PI/6,dir={x:Math.cos(angle),y:Math.sin(angle)}
      Object.assign(a,{x:50+d,y:50,revealed:3})
      g.practice.ai=true
      g.bot=(e,dt)=>{if(e===a)g.walk(e,dir,dt)}
      step(4)
      if(trace(aim()).length)count++
      fire()
    }
    assert.ok(count>135,'unexpected misses '+count)
  })
}

function crossing(y){
  const s=scene(174),{g,step}=s
  g.settings.groupAim=false
  const m=g.add(1,'minion',{x:54.8,y:y-.4},5000,0,0)
  m.speed=4
  g.bot=(e,dt)=>{if(e===m)g.walk(m,{x:0,y:1},dt)}
  step(3)
  return {...s,m}
}

test('a soldier crossing before, alongside or behind a hero spends Oak Bolt power in contact order',()=>{
  for(const [y,frame,heroScale] of [[46,24,.85],[45.85,25,.85],[45.7,26,1],[45.6,27,1],[45.5,null,1],[50,null,1]]){
    const {g,m,a,trace,fire}=crossing(y)
    const hits=trace(east),minion=hits.find(h=>h.target===m)
    assert.equal(minion?tick(minion.at-g.time):null,frame)
    const victim=hits.find(h=>h.target===a)
    assert.equal(tick(victim.at-g.time),25)
    assert.equal(victim.scale,heroScale)
    fire(east)
  }
})

test('Oak Bolt ignores a hidden blocker and requires fresh movement after losing sight',()=>{
  const {g,m,a,trace,step,aim}=crossing(46)
  const scale=()=>trace(east).find(h=>h.target===a).scale
  assert.equal(scale(),.85)
  const concealed=g.concealed.bind(g)
  g.concealed=(e,...args)=>e===m||concealed(e,...args)
  assert.equal(scale(),1)
  g.settings.groupAim=true
  assert.deepEqual(aim(),east)
  step(1)
  assert.ok(!g.projectileTracks.has(m))
  g.concealed=concealed
  step(2)
  assert.equal(g.projectileTracks.get(m).speed,undefined)
  step(1)
  assert.ok(Math.abs(g.projectileTracks.get(m).speed-4)<1e-7)
  g.settings.leadAim=false
  step(1)
  assert.ok(!g.projectileTracks)
})

test('a crowd of badges reserves the upper target first and keeps the contact paint order',()=>{
  const labels=[{x:100,y:95,text:'first'},{x:100,y:35,text:'second'},{x:100,y:80,text:'third'}]
  const taken=[{left:0,right:200,top:0,bottom:105}]
  const drawn=[]
  const hud={measureText:()=>({width:100}),beginPath(){},moveTo(){},lineTo(){},stroke(){},rect(){},fill(){},
    fillText(text){drawn.push(text)}}
  aimMarkers(hud,labels,10,200,170,taken)
  assert.deepEqual(drawn,labels.map(l=>l.text))
  assert.ok(labels.every(l=>l.place.cy>=116&&l.place.cy<=159))
  assert.equal(labels[1].place.cy,116)
})

test('group aim skirts a crossing soldier without losing its moving shot prediction',()=>{
  const {g,a,aim,trace,fire}=crossing(46)
  const direct=aim()
  assert.equal(trace(direct).find(c=>c.target===a).scale,.85)
  g.settings.groupAim=true
  const turned=aim()
  assert.ok(distance(direct,turned)>.01)
  const hits=trace(turned)
  assert.ok(hits.length===1&&hits[0].target===a&&hits[0].scale===1)
  fire()
})

function turning(id,formation){
  const s=scene(id,formation),{g,u,preview,predicted,step,actual}=s
  u.common='flash'
  g.settings.flashAim='smart'
  function hold(v){
    Object.assign(g.input,{shape:shape(u.hero,3,'flash'),preview:g.flashAim(u,v)})
    return preview()
  }
  function commit(plan){
    const hits=predicted(plan.contacts)
    assert.ok(g.useCommon(u))
    g.input.preview=null
    assert.ok(distance(plan.origin,u)<1e-8)
    assert.equal(preview().draw.release,plan.draw.release)
    assert.deepEqual(predicted(preview().contacts),hits)
    step(40)
    assert.deepEqual(actual,hits)
  }
  return {...s,hold,commit}
}

for(const id of [109,174]){
  const name=hero(id).skills[0][0]
  test(name+' leads a visible strafe with Smart Flash and honors a manual override',()=>{
    const {g,u,a,step,hold,commit}=turning(id)
    Object.assign(u,{x:43.5,y:51})
    Object.assign(a,{x:55,y:51,revealed:5})
    g.practice.ai=true
    g.bot=(e,dt)=>{if(e===a)g.walk(a,{x:0,y:1},dt)}
    step(4)
    assert.ok(g.lockHero(a))
    assert.ok(g.cast(u,0,{x:0,y:-1}))
    g.settings.leadAim=false
    const direct=g.flashAim(u)
    g.settings.leadAim=true
    assert.equal(hold(direct).contacts.length,0)
    const plan=hold()
    assert.equal(plan.contacts.length,1)
    assert.ok(plan.contacts[0].target===a)
    assert.ok(Math.abs(distance(plan.origin,u)-4)<1e-8)
    assert.ok(distance(plan.v,direct)>.1)
    assert.equal(tick(plan.contacts[0].at),id===109?25:31)
    assert.deepEqual(g.flashAim(u,east),east)
    g.settings.flashAim='face'
    assert.deepEqual(g.flashAim(u),u.face)
    g.settings.flashAim='move'
    g.input.move=east
    assert.deepEqual(g.flashAim(u),east)
    g.settings.flashAim='smart'
    a.revealed=0
    a.hiddenUntil=4
    assert.deepEqual(g.flashAim(u),u.face)
    assert.equal(hold().contacts.length,0)
    a.hiddenUntil=0
    a.revealed=5
    commit(plan)
  })

  test(name+' forecasts each redirected hit at the original release across formations and speeds',()=>{
    for(const formation of ['pair','triangle','line'])for(const speed of id===109?[0]:[0,40,120,200]){
      for(const late of [false,true]){
        const {g,u,step,hold,commit,preview}=turning(id,formation)
        step(6)
        u.bonus={speed}
        assert.ok(g.cast(u,0,east))
        const release=preview().draw.release
        if(late)step(Math.ceil(30*(release-g.time)-1e-8)-1)
        const seed=g.seed
        const plan=hold()
        assert.equal(plan.draw.release,release)
        assert.ok(plan.contacts.length)
        assert.equal(g.seed,seed)
        if(formation==='triangle'&&!late&&!speed)
          assert.deepEqual(plan.contacts.map(c=>c.scale),id===109?[1,1,1]:[1,.85])
        commit(plan)
      }
    }
  })

  test(name+' follows the observed approach off a riverbank without reading movement orders',()=>{
    const {g,u,a,step,hold,commit}=turning(id)
    Object.assign(u,{x:42,y:43})
    Object.assign(a,{x:42,y:50.75,revealed:5})
    g.practice.ai=true
    g.bot=(e,dt)=>{if(e===a)g.walk(a,east,dt)}
    step(4)
    assert.ok(a.observed.dy>.6)
    assert.ok(g.cast(u,0,{x:0,y:-1}))
    const plan=hold()
    const {p,inside}=plan.trails[0]
    assert.ok(inside)
    let contact
    const hurt=g.hurt.bind(g)
    g.hurt=(src,e,...args)=>{
      if(src===u&&e===a)contact={x:a.x,y:a.y}
      return hurt(src,e,...args)
    }
    commit(plan)
    assert.ok(distance(contact,p)<1e-7)
  })
}

test('a turn, broken vision or an interrupted step clears the riverbank approach',()=>{
  for(const change of ['turn','hide','stop']){
    const {g,a,step}=turning(174)
    Object.assign(a,{x:42,y:50.75,revealed:5})
    g.practice.ai=true
    let v=east
    g.bot=(e,dt)=>{if(e===a&&v)g.walk(a,v,dt)}
    step(4)
    assert.ok(a.observed.slide)
    if(change==='turn')v={x:0,y:1}
    if(change==='hide'){
      // The nearby Mid Lane tower ordinarily exposes stealth.
      g.defenses=[]
      Object.assign(a,{revealed:0,hiddenUntil:4})
      assert.ok(g.concealed(a,0))
    }
    if(change==='stop')v=null
    step(1)
    assert.ok(!a.observed?.slide,change)
  }
})

test('Smart Flash steers Oak Bolt past a crossing soldier only with an unlocked Group aim',()=>{
  for(const y of [46.5,48]){
    const {g,u,a,step,hold,commit}=turning(174)
    Object.assign(u,{x:45,y:51})
    Object.assign(a,{x:55,y:51})
    const m=g.add(1,'minion',{x:53.8,y},5000,0,0)
    m.speed=4
    g.bot=(e,dt)=>{if(e===m)g.walk(m,{x:0,y:1},dt)}
    step(3)
    assert.ok(g.cast(u,0,{x:0,y:-1}))
    g.settings.groupAim=false
    assert.deepEqual(hold().contacts.map(c=>c.scale),[1,.85])
    g.settings.groupAim=true
    assert.ok(g.lockHero(a))
    assert.deepEqual(hold().v,east)
    g.input.lock=null
    const plan=hold()
    assert.equal(plan.contacts.length,1)
    assert.ok(plan.contacts[0].target===a)
    assert.equal(plan.contacts[0].scale,1)
    assert.equal(Math.sign(plan.v.y),y===48?-1:1)
    commit(plan)
  }
})

test('stacked warnings clear the hero and the skill wheel inside the safe area',()=>{
  const safe={left:12,right:420,top:10,bottom:240}
  const hero={left:196,right:224,top:121,bottom:164}
  const wheel={left:302,right:420,top:173,bottom:240}
  const taken=[hero,wheel]
  const shot=markerPosition(210,142,87,440,260,taken,{height:24,safe})
  assert.deepEqual(shot,{left:123,right:297,top:166,bottom:190})
  taken.push(shot)
  const next=markerPosition(237,189,70,440,260,taken,{height:18,safe})
  assert.ok(next.left>=safe.left&&next.right<=wheel.left-2&&next.top>=shot.bottom+2)
  assert.deepEqual(taken,[hero,wheel,shot])
  const edge=markerPosition(0,0,40,440,260,taken,{height:18,safe})
  assert.equal(edge.left,safe.left+2)
  assert.equal(edge.top,safe.top+2)
})

test('a countdown can move above a full lower row while reserving its complete height',()=>{
  const controls=[{left:0,right:320,top:435,bottom:568}]
  const find=above=>markerPosition(160,463,89,320,568,controls,{above,height:22})
  assert.equal(find(false),undefined)
  assert.deepEqual(find(true),{left:71,right:249,top:411,bottom:433})
  assert.equal(markerPosition(160,463,160,320,568,controls,{above:true}),undefined)
})

test('Soul Impact checks the committed dash on each sweep with or without walk prediction',()=>{
  for(const leadAim of [true,false])for(const drag of [true,false])for(const y of [50,54]){
    const g=new Match(hero(109),{leadAim,groupAim:false,autoAttack:false,arcana:{}},null,heroes,null,'Standard',null,hero(193))
    const [u,a]=g.heroes
    g.bot=g.defend=()=>{}
    g.wave=Infinity
    Object.assign(u,{x:44,y:50,nextShop:100,ranks:[1,1,1]})
    Object.assign(a,{x:51,y,nextShop:100,ranks:[1,1,1],hp:6000,max:6000,revealed:10})
    assert.ok(g.cast(a,1,{x:0,y:y===50?1:-1}))
    const v=g.resolveCast(u,0,drag?east:null).v
    if(drag)assert.equal(v,east)
    Object.assign(g.input,{preview:v,shape:shape(u.hero,0)})
    const view=()=>piercingPreview(g,null,()=>false)
    const plan=view(),hit=plan.contacts[0]
    const hidden=piercingPreview(g,null,()=>true)
    assert.deepEqual(hidden.trails,[])
    assert.deepEqual(hidden.contacts,[])
    assert.equal(plan.trails[0].inside,!!hit)
    if(leadAim&&!drag)assert.equal(hit.target,a)
    if(drag)assert.equal(!!hit,y===54)
    const loss=hit&&piercingForecast(g,u,hit).hpLoss
    g.input.preview=null
    assert.ok(g.cast(u,0,drag?east:null))
    for(let n=0;n<30&&!a.taken;n++){
      if(g.dajiShots[0]?.drawing)assert.equal(view().contacts[0]?.at,hit?.at)
      g.tick(1/30)
    }
    assert.equal(!!a.taken,!!hit)
    if(hit){
      assert.equal(g.time,hit.at)
      assert.ok(distance(hit.p,a)<1e-8)
      assert.equal(Math.round(a.taken),Math.round(loss))
    }
  }
})

function oakDuel(id,x,y,speed){
  const g=new Match(hero(174),{autoAttack:false,leadAim:true,groupAim:true,arcana:{}},null,heroes,null,'Standard',null,hero(id))
  const [u,a]=g.heroes
  Object.assign(u,{x:44,y:50,nextShop:100,ranks:[1,1,1]})
  Object.assign(a,{x,y,nextShop:100,ranks:[1,1,1],hp:6000,max:6000,revealed:10})
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  u.bonus.speed=speed
  const view=(v=east,hidden=()=>false)=>{
    Object.assign(g.input,{shape:shape(u.hero,0),preview:v})
    return piercingPreview(g,null,hidden)
  }
  const step=n=>{while(n-->0)g.tick(1/30)}
  function verify(plan,v){
    const hit=plan.contacts.find(h=>h.target===a)
    const loss=hit&&piercingForecast(g,u,hit).hpLoss
    g.input.preview=null
    assert.ok(g.cast(u,0,v))
    for(let n=0;n<45&&!a.taken;n++)step(1)
    assert.equal(!!a.taken,!!hit)
    if(hit){
      assert.equal(g.time,hit.at)
      assert.equal(Math.round(loss),Math.round(a.taken))
    }
  }
  return {g,u,a,view,step,verify}
}

test('Oak Bolt leads both dash directions and protects its damage past a visible soldier',()=>{
  for(const speed of [0,200])for(const y of [50,54])for(const lead of [false,true]){
    const {g,u,a,view,verify}=oakDuel(193,51,y,speed)
    g.settings.leadAim=lead
    assert.ok(g.cast(a,1,{x:0,y:y===50?1:-1}))
    g.add(1,'minion',{x:48,y:51.5},5000,0,0)
    const direct=view()
    assert.equal(direct.contacts.some(h=>h.target===a),y===54)
    assert.equal(g.resolveCast(u,0,east).v,east)
    assert.ok(!view(east,e=>e===a).trails.some(h=>h.target===a))
    if(!lead){verify(direct,east);continue}
    const v=g.resolveCast(u,0).v,plan=view(v)
    assert.equal(plan.contacts[0]?.target,a)
    assert.equal(plan.contacts[0].scale,1)
    verify(plan)
  }
})

test('Oak Bolt loses power only if the earlier visible dash actually crosses a sweep',()=>{
  for(const y of [50,54]){
    const {g,a,view,verify}=oakDuel(193,51,y,0)
    const soldier=g.add(1,'minion',{x:56,y:50},5000,0,0)
    assert.ok(g.cast(a,1,{x:0,y:y===50?1:-1}))
    const plan=view()
    assert.equal(plan.contacts.at(-1).target,soldier)
    assert.equal(plan.contacts.at(-1).scale,y===50?1:.85)
    assert.equal(view(east,e=>a===e).contacts.at(-1).scale,1)
    verify(plan,east)
  }
})

test('Oak Bolt counts airborne dodges, arena defense and the last interruptible charge tick',()=>{
  for(const speed of [0,200])for(const elapsed of [0,24,25,30,34,35,40])for(const safe of [false,true]){
    const {g,u,a,view,step,verify}=oakDuel(123,49,50,speed)
    if(safe)u.indomitable=10
    assert.ok(g.cast(a,2,{x:-1,y:0,distance:2}))
    step(elapsed)
    const plan=view()
    const interrupted=!safe&&elapsed+(speed?10:20)>=45
    assert.equal(!!plan.interrupted,interrupted)
    if(interrupted)assert.equal(plan.interrupted,a)
    if(!elapsed&&!speed)assert.ok(plan.trails[0].dodged)
    if(plan.contacts[0]&&elapsed>=30)assert.deepEqual(plan.contacts[0].p,a.halberd.to)
    const hidden=view(east,()=>true)
    assert.ok(!hidden.interrupted&&!hidden.contacts.length&&!hidden.trails.length)
    verify(plan,east)
  }
})

for(const id of [109,174]){
  test(hero(id).name+' predicts a line cast from the last walking step before release against visible dashes',()=>{
    for(const enemy of [167,166,537])for(const leadAim of [true,false])for(const drag of [true,false])for(const y of [44,48]){
      const g=new Match(hero(id),{leadAim,groupAim:false,autoAttack:false,arcana:{}},null,heroes,null,'Standard',null,hero(enemy))
      const [u,a]=g.heroes
      g.bot=g.defend=()=>{}
      g.wave=Infinity
      Object.assign(u,{x:46,y:44,nextShop:100,ranks:[1,1,1],silence:8/30})
      Object.assign(a,{x:53,y,nextShop:100,ranks:[1,1,1],hp:6000,max:6000,revealed:10})
      const move={x:0,y:y===44?1:-1}
      if(enemy===537)assert.ok(g.cast(a,0,move))
      else{
        a[enemy===166?'charge':'empowered']=g.time+4
        g.attack(a,g.add(0,'minion',{x:a.x,y:y+move.y*5.5},5000,1,1))
        assert.ok(a.staffDash||a.chargeDash)
      }
      g.input.move.y=-1
      const aim=drag?east:null
      const v=g.resolveCast(u,0,aim).v
      if(drag)assert.equal(v,east)
      Object.assign(g.input,{preview:v,shape:shape(u.hero,0)})
      const view=()=>piercingPreview(g,null,()=>false)
      const held=view(),hit=held.contacts[0]
      assert.ok(held.origin.y<44)
      if(leadAim&&!drag)assert.equal(hit.target,a)
      assert.deepEqual(piercingPreview(g,null,()=>true).trails,[])
      g.input.preview=null
      assert.ok(requestSkill(g,0,aim))
      assert.deepEqual(view().contacts[0]?.p,hit?.p)
      let at
      for(let n=1;n<=54&&!at;n++){
        const frame=view()
        if(frame)assert.equal(frame.contacts[0]?.at,hit?.at)
        const shield=a.shield
        g.tick(1/30)
        if(n===8){
          assert.ok(distance(held.origin,u)<1e-8)
          g.input.move.y=0
        }
        if(a.taken||a.shield<shield)at=g.time
      }
      assert.equal(at,hit?.at)
    }
  })
}

test('a queued Oak Bolt launches at the Vault return point with the landing speed bonus',()=>{
  const {g,u,view,step}=oakDuel(167,50,53,10)
  assert.ok(g.cast(u,2))
  step(12)
  assert.ok(u.vault&&u.y>52)
  const soldier=g.add(1,'minion',{x:52,y:50},5000,0,0)
  soldier.stun=4
  const held=view(),hit=held.contacts.find(h=>h.target===soldier)
  assert.deepEqual(held.origin,u.vault.origin)
  assert.ok(hit)
  g.input.preview=null
  assert.ok(requestSkill(g,0,east))
  step(12)
  assert.ok(u.oak)
  assert.equal(u.y,50)
  assert.ok(Math.abs(u.vaultSpeed-g.time-3.85)<1e-8)
  assert.equal(piercingPreview(g,null,()=>false).contacts[0].at,hit.at)
  for(let n=0;n<36&&soldier.hp===5000;n++)step(1)
  assert.ok(soldier.hp<5000)
  assert.equal(g.time,hit.at)
})
