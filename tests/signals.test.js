import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {signalAim} from '../web/signal-aim.js'
import {signalSlot} from '../web/minimap.js'
import {waveReply,activeCall,trackCall,liveCall,mapSignal,sendSignal,signalIcon,signalTarget,latestSignal,signalCooling} from '../web/signals.js'

function setup(){
  const g=new Match(heroes[0])
  const [p,a,b,c,d,e]=g.heroes
  for(const [i,u] of [a,b,c,d].entries())Object.assign(u,{x:40+i*2,y:60})
  return {g,p,a,b,c,d,e}
}

test('field markers clear the full pulse above a health bar and reserve room for the next call',()=>{
  const bar={left:120,right:220,top:154,bottom:180},occupied=[bar]
  const first=signalSlot(160,200,164,occupied,320,568)
  assert.ok(first.cy+first.r*1.16<bar.top)
  assert.equal(occupied.length,2)
  const second=signalSlot(160,200,164,occupied,320,568)
  assert.ok(second.cy-second.r*1.16>200)
  assert.equal(occupied.length,3)
  assert.equal(signalSlot(80,200,164,occupied,320,568).cy,164)
})

test('crowded lines and screen edges keep tactical marks in view without moving their horizontal position',()=>{
  const bars=[135,110,85].map(top=>({top,bottom:top+24,left:300,right:500}))
  const below=signalSlot(420,195,159,bars,844,390)
  assert.ok(below.cy>195)
  const box=bars.at(-1)
  assert.equal((box.left+box.right)/2,420)
  assert.ok(box.top>=195&&box.bottom<=390)
  const narrow=signalSlot(100,280,244,[{top:263,bottom:276,left:50,right:150},
    {top:193,bottom:226,left:50,right:150}],568,320)
  assert.equal(narrow.r,13)
  assert.equal(narrow.cy,244)
  assert.ok(signalSlot(100,16,-20,[],568,320).cy>16)
  assert.equal(signalSlot(-10,180,144,[],568,320),undefined)
  assert.equal(signalSlot(100,335,299,[],568,320),undefined)
  assert.equal(signalSlot(420,195,159,[{left:300,right:500,top:0,bottom:390}],844,390),undefined)
})

test('Signals select nearby teammates for one life only and rate limit replacements',()=>{
  const {g,p,a,b,c,d,e}=setup()
  assert.equal(sendSignal(g,'gather',a),true)
  assert.deepEqual([...g.call.responders.keys()],[a,b])
  for(const u of [p,c,d,e])assert.equal(activeCall(g,u),null)
  assert.equal(sendSignal(g,'attack',b),false)
  g.hurt(e,a,1e6)
  assert.equal(activeCall(g,a),null)
  g.time=7
  assert.equal(activeCall(g,b),null)
  assert.equal(sendSignal(g,'retreat',c),true)
  assert.deepEqual([...g.call.responders.keys()],[c,b,d])
})

test('Informational signals share the radio cooldown and preserve bot assignments and movement',()=>{
  const {g,p,a}=setup()
  assert.ok(sendSignal(g,'attack',a))
  const order=g.call,route=g.input.order={goal:{x:21,y:25}}
  assert.ok(!sendSignal(g,'missing',p))
  g.time++
  const location={x:70,y:40}
  assert.ok(sendSignal(g,'missing',location))
  assert.equal(latestSignal(g).type,'missing')
  assert.equal(latestSignal(g).until,g.time+3)
  location.x=30
  assert.equal(latestSignal(g).x,70)
  assert.equal(activeCall(g,a),order)
  assert.ok(signalCooling(g))
  assert.ok(!sendSignal(g,'coming',p))
  assert.ok(!sendSignal(g,'retreat',a))
  g.time++
  assert.ok(sendSignal(g,'coming',p))
  assert.equal(latestSignal(g).label,'On my way!')
  assert.equal(latestSignal(g).local,true)
  assert.equal(activeCall(g,a),order)
  assert.equal(g.input.order,route)
  g.time++
  assert.ok(sendSignal(g,'retreat',a))
  assert.equal(latestSignal(g),g.call)
  assert.equal(latestSignal(g).type,'retreat')
  assert.equal(g.signalReport,null)
})

