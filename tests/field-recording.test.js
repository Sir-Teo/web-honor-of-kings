import {test} from 'node:test'
import assert from 'node:assert/strict'
import {rewardMinion} from '../web/farming.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {visibleCoins} from '../web/roaming.js'
import {repairing} from '../web/structures.js'
import {fieldPlayback} from '../web/field-playback.js'
import {recordMatch,recent} from '../web/history.js'
import {loadReplay} from '../web/replay-store.js'
import {hurtFrame} from '../web/hurt.js'
import {visibleLoss} from '../web/health-loss.js'
import {shadowThreat} from '../web/shadow-warning.js'
import {shadowRemaining} from '../web/gao.js'
import {brushStatus} from '../web/vision.js'

function recording(){
  const g=new Match(heroes.find(h=>h.id===166))
  Object.assign(g.player,{x:45,y:50})
  beginRecording(g)
  return g
}
function at(g,time){
  g.time=time
  captureFrame(g)
}
function replay(g){
  return fieldPlayback(g,structuredClone(finishRecording(g).field))
}

test('crystal repair waits out each combat lock on reverse seeks and respects the recorded range',()=>{
  const g=recording(),base=g.bases[1]
  for(const d of g.defenses)if(d.team===1&&d.lane===1)d.hp=0
  at(g,1)
  g.hurt(g.player,base,100)
  at(g,2)
  at(g,6)
  g.hurt(g.player,base,100)
  at(g,7)
  at(g,12)
  const track=structuredClone(finishRecording(g).field)
  const red=track.actors.find(a=>a.kind==='base'&&a.team===1)
  assert.equal(red.range,9.3)
  red.range=11 // Earlier builds recorded an eleven-unit crystal ring.
  const {game,seek}=fieldPlayback(g,track)
  for(const [time,active] of [[2,false],[6,true],[7,false],[11,true],[10,false],[6,true],[5,false]]){
    seek(time,0)
    assert.equal(game.bases[1].range,11)
    assert.equal(repairing(game.bases[1],time),active)
  }
})

test('melee weapon reach follows the recorded buff on reverse seeks and consumption',()=>{
  for(const [id,key,reach] of [[117,'hammer',4],[193,'armorUntil',3]]){
    const g=new Match(heroes.find(h=>h.id===id)),u=g.player
    beginRecording(g)
    at(g,1)
    u[key]=4
    at(g,2)
    u[key]=0
    at(g,3)
    at(g,4)
    const {game,seek}=replay(g)
    for(const [time,r] of [[1,2.8],[2,reach],[3,2.8],[2.9,reach],[1,2.8]]){
      seek(time,0)
      assert.equal(game.attackReach(),r)
    }
  }
})

test('Wish replay preserves the stationary strike origin after movement and reverse seeks',()=>{
  const g=new Match(heroes.find(h=>h.id===537)),u=g.player,v=g.heroes[5]
  g.bot=g.defend=g.playerActions=()=>{}
  Object.assign(u,{x:50,y:50,thunderHit:4,legacyUntil:4})
  Object.assign(v,{x:56,y:50,revealed:4})
  beginRecording(g)
  g.attack(u,v)
  const release=u.thunderWindup.at
  g.tick(release)
  captureFrame(g)
  u.y+=3
  g.tick(.45)
  captureFrame(g)
  g.tick(1)
  captureFrame(g)
  const {game,seek}=replay(g)
  for(const age of [.41,.8,1.4,.21]){
    seek(release+age,0)
    const wave=game.fx.find(f=>f.waveForm!=null)
    assert.equal(!!wave,age<1.316)
    if(wave){
      assert.deepEqual([wave.waveForm,wave.p.x,wave.p.y,wave.dx],[1,50,50,1])
      assert.ok(Math.abs(wave.dy)<1e-8)
      assert.equal(wave.duration,1.316)
    }
  }
})