test('Attack focuses only visible targets near the marker and never reveals them',()=>{
  const {g,a,e}=setup()
  Object.assign(e,{x:43,y:60})
  sendSignal(g,'attack',e)
  assert.equal(signalTarget(g,a,g.call),e)
  e.hiddenUntil=9
  e.x=53
  g.call.x=53
  assert.notEqual(signalTarget(g,a,g.call),e)
  assert.equal(e.hiddenUntil,9)
})

test('Assemble moves an ally, retreat reverses movement and low health overrides calls',()=>{
  const {g,a,b,c,d}=setup()
  for(const ally of [b,c,d])Object.assign(ally,ally.spawn)
  const goal={x:48,y:52},base=g.bases[0]
  g.time=100
  sendSignal(g,'gather',goal)
  const start=dist(a,goal)
  g.bot(a,.1)
  assert.ok(dist(a,goal)<start)
  g.time++
  sendSignal(g,'retreat',a)
  const before=dist(a,base)
  g.bot(a,.1)
  assert.ok(dist(a,base)<before)
  g.time++
  a.hp=1;a.lastFight=g.time
  sendSignal(g,'attack',goal)
  g.bot(a,.1)
  assert.equal(a.retreat,true)
  assert.ok(dist(a,base)<before)
})

function towerResponse(type,gap){
  const g=new Match(heroes[0]),u=g.heroes[3]
  const d=g.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3)
  const back=type==='retreat'||type==='caution'
  g.time=90
  g.wave=Infinity
  g.bot=(h,dt)=>{if(h===u)Match.prototype.bot.call(g,h,dt)}
  Object.assign(u,{x:d.x+(back?1:-1)*(d.range+gap),y:d.y,lastFight:g.time,
    gold:0,cd:[500,500,500],commonReady:500,next:g.time+1})
  // Starting inside the ring, there is enough time to exit before
  // the next shot. A second trip into the ring would be punished.
  if(gap<0)d.next=g.time+.8
  const goal=back?g.bases[0]:{x:d.x+6,y:d.y}
  assert.ok(sendSignal(g,type,back?u:goal))
  assert.ok(activeCall(g,u))
  const start=dist(u,goal),hp=u.hp
  for(let i=0;i<55;i++){
    g.tick(1/30)
    if(i>=10||gap>0)assert.ok(dist(u,d)>d.range,type)
  }
  assert.equal(u.hp,hp)
  return {g,u,d,progress:start-dist(u,goal)}
}

test('Attack and Assemble on empty ground wait outside enemy fire until minions provide cover',()=>{
  for(const type of ['attack','gather'])for(const gap of [1,-.5]){
    const {g,u,d,progress}=towerResponse(type,gap)
    if(gap>0)assert.ok(progress>0)
    const minion=g.add(0,'minion',{x:d.x-3,y:d.y},8000,10,2)
    for(let i=0;i<14;i++)g.tick(1/30)
    assert.ok(d.focus===minion)
    assert.ok(dist(u,d)<d.range)
  }
})

test('Attack and Assemble at a defender keep minion cover when the tower is a safe target',()=>{
  for(const type of ['attack','gather']){
    const g=new Match(heroes[0]),u=g.heroes[1],enemy=g.heroes[5]
    const d=g.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3)
    g.time=90
    g.wave=Infinity
    g.bot=(h,dt)=>{if(h===u)Match.prototype.bot.call(g,h,dt)}
    Object.assign(u,{x:d.x-4.8,y:d.y,cd:[500,500,500],commonReady:500,gold:0,lastFight:g.time})
    Object.assign(enemy,{x:d.x-4.5,y:d.y})
    const minion=g.add(0,'minion',{x:d.x-2,y:d.y},8000,10,2)
    Object.assign(d,{focus:minion,next:g.time+.6})
    const hp=u.hp,health=d.hp
    assert.ok(sendSignal(g,type,enemy))
    assert.ok(signalTarget(g,u,activeCall(g,u))===enemy)
    for(let i=0;i<45;i++)g.tick(1/30)
    assert.equal(u.hp,hp)
    assert.equal(enemy.hp,enemy.max)
    assert.ok(d.focus===minion&&d.hp<health)
  }
})

test('Retreat and Caution route an ally behind a tower home without reentering its range',()=>{
  for(const type of ['retreat','caution'])for(const gap of [1,-.5]){
    assert.ok(towerResponse(type,gap).progress>3)
  }
})

test('Direct tower pings rally defenders, stop after destruction and respect protected structures',()=>{
  const {g,a,e}=setup()
  const tower=g.defenses.find(d=>d.team===0&&d.lane===1&&d.tier===3)
  assert.ok(sendSignal(g,'auto',{x:tower.x+2,y:tower.y-1}))
  assert.equal(g.call.type,'gather')
  assert.equal(g.call.objective,tower)
  assert.match(g.message,/Defend Mid Lane outer tower/)
  Object.assign(e,{x:tower.x+2,y:tower.y})
  assert.equal(signalTarget(g,a,g.call),e)
  tower.hp=0
  assert.equal(activeCall(g,a),null)
  g.time++
  assert.equal(sendSignal(g,'auto',g.bases[1]),false)
  assert.match(g.message,/Protected/)
  const enemy=g.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3)
  assert.ok(sendSignal(g,'auto',enemy))
  assert.equal(g.call.type,'attack')
  Object.assign(a,{x:53,y:48})
  assert.equal(signalTarget(g,a,g.call),enemy)
  g.time++
  assert.ok(sendSignal(g,'auto',{x:50,y:50}))
  assert.equal(g.call.type,'caution')
})

test('Objective calls prioritize live bosses while explicit signals stay at the chosen coordinates',()=>{
  const {g,a}=setup(),boss=g.bosses[0]
  Object.assign(boss,{hp:boss.max})
  Object.assign(a,{x:boss.x+3,y:boss.y})
  assert.ok(sendSignal(g,'auto',boss))
  assert.equal(g.message,'Attack Overlord')
  assert.equal(signalTarget(g,a,g.call),boss)
  boss.hp=0
  assert.equal(activeCall(g,a),null)
  g.time++
  assert.ok(sendSignal(g,'retreat',{x:boss.x+1,y:boss.y}))
  assert.equal(g.call.x,boss.x+1)
  assert.equal(g.call.type,'retreat')
})

test('Assemble gestures never reserve a cast or resume after interruption',async()=>{
  const {hasFollowMe,signalPose}=await import('../web/locomotion.js')
  const {readFileSync}=await import('node:fs')
  for(const hero of heroes.filter(h=>hasFollowMe(h.id))){
    const g=new Match(hero),u=g.player
    const clip=JSON.parse(readFileSync('web/assets/'+hero.id+'-followme.json'))
    const m={clips:{FollowMe:clip}}
    const pose=(action='Idle',reduced=false)=>signalPose(g,m,action,reduced)
    assert.equal(sendSignal(g,'gather',u),true)
    g.time=.1
    assert.equal(pose().name,'FollowMe')
    assert.equal(pose().weight,1)
    assert.equal(u.busy,0)
    assert.equal(pose('Run'),undefined)
    assert.equal(pose(),undefined)
    g.time=2
    sendSignal(g,'gather',u)
    assert.equal(pose('Atk1'),undefined)
    assert.equal(pose(),undefined)
    g.time=4
    sendSignal(g,'gather',u)
    assert.equal(pose('Idle',true),undefined)
    g.time=6
    sendSignal(g,'gather',u)
    assert.ok(pose())
    g.time+=clip.rows.length/clip.rate
    assert.equal(pose(),undefined)
  }
})

test('On my way uses the idle greeting on both rigs without holding or replaying a pose',async()=>{
  const {signalPose,greeting}=await import('../web/locomotion.js')
  const {readFileSync}=await import('node:fs')
  assert.deepEqual(heroes.filter(h=>greeting(h.id)).map(h=>h.id).sort(),[117,538])
  for(const [id,name] of [[117,'SayHi'],[538,'Hi']]){
    const g=new Match(heroes.find(h=>h.id===id)),u=g.player
    const clip=JSON.parse(readFileSync('web/assets/'+id+'-'+name.toLowerCase()+'.json'))
    assert.equal(clip.rows.length,52)
    const m={clips:{[name]:clip}}
    const pose=(a='Idle',reduced=false)=>signalPose(g,m,a,reduced)
    assert.ok(sendSignal(g,'coming',u))
    g.time=.1
    assert.equal(pose().name,name)
    assert.equal(pose().weight,1)
    assert.equal(u.busy,0)
    g.time=1.65
    assert.ok(pose().weight<.4)
    g.time=1.71
    assert.equal(pose(),undefined)
    for(const action of ['Spell1','Atk1','Run','Stun','Dead','Idle']){
      g.time+=2
      assert.ok(sendSignal(g,'coming',u))
      assert.equal(pose(action,action==='Idle'),undefined)
      assert.equal(pose(),undefined)
    }
    g.time+=2
    assert.ok(sendSignal(g,'coming',u))
    g.time+=.3
    assert.equal(pose(),undefined)
    g.time+=2
    assert.ok(sendSignal(g,'missing',u))
    assert.equal(pose(),undefined)
  }
})