test('Legacy links restore both actor bindings on forward and backward seeks',()=>{
  const g=new Match(heroes.find(h=>h.id===537)),u=g.player,[v,w]=g.heroes.slice(5)
  g.bot=g.defend=g.playerActions=()=>{}
  Object.assign(u,{x:50,y:50,legacyUntil:4})
  Object.assign(v,{x:56,y:50,revealed:4})
  Object.assign(w,{x:56,y:54,revealed:4})
  beginRecording(g)
  g.attack(u,v)
  const release=u.thunderWindup.at
  g.tick(release)
  captureFrame(g)
  v.x+=1
  at(g,release+.1)
  g.tick(.22)
  captureFrame(g)
  const {game,seek}=replay(g)
  for(const [age,count] of [[.1,2],[.25,1],[.31,0],[.1,2]]){
    seek(release+age,0)
    const links=game.fx.filter(f=>f.legacyLink)
    assert.equal(links.length,count)
    if(count===2){
      const [a,b]=links
      assert.ok(a.owner===game.player&&a.target===game.heroes[5])
      assert.ok(b.owner===a.target&&b.target===game.heroes[6])
      assert.equal(a.target.x,57)
      assert.deepEqual([a.height,a.endHeight,b.height,b.endHeight],[2.5,1,1.5,1.5])
    }
  }
})

test('Devara replay seeks preserve Wish reach across both expirations and release',()=>{
  const g=new Match(heroes.find(h=>h.id===537)),u=g.player
  beginRecording(g)
  at(g,1)
  Object.assign(u,{thunderHit:4,legacyUntil:3,range:8,shield:130,shieldUntil:4,thunderShieldSource:2})
  at(g,2)
  u.thunderShieldSource=0
  u.range=6.5
  at(g,3)
  u.thunderHit=0
  u.range=6
  at(g,3.5)
  at(g,4)
  const {game,seek}=replay(g)
  for(const [time,reach] of [[1,6],[2,8],[3,6.5],[3.5,6],[2.99,8],[3.2,6.5],[1,6]]){
    seek(time,0)
    assert.equal(game.attackReach(),reach)
    assert.equal(game.player.thunderShieldSource,time<2?undefined:time<3?2:0)
  }
})

test('held replay properties survive reverse seeks and re-entry into a troop lifetime',()=>{
  const g=recording(),m=g.add(0,'minion',{x:45,y:50},500,10,6)
  Object.assign(m,{skin:'archer0',lane:1})
  at(g,1)
  m.x=46
  at(g,1.1)
  m.hp=350
  at(g,1.2)
  m.hp=300
  at(g,1.2)
  g.units.splice(g.units.indexOf(m),1)
  at(g,2)
  const {game,seek}=replay(g)
  const troop=t=>{
    seek(t,0)
    return game.units.find(u=>u.skin==='archer0')
  }
  const actor=troop(1.05)
  assert.equal(actor.x,45.5)
  assert.equal(troop(1.1).x,46)
  assert.equal(troop(1.2).hp,300)
  assert.equal(troop(2),undefined)
  assert.equal(actor.hp,0)
  assert.equal(troop(1.9).hp,300)
  assert.equal(troop(1.19).hp,500)
  assert.equal(troop(.99),undefined)
  assert.equal(troop(1).hp,500)
})

test('roaming coins follow the active holder on each side, including sales, cap changes and reverse seeks',()=>{
  const g=recording(),[p,a,,,,e]=g.heroes
  const gear={tier:2,aura:'Guardian'}
  p.roam=e.roam=gear
  const [blue,red]=g.roaming
  const coin=x=>({x,y:50,start:1,gold:21})
  blue.drops.push(coin(40))
  red.drops.push(coin(80))
  at(g,1)
  p.roam=null
  a.roam=gear
  at(g,1.1)
  p.collected=450
  at(g,1.2)
  a.roam={...gear,tier:3}
  at(g,1.3)
  blue.drops[0]=coin(60)
  at(g,1.4)
  blue.drops.length=0
  at(g,1.5)
  const track=structuredClone(finishRecording(g).field)
  const {game,seek}=fieldPlayback(g,track)
  const drops=(t,index)=>{
    seek(t,index)
    return (visibleCoins(game)||[]).map(d=>d.x)
  }
  assert.deepEqual(drops(1.5,1),[])
  assert.deepEqual(drops(1.4,1),[60])
  assert.deepEqual(drops(1.3,1),[40])
  assert.deepEqual(drops(1.2,1),[])
  assert.deepEqual(drops(1.2,5),[80])
  assert.deepEqual(drops(1.1,1),[40])
  assert.deepEqual(drops(1.1,0),[])
  assert.deepEqual(drops(1,0),[40])
  assert.deepEqual(drops(.9,0),[])
  assert.deepEqual(drops(1.5,5),[80])
  delete track.pickups
  const old=fieldPlayback(g,track)
  old.seek(1,0)
  assert.equal(visibleCoins(old.game),undefined)
})