test('map hero calls follow visible enemies and end permanently at loss of vision',()=>{
  const {g,a,b,e}=setup()
  g.bot=()=>{}
  Object.assign(a,{x:47,y:50})
  Object.assign(b,{x:49,y:50})
  Object.assign(e,{x:51,y:50})
  assert.equal(mapSignal(g,{x:52,y:51}).heroTarget,e)
  assert.ok(sendSignal(g,'auto',e))
  assert.equal(g.message,'Attack '+e.hero.name)
  assert.equal(signalTarget(g,a,activeCall(g,a)),e)
  e.x=54
  g.tick(1/30)
  assert.equal(g.call.x,54)
  e.hiddenUntil=5
  e.x=56
  g.tick(1/30)
  assert.equal(g.call.x,54)
  assert.equal(activeCall(g,a),null)
  assert.equal(mapSignal(g,e).heroTarget,undefined)
  e.hiddenUntil=0
  g.tick(1/30)
  assert.equal(liveCall(g),false)
  assert.equal(signalTarget(g,a,g.call),null)
})

test('protect calls exclude the ally from responders and intercept only visible hero threats',()=>{
  const {g,a,b,c,e}=setup()
  Object.assign(a,{x:50,y:50})
  Object.assign(b,{x:51,y:50})
  Object.assign(c,{x:52,y:50})
  Object.assign(e,{x:54,y:50})
  assert.ok(sendSignal(g,'auto',a))
  assert.equal(g.message,'Protect '+a.hero.name)
  assert.deepEqual([...g.call.responders.keys()],[b,c])
  assert.equal(signalTarget(g,b,g.call),e)
  e.hiddenUntil=5
  assert.equal(signalTarget(g,b,g.call),null)
  g.hurt(e,a,1e6)
  assert.equal(liveCall(g),false)
  assert.equal(activeCall(g,b),null)
})

test('objective markers win overlaps and manual signals remain stationary',()=>{
  const {g,a}=setup()
  const tower=g.defenses.find(d=>d.team===0&&d.tier===3)
  Object.assign(a,{x:tower.x,y:tower.y})
  assert.equal(mapSignal(g,a).objective,tower)
  a.x+=2
  assert.equal(mapSignal(g,a).heroTarget,a)
  assert.ok(sendSignal(g,'attack',a))
  assert.equal(g.call.heroTarget,undefined)
  const x=g.call.x
  a.x+=1
  g.tick(1/30)
  assert.equal(g.call.x,x)
})

test('brush warnings are terrain hints even with no enemies and never acquire hidden targets',()=>{
  const {g,e}=setup(),point={x:43,y:43}
  const warning=mapSignal(g,point)
  assert.equal(signalIcon(warning),'brush')
  Object.assign(e,point)
  assert.deepEqual(mapSignal(g,point),warning)
  assert.ok(sendSignal(g,'auto',point))
  assert.equal(signalIcon(g.call),'brush')
  assert.equal(g.call.type,'caution')
  assert.equal(g.call.heroTarget,undefined)
  assert.equal(g.message,'Check the brush')
  g.time++
  assert.ok(sendSignal(g,'attack',point))
  assert.equal(signalIcon(g.call),'attack')
  e.revealed=g.time+3
  assert.equal(mapSignal(g,point).heroTarget,e)
})

test('protect markers track health while a buff rally changes icons only when attacking',()=>{
  const {g,a}=setup()
  a.hp=a.max/4
  assert.ok(sendSignal(g,'auto',a))
  assert.equal(signalIcon(g.call),'wounded')
  a.hp++
  assert.equal(signalIcon(g.call),'gather')
  const objective=g.camps.find(c=>c.kind==='golem')
  assert.equal(signalIcon({type:'gather',objective}),'gather')
  assert.equal(signalIcon({type:'attack',objective}),'buff')
})

test('Clear a visible squad without acquiring stacked waves or regaining lost vision',()=>{
  const {g,d:a}=setup()
  g.spawnWave()
  g.spawnWave()
  const [first,next,hidden,back,later]=g.units.filter(m=>m.kind==='minion'&&m.lane===1&&m.team===1)
  for(const m of [first,next,hidden,back,later])Object.assign(m,{x:48,y:51})
  g.concealed=m=>!!m.unseen
  hidden.unseen=back.unseen=true
  assert.equal(sendSignal(g,'wave',hidden),false)
  assert.equal(sendSignal(g,'auto',first),true)
  assert.equal(g.call.label,'Clear Mid Lane wave')
  assert.equal(signalTarget(g,a,activeCall(g,a)),first)
  first.hp=0
  hidden.unseen=back.unseen=false
  next.x=49
  trackCall(g)
  assert.equal(g.call.x,49)
  assert.equal(signalTarget(g,a,g.call),next)
  next.unseen=true
  trackCall(g)
  next.unseen=false
  assert.equal(liveCall(g),false)
  assert.equal(signalTarget(g,a,g.call),null)
  g.time+=2
  assert.ok(sendSignal(g,'retreat',later))
  assert.equal(g.call.waveTarget,undefined)
})

test('field links hit visible targets more precisely than a minimap tap and cancel on bare ground',()=>{
  const {g,d,e}=setup()
  Object.assign(e,{x:50,y:50,revealed:5})
  const bare={x:50,y:52}
  assert.equal(mapSignal(g,bare).heroTarget,e)
  assert.equal(sendSignal(g,'field',bare),false)
  assert.ok(sendSignal(g,'field',e))
  assert.equal(g.call.heroTarget,e)
  assert.ok(g.call.responders.has(d))
  assert.equal(g.call.type,'attack')
  g.time=6
  e.hiddenUntil=15
  assert.ok(g.concealed(e,g.player.team))
  assert.equal(sendSignal(g,'field',e),false)
  Object.assign(e,{x:43,y:43})
  assert.ok(sendSignal(g,'field',e))
  assert.ok(g.call.brushWarning)
  assert.equal(g.call.heroTarget,undefined)
  g.time++
  const tower=g.defenses.find(u=>u.team===0&&u.tier===3)
  assert.ok(sendSignal(g,'field',tower))
  assert.equal(g.call.objective,tower)
  assert.equal(g.call.type,'gather')
})

test('Clear wave ranks the route to attack range around the river bank ahead of straight-line distance',()=>{
  const {g,a,b,c,d}=setup()
  const gate=g.defenses.find(t=>t.team===0&&t.lane===1&&t.tier===3)
  const m=Object.assign(g.add(1,'minion',gate,1000,80,2),{lane:1})
  Object.assign(a,{x:47,y:67})
  Object.assign(b,{x:29,y:69})
  Object.assign(c,{x:26,y:63})
  for(const u of [a,b,c])Object.assign(u,{range:3,speed:4})
  d.hp=0
  assert.ok(dist(m,a)<dist(m,b)&&dist(m,a)<dist(m,c))
  assert.ok(sendSignal(g,'wave',m))
  assert.deepEqual([...g.call.responders.keys()],[c,b])
  assert.equal(waveReply(g).text,c.hero.name+' ~3s · '+b.hero.name+' ~3s')
  c.life++
  assert.equal(waveReply(g).text,b.hero.name+' ~3s')
  b.retreat=true
  assert.equal(waveReply(g).text,'No allies available')
  g.time+=3
  assert.equal(waveReply(g),undefined)
})

test('Clear wave skips unavailable allies and respects the time left after a stun',()=>{
  const {g,a,b,c,d}=setup()
  const m=Object.assign(g.add(1,'minion',a,1000,80,2),{lane:1})
  a.retreat=true
  b.hp=b.max*.16
  c.maxMana=100
  c.mana=5
  d.stun=g.time+7
  assert.ok(sendSignal(g,'wave',m))
  assert.equal(g.call.responders.size,0)
  assert.equal(waveReply(g).text,'No allies available')
  g.time+=1
  a.retreat=false
  a.teleport={}
  b.hp=b.max
  b.recall=g.time+3
  c.mana=c.maxMana
  g.portal.channel={u:c}
  assert.ok(sendSignal(g,'wave',m))
  assert.deepEqual([...g.call.responders.keys()],[d])
  m.hp=0
  assert.equal(waveReply(g),undefined)
})