test('brush badges follow the watched hero across seeks, including changes between motion samples',()=>{
  const g=recording(),p=g.player,e=g.heroes[5]
  Object.assign(p,{x:46,y:43})
  Object.assign(e,{x:43,y:43})
  at(g,1)
  e.x=44.25
  at(g,1.03)
  g.attack(e,p)
  at(g,1.06)
  at(g,1.09)
  at(g,2.06)
  e.x=46
  at(g,3)
  const track=structuredClone(finishRecording(g).field)
  const {game,seek}=fieldPlayback(g,track)
  for(const [t,hidden,edge] of [[1.07,false,true],[2.2,true,true],[1.04,true,true],[1.01,true,false]]){
    seek(t,5)
    const watched=game.input.spectator
    assert.equal(game.concealed(watched,0),false)
    assert.deepEqual(brushStatus(game,watched),{hidden,edge})
  }
  for(const t of [0,3]){
    seek(t,5)
    assert.ok(!brushStatus(game,game.input.spectator))
  }
  for(const actor of track.actors)delete actor.changes.replayCover
  const old=fieldPlayback(g,track)
  old.seek(1.07,5)
  assert.ok(!brushStatus(old.game,old.game.input.spectator))
})

test('Shadow warnings keep the live distance band and restart time across reveals and camera seeks',()=>{
  const order=[538,153]
  const pool=order.map(id=>heroes.find(h=>h.id===id)).concat(heroes.filter(h=>!order.includes(h.id)))
  const g=new Match(pool[0],{},null,pool),p=g.player,enemy=g.heroes.find(u=>u.hero.id===153)
  Object.assign(p,{x:50,y:50})
  Object.assign(enemy,{x:59,y:50})
  beginRecording(g)
  enemy.hiddenUntil=31
  at(g,1)
  enemy.x=58
  at(g,1.02)
  enemy.x=55
  at(g,1.03)
  enemy.revealed=1.08
  at(g,1.06)
  at(g,1.09)
  enemy.x=52
  at(g,1.4)
  g.reveal(enemy)
  at(g,2)
  const track=structuredClone(finishRecording(g).field)
  const {game,seek}=fieldPlayback(g,track)
  for(const [t,level,start] of [[1.8,3,1.4],[1.2,2,1.09],[1.07,0],[1.04,2,1.03],[1.01,1,1],[0,0],[2,0]]){
    seek(t,6)
    assert.equal(game.concealed(game.heroes[6],0),false)
    assert.equal(shadowThreat(game,game.player),level)
    assert.equal(game.player.replayShadowWarning?.at,start)
    assert.equal(shadowThreat(game,game.heroes[6]),0)
  }
  for(const [t,row] of [[1.025,38],[1.01,40],[1.021,38]]){
    seek(t,6)
    assert.deepEqual(game.player.replayShadowWarning,{level:1,row,at:1})
  }
  for(const actor of track.actors)delete actor.changes.replayShadowWarning
  const old=fieldPlayback(g,track)
  old.seek(1.8,0)
  assert.equal(shadowThreat(old.game,old.game.player),0)
})

test('Gao’s proximity gauge drains, resets and rewinds independently of the spectator camera',()=>{
  const g=new Match(heroes.find(h=>h.id===153)),p=g.player
  beginRecording(g)
  p.hiddenUntil=31
  at(g,1)
  p.detected=2
  at(g,2)
  p.detected=0
  at(g,4)
  g.reveal(p)
  at(g,5)
  const {game,seek}=replay(g)
  for(const [t,left] of [[4.5,3],[3.5,1.5],[1.5,3],[2.5,2.5],[5,0]]){
    seek(t,0)
    assert.equal(shadowRemaining(game.player,t),left)
  }
})

test('seeking across Shadow recovery uses the recorded meter without simulating enemy positions',()=>{
  const g=new Match(heroes.find(h=>h.id===153)),p=g.player
  beginRecording(g)
  Object.assign(p,{hiddenUntil:32,detected:2})
  at(g,2)
  Object.assign(p,{detected:0,shadowSpent:2,shadowRefill:4.3})
  at(g,4)
  Object.assign(p,{detected:6.3,shadowSpent:1.25,shadowRefill:0})
  at(g,6.3)
  g.reveal(p)
  at(g,8.05)
  const {game,seek}=replay(g)
  for(const [t,left] of [[7.3,.75],[4.15,1],[5.3,1.375],[3,2],[6.3,1.75],[8.05,0]]){
    seek(t,0)
    assert.ok(Math.abs(shadowRemaining(game.player,t)-left)<1e-8)
  }
})

test('3D playback preserves combat boundaries and still interpolates motion across a backwards seek',()=>{
  const g=recording(),p=g.player
  Object.assign(p,{moving:true,runYaw:Math.PI/2,runDistance:0})
  at(g,.1)
  Object.assign(p,{x:46,runDistance:1})
  at(g,.2)
  Object.assign(p,{action:'Atk1',attackAt:.22,busy:.68,moving:false})
  p.swingMotion={action:p.action,start:.22,yaw:1,contact:.45}
  at(g,.22)
  p.swingMotion.fired=.47
  at(g,.47)
  Object.assign(p,{recall:7.71})
  at(g,.71)
  Object.assign(p,{x:4,y:96,recall:0})
  at(g,7.71)
  const {game,seek}=replay(g)
  const actor=game.player
  seek(7.71,0)
  assert.equal(actor.x,4)
  assert.equal(actor.replayStrideAt,.71)
  seek(.15,0)
  assert.equal(actor.replayStrideAt,.1)
  assert.equal(actor.x,45.5)
  assert.ok(Math.abs(actor.runDistance-.5)<1e-6)
  assert.equal(actor.swingMotion,undefined)
  assert.equal(actor.action,'Idle')
  assert.equal(actor.recall,0)
  seek(.23,0)
  assert.equal(actor.action,'Atk1')
  assert.equal(actor.swingMotion.fired,undefined)
  seek(.48,0)
  assert.equal(actor.swingMotion.fired,.47)
  seek(7.7,0)
  assert.equal(actor.recall,7.71)
  assert.equal(actor.x,46)
  seek(0,0)
  assert.equal(actor.replayStrideAt,0)
  assert.equal(g.player.x,4)
  assert.notEqual(p,actor)
})

test('camera changes restore lane models, arrows in flight, merged damage and fallen units',()=>{
  const g=recording(),e=g.heroes[5]
  const u=g.add(0,'minion',{x:49,y:50},10,20,7)
  Object.assign(u,{skin:'archer0',lane:1})
  const shot={u,v:e,life:e.life,x:49,y:50,laneType:'archer',height:.5,flightDistance:5}
  g.shots.push(shot)
  u.windup=shot
  at(g,.1)
  u.windup=null
  at(g,.2)
  Object.assign(shot,{x:51,height:1.1})
  at(g,.3)
  g.shots=[]
  const hit=g.effect('number',e,e,null,1,1,'20')
  hit.target=e
  at(g,.4)
  hit.text='60'
  g.units.splice(g.units.indexOf(u),1)
  at(g,.5)
  g.time=.6
  g.hurt(g.player,e,1e6)
  at(g,.6)
  const {game,seek}=replay(g)
  seek(.6,5)
  assert.equal(game.input.spectator,game.heroes[5])
  assert.equal(game.input.spectator.hp,0)
  assert.equal(game.input.spectator.defeat.at,.6)
  assert.ok(!game.units.some(a=>a.skin))
  seek(.51,2)
  assert.equal(game.fx[0].text,'60')
  assert.equal(game.heroes[5].defeat,undefined)
  seek(.41,0)
  assert.equal(game.fx[0].text,'20')
  assert.equal(game.fx[0].target,undefined)
  assert.equal(game.shots.length,0)
  seek(.25,5)
  assert.ok(Math.abs(game.shots[0].x-50)<1e-5)
  assert.ok(Math.abs(game.shots[0].height-.8)<1e-5)
  assert.equal(game.shots[0].v,game.heroes[5])
  assert.equal(game.shots[0].u.skin,'archer0')
  assert.equal(game.shots[0].u.drawingArrow,false)
  seek(.19,0)
  assert.equal(game.shots.length,0)
  assert.equal(game.units.find(a=>a.skin==='archer0').drawingArrow,true)
  seek(.2,0)
  assert.equal(game.shots[0].u.drawingArrow,false)
  seek(0,0)
  assert.ok(!game.units.some(a=>a.skin))
})