test('a responder hits a visible soldier in reach before chasing the marked leader',()=>{
  const {g,a}=setup()
  g.spawnWave()
  const [leader,near,other]=g.units.filter(u=>u.kind==='minion'&&u.team===1&&u.lane===1)
  Object.assign(leader,{x:a.x+10,y:a.y})
  Object.assign(near,{x:a.x+1,y:a.y})
  Object.assign(other,{x:a.x+2,y:a.y})
  g.concealed=v=>!!v.hidden
  assert.ok(sendSignal(g,'wave',leader))
  assert.equal(signalTarget(g,a,g.call),near)
  near.invulnerable=g.time+2
  assert.equal(signalTarget(g,a,g.call),other)
  other.hidden=true
  assert.equal(signalTarget(g,a,g.call),leader)
  leader.untargetableUntil=g.time+1
  assert.equal(signalTarget(g,a,g.call),null)
})

test('holding an automatic signal keeps its hero identity and invalidates it permanently on vision loss',()=>{
  const {g,e}=setup(),point={x:51,y:50}
  Object.assign(e,point,{revealed:1})
  const aim=signalAim(g,'auto',point,null,320)
  assert.equal(aim.read().heroTarget,e)
  e.x++
  assert.equal(aim.read().heroTarget,e)
  e.hiddenUntil=5
  g.time=2
  assert.equal(aim.read(),undefined)
  e.revealed=6
  assert.equal(aim.read(),undefined)
  assert.equal(signalAim(g,'auto',{x:51.4,y:50},aim,320),aim)
  assert.equal(signalAim(g,'auto',{x:52,y:50},aim,320).read().heroTarget,e)
  assert.ok(!g.call&&!g.signalReport)
})

test('an automatic signal cannot switch to another hero, a new life or a new target on open ground',()=>{
  const {g,e}=setup(),point={x:51,y:50}
  const aim=()=>signalAim(g,'auto',point,null,300)
  const bare=aim()
  assert.equal(bare.read().type,'caution')
  Object.assign(e,point,{revealed:1})
  assert.equal(bare.read(),undefined)
  const first=aim()
  e.life++
  assert.equal(first.read(),undefined)
  const second=aim(),explicit=signalAim(g,'retreat',point,null,300)
  assert.equal(second.read().heroTarget,e)
  e.x=61
  Object.assign(g.heroes[6],point,{revealed:1})
  assert.equal(second.read(),undefined)
  assert.equal(explicit.read().type,'retreat')
  assert.equal(explicit.read().heroTarget,undefined)
})

test('the signal preview updates a rally countdown but cannot inherit a different spawn',()=>{
  const {g}=setup(),boss=g.bosses[0]
  g.time=boss.deadUntil-10
  const aim=signalAim(g,'auto',{x:boss.x,y:boss.y},null,300)
  assert.match(aim.read().label,/Overlord in 10s/)
  g.time++
  assert.match(aim.read().label,/Overlord in 9s/)
  boss.deadUntil++
  assert.equal(aim.read(),undefined)
})

test('an unseen Tyrant chase and reset keep the public icon, aim and rally at the pit',async()=>{
  const {riverTick}=await import('../web/river.js')
  const {knownPit}=await import('../web/river-clock.js')
  const {objectiveOrder}=await import('../web/signals.js')
  const {g,p}=setup(),b=g.bosses[1]
  g.time=240
  riverTick(g,b,0)
  Object.assign(b,{x:b.x+3,y:b.y-3,moving:true,returning:true})
  assert.ok(g.concealed(b,p.team))
  assert.ok(knownPit(g,b)===b.spawn)
  assert.ok(objectiveOrder(g,b))
  const aim=signalAim(g,'field',b.spawn,null,320)
  assert.ok(aim.read().site===b.spawn)
  assert.ok(mapSignal(g,b,true).objective!==b)
  assert.ok(sendSignal(g,'objective',b))
  assert.equal(dist(g.call,b.spawn),0)
  Object.assign(p,b.spawn)
  assert.ok(knownPit(g,b)===b)
  assert.equal(objectiveOrder(g,b),null)
  assert.equal(aim.read(),undefined)
  b.returning=false
  assert.ok(mapSignal(g,b,true).site===b)
})