test('scrubbing a rapid volley restores the original hit flash and health loss',()=>{
  const g=recording(),p=g.player
  const frames=[]
  for(const t of [.4,.5,.6,1.5]){
    g.time=t
    g.hurt(g.heroes[5],p,100,false,true)
    captureFrame(g)
    frames.push([t,hurtFrame(p,t+.05,false),visibleLoss(p,t+.05)])
  }
  const {game,seek}=replay(g)
  for(const [t,color,loss] of frames.reverse()){
    seek(t+.05,0)
    assert.deepEqual(hurtFrame(game.player,t+.05,false),color)
    assert.equal(visibleLoss(game.player,t+.05),loss)
  }
  seek(0,0)
  assert.equal(visibleLoss(game.player,0),0)
  assert.equal(hurtFrame(game.player,0,false),undefined)
})

test('replay preserves the sweep direction and changing river boss pulse count',()=>{
  const g=recording(),boss=g.bosses[0]
  const face={x:1,y:0}
  boss.hp=boss.max
  boss.impact={kind:'sweep',face,at:241,index:0,hit:false}
  at(g,240)
  Object.assign(boss.impact,{index:1,hit:true})
  at(g,241)
  face.x=-1
  const {game,seek}=replay(g)
  seek(241,0)
  assert.equal(game.bosses[0].impact.hit,true)
  seek(240,0)
  assert.deepEqual(game.bosses[0].impact.face,{x:1,y:0})
  assert.equal(game.bosses[0].impact.hit,false)
})

test('report playback restores recorded lineups and precise hp after real combat ticks',async()=>{
  const g=recording(),sample=[]
  g.order({x:50,y:50})
  for(let i=0;i<1200;i++){
    g.tick(1/30)
    captureFrame(g)
    if((i+1)%90===0)sample.push([g.time,g.units.map(u=>[u.kind,u.skin,u.x,u.y,Math.ceil(u.hp)])])
  }
  g.winner=0
  recordMatch(g)
  const [report]=recent()
  const track=structuredClone(await loadReplay(report.replayKey))
  const {game,seek}=fieldPlayback(report,track.field)
  for(const [t,rows] of sample.reverse()){
    seek(t,0)
    assert.equal(game.units.length,rows.length)
    rows.forEach(([kind,skin,x,y,hp],i)=>{
      const u=game.units[i]
      assert.equal(u.kind,kind)
      assert.equal(u.skin,skin)
      assert.ok(Math.hypot(u.x-x,u.y-y)<.003)
      assert.equal(u.hp,hp)
    })
  }
})

test('tower targeting, plate break and collapse survive out-of-order camera seeks',async()=>{
  const {poseTower}=await import('../web/tower-armor.js')
  const {Group,Mesh}=await import('../web/lib/three.module.min.js')
  const {readFileSync}=await import('node:fs')
  const data=JSON.parse(readFileSync(new URL('../web/assets/tower-armor1.json',import.meta.url)))
  const body=new Group().add(new Mesh(),new Mesh())
  const g=recording(),i=g.defenses.findIndex(d=>d.team&&d.tier===3),tower=g.defenses[i]
  const troop=g.add(0,'minion',tower,1200,12,2)
  Object.assign(troop,{skin:'archer0',lane:1})
  Object.assign(tower,{focus:troop,shield:500,shieldAt:.1,next:.3})
  at(g,.1)
  Object.assign(tower,{focus:g.player,shield:0,shieldLostAt:.13,chain:1})
  at(g,.13)
  Object.assign(tower,{hp:0,focus:null,destroyedAt:1})
  at(g,1)
  at(g,2)
  const {game,seek}=replay(g),d=game.defenses[i]
  const [model,ruin]=body.children
  function draw(t){
    seek(t,0)
    poseTower(body,d,t,data,false)
  }
  draw(2)
  assert.equal(model.visible,false)
  assert.equal(d.focus,null)
  draw(1.2)
  assert.ok(ruin.visible&&model.visible&&model.position.y<0)
  draw(.15)
  assert.ok(body.armor.visible)
  assert.equal(d.focus,game.player)
  assert.equal(d.chain,1)
  assert.equal(d.shieldLostAt,.13)
  assert.ok(!ruin.visible&&model.position.y===0&&model.rotation.z===0)
  draw(.11)
  assert.equal(d.focus,game.units.find(u=>u.skin==='archer0'))
  assert.equal(d.shield,500)
  assert.equal(d.shieldLostAt,undefined)
  draw(0)
  assert.equal(body.armor.visible,false)
})

test('seeking through the Fire Falcon sweep restores the warning, impact and forced travel',()=>{
  const g=recording(),f=g.falcon
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  g.time=29.9
  g.tick(.1)
  Object.assign(g.player,{x:f.x-1,y:f.y})
  g.hurt(g.player,f,30)
  for(let i=0;i<140;i++){
    g.tick(1/30)
    captureFrame(g)
  }
  const {game,seek}=replay(g)
  seek(34.5,0)
  assert.equal(game.falcon.impact.hit,true)
  const end=game.player.x
  seek(33.6,0)
  assert.equal(game.falcon.action,'Spell1')
  assert.equal(game.falcon.impact.radius,4)
  assert.equal(game.falcon.impact.clip,1.53)
  assert.equal(game.falcon.impact.hit,false)
  assert.ok(game.player.x>end)
  seek(32,0)
  assert.ok(!game.falcon.impact)
})

test('seeking a shared aura restores individual entry times and suppressed re-entry',async()=>{
  const {purchase,indexOf}=await import('../web/equipment.js')
  const {roamTick}=await import('../web/roaming.js')
  const g=recording(),a=g.heroes[1]
  Object.assign(a,{x:45,y:50,gold:5000})
  assert.ok(purchase(a,indexOf(1711)))
  for(const [t,x] of [[1,45],[2,57],[3,45],[30,57],[31,45],[33,45]]){
    g.time=t
    a.x=x
    roamTick(g,0)
    captureFrame(g)
  }
  const {game,seek}=replay(g)
  for(const [t,kind,start] of [[31.6,'Agility',31],[2.5,null,null],[1.3,'Agility',1],[3.4,'Agility',null]]){
    seek(t,0)
    assert.equal(game.player.sharedAura,kind)
    assert.equal(game.player.sharedAuraAt,start)
  }
})

test('seeking across a last hit retains its sword flag separately from shared gold',()=>{
  const g=recording(),u=g.player
  const m={x:u.x,y:u.y,kind:'minion',reward:{gold:42,xp:65}}
  at(g,.2)
  rewardMinion(g,u,m)
  at(g,.3)
  rewardMinion(g,{team:u.team,kind:'minion'},m)
  at(g,.4)
  const {game,seek}=replay(g)
  const payouts=()=>game.fx.filter(f=>f.kind==='gold').map(f=>[f.text,f.lastHit])
  seek(.4,0)
  assert.deepEqual(payouts(),[['+63g',true],['+42g',false]])
  seek(.31,0)
  assert.deepEqual(payouts(),[['+63g',true]])
  seek(.1,0)
  assert.deepEqual(payouts(),[])
})

test('backward seeks restore the hand offsets, flight and release times of basic projectiles',async()=>{
  const {rangedPoint}=await import('../web/ranged.js')
  const positions=game=>[
    ...game.shots.filter(s=>s.u===game.player&&!s.launch).map(s=>{
      const {x,y}=rangedPoint(s)
      return [s.offset??0,x,y,s.height]
    }).sort((a,b)=>a[0]-b[0]),
    ...game.feathers.filter(s=>s.flight).map(({flight:f})=>[0,f.x,f.y,f.height])
  ]
  for(const id of [109,110,152,174,537]){
    const g=new Match(heroes.find(h=>h.id===id)),u=g.player,v=g.heroes[5]
    g.wave=Infinity
    g.bot=g.defend=()=>{}
    Object.assign(u,{x:47,y:50,hits:id===152?2:0,nextBolt:id===174?2:0})
    Object.assign(v,{x:55,y:50,hp:5000,max:5000})
    beginRecording(g)
    g.attack(u,v)
    const frames=[]
    for(let i=0;i<26;i++){
      g.tick(1/30)
      captureFrame(g)
      frames.push({t:g.time,points:positions(g)})
    }
    const {game,seek}=replay(g)
    const count=id===152?3:id===174?2:1
    assert.equal(Math.max(...frames.map(f=>f.points.length)),count)
    for(const {t,points} of frames.reverse()){
      seek(t+.000001,0)
      const actual=positions(game)
      assert.equal(actual.length,points.length,id+' at '+t)
      for(const [i,values] of points.entries())for(const [j,n] of values.entries())
        assert.ok(Math.abs(n-actual[i][j])<.0001,id+' at '+t+' '+n+' vs '+actual[i][j])
    }
  }
})

test('replay loads only recorded troop rigs, including older ranged super waves',()=>{
  const g=recording()
  for(const skin of ['super1','siege1','cannon1','super1']){
    const m=g.add(1,'minion',{x:50,y:50},1200,30,5)
    Object.assign(m,{skin,lane:1})
  }
  at(g,.1)
  at(g,.2)
  const {game,seek}=replay(g)
  assert.deepEqual(game.replayWaveSkins,['super1','siege1','cannon1'])
  seek(.15,0)
  const ranged=game.units.find(u=>u.skin==='siege1')
  assert.ok(ranged.super&&ranged.siege)
})

test('a final sample at the same timestamp closes only the actors that disappeared',()=>{
  const g=recording()
  g.spawnWave()
  const minions=g.units.filter(u=>u.kind==='minion')
  assert.ok(minions.length>2)
  at(g,1)
  g.units.splice(g.units.indexOf(minions[0]),1)
  minions[1].hp=0
  const actors=finishRecording(g).field.actors.filter(a=>a.kind==='minion')
  assert.equal(actors[0].end,1)
  assert.equal(actors[1].end,1)
  assert.ok(actors.slice(2).every(a=>a.end==null))
})

test('fractional healing across a whole HP boundary is visible on a shielded hit between motion samples',()=>{
  const g=recording(),p=g.player
  p.hp=999.9
  p.shield=500
  at(g,1)
  g.time=1+1/30
  p.hp+=.2
  g.hurt(g.heroes[5],p,100,false,true)
  assert.equal(p.shield,400)
  captureFrame(g)
  at(g,1.2)
  const {game,seek}=replay(g)
  for(const [t,hp] of [[1+1/30,1001],[1,1000],[1+2/30,1001]]){
    seek(t,0)
    assert.equal(game.heroes[0].hp,hp)
  }
})

test('shield values grow on their actual ticks and seek independently from health loss and immunity',()=>{
  const g=recording(),p=g.player,e=g.heroes[5]
  p.shield=300
  g.time=1
  g.hurt(e,p,200,false,true)
  captureFrame(g)
  g.time=1.1
  g.hurt(e,p,170,false,true)
  captureFrame(g)
  p.invulnerable=2
  g.time=1.2
  g.hurt(e,p,200,false,true)
  captureFrame(g)
  at(g,1.3)
  const {game,seek}=replay(g)
  function numbers(t){
    seek(t,0)
    return game.fx.filter(f=>f.kind==='number').map(f=>[f.key,f.text])
  }
  const split=[['absorb','300'],['true','70']]
  assert.deepEqual(numbers(1.2),[...split,['immune','Immune']])
  assert.deepEqual(numbers(1.05),[['absorb','200']])
  assert.deepEqual(numbers(1.1),split)
  assert.deepEqual(numbers(.99),[])
})
